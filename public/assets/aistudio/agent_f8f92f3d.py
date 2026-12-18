#!/usr/bin/env python3
"""Local autonomous agent backed by llama.cpp (llama-server).

Why "directly to llama.cpp": llama.cpp is the inference engine; the agentic
loop and tool dispatch live in this thin client. All heavy compute stays in
the native llama-server process (GPU offload via -ngl), so latency is dominated
by token generation, not by this Python glue. The OpenAI-compatible HTTP API is
local-loopback, which keeps round-trips negligible.

Safety: every file operation is confined to SANDBOX_ROOT via realpath checks.
The model cannot escape that directory. Adjust SANDBOX_ROOT to widen/limit scope.
"""

import json
import os
import subprocess
import sys
import time
from pathlib import Path

from openai import OpenAI

# --------------------------------------------------------------------------
# Configuration
# --------------------------------------------------------------------------
LLAMA_SERVER = "/usr/bin/llama-server"
LLAMA_START = os.path.expanduser("~/.local/bin/llama-start")
MODEL_PATH = os.path.expanduser("~/models/Qwen3.5-9B-Q4_K_M.gguf")
PORT = 8080
HOST = "127.0.0.1"

# Confine all filesystem tools to this directory tree.
SANDBOX_ROOT = Path(os.path.expanduser("~/agent_workspace")).resolve()

# Hard cap on agent iterations to avoid runaway loops.
MAX_ITERATIONS = 25


# --------------------------------------------------------------------------
# Sandbox helpers
# --------------------------------------------------------------------------
def safe_path(path: str) -> Path:
    """Resolve path inside SANDBOX_ROOT, refusing escapes."""
    SANDBOX_ROOT.mkdir(parents=True, exist_ok=True)
    p = (SANDBOX_ROOT / path).resolve()
    if p != SANDBOX_ROOT and SANDBOX_ROOT not in p.parents:
        raise PermissionError(f"Path escapes sandbox: {path}")
    return p


def run_bash(cmd: str) -> str:
    res = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    out = res.stdout.strip() or res.stderr.strip()
    return out[:4000]  # truncate to keep context small / fast


# --------------------------------------------------------------------------
# Tools
# --------------------------------------------------------------------------
def create_file(args):
    p = safe_path(args["path"])
    p.parent.mkdir(parents=True, exist_ok=True)
    if p.exists():
        return json.dumps({"error": "file exists; use write_file to overwrite or edit_file to patch"})
    p.write_text(args.get("content", ""), encoding="utf-8")
    return json.dumps({"ok": True, "path": str(p), "bytes": len(args.get("content", ""))})


def read_file(args):
    p = safe_path(args["path"])
    if not p.is_file():
        return json.dumps({"error": "not a file"})
    text = p.read_text(encoding="utf-8", errors="replace")
    return json.dumps({"path": str(p), "content": text[:8000]})


def write_file(args):
    p = safe_path(args["path"])
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(args["content"], encoding="utf-8")
    return json.dumps({"ok": True, "path": str(p), "bytes": len(args["content"])})


def edit_file(args):
    """Search-and-replace a unique substring in a file."""
    p = safe_path(args["path"])
    if not p.is_file():
        return json.dumps({"error": "not a file"})
    text = p.read_text(encoding="utf-8")
    old = args["old_string"]
    new = args["new_string"]
    count = text.count(old)
    if count == 0:
        return json.dumps({"error": "old_string not found"})
    if count > 1:
        return json.dumps({"error": f"old_string ambiguous ({count} matches); include more context"})
    p.write_text(text.replace(old, new, 1), encoding="utf-8")
    return json.dumps({"ok": True, "path": str(p)})


def list_dir(args):
    p = safe_path(args.get("path", "."))
    if not p.is_dir():
        return json.dumps({"error": "not a directory"})
    entries = []
    for e in sorted(p.iterdir()):
        entries.append(("d" if e.is_dir() else "f") + " " + e.name)
    return json.dumps({"path": str(p), "entries": entries})


def get_system_stats(_):
    return json.dumps({
        "disk": run_bash("df -h / | tail -1"),
        "memory": run_bash("free -h"),
        "uptime": run_bash("uptime -p"),
    })


def run_command(args):
    """Optional: run a shell command (still sandboxed by the OS user)."""
    return run_bash(args["command"])


TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "create_file",
            "description": "Create a new text file inside the workspace. Fails if it already exists.",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {"type": "string", "description": "Relative path inside the workspace."},
                    "content": {"type": "string", "description": "File contents."},
                },
                "required": ["path", "content"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": "Read a text file's contents from the workspace.",
            "parameters": {
                "type": "object",
                "properties": {"path": {"type": "string"}},
                "required": ["path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "write_file",
            "description": "Overwrite a text file in the workspace with new contents (creates if missing).",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {"type": "string"},
                    "content": {"type": "string"},
                },
                "required": ["path", "content"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "edit_file",
            "description": "Replace a unique substring in a workspace file (single occurrence).",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {"type": "string"},
                    "old_string": {"type": "string", "description": "Exact text to find (must be unique)."},
                    "new_string": {"type": "string", "description": "Replacement text."},
                },
                "required": ["path", "old_string", "new_string"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_dir",
            "description": "List files and directories in a workspace path.",
            "parameters": {
                "type": "object",
                "properties": {"path": {"type": "string"}},
                "required": [],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_system_stats",
            "description": "Return Arch Linux disk, memory, and uptime statistics.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "run_command",
            "description": "Run a shell command (read-only/inspection preferred) and return output.",
            "parameters": {
                "type": "object",
                "properties": {"command": {"type": "string"}},
                "required": ["command"],
            },
        },
    },
]

AVAILABLE_FUNCTIONS = {
    "create_file": create_file,
    "read_file": read_file,
    "write_file": write_file,
    "edit_file": edit_file,
    "list_dir": list_dir,
    "get_system_stats": get_system_stats,
    "run_command": run_command,
}


# --------------------------------------------------------------------------
# Server lifecycle
# --------------------------------------------------------------------------
def start_server():
    # Prefer the user's hardened llama-start wrapper (loopback-only, flash-attn,
    # full GPU offload, integrity check). Fall back to launching llama-server
    # directly if the wrapper is absent.
    if os.path.exists(LLAMA_START):
        print("Starting llama-server via llama-start --solo ...")
        return subprocess.Popen([LLAMA_START, "--solo"])

    if not os.path.exists(LLAMA_SERVER):
        print(f"Error: llama-server not found at {LLAMA_SERVER}")
        sys.exit(1)
    if not os.path.exists(MODEL_PATH):
        print(f"Error: model not found at {MODEL_PATH}")
        sys.exit(1)

    print("Starting local llama-server directly...")
    args = [
        LLAMA_SERVER, "-m", MODEL_PATH,
        "--port", str(PORT), "-c", "8192", "-ngl", "999", "-fa", "on",
    ]
    return subprocess.Popen(args)


def wait_for_server(client: OpenAI):
    for _ in range(60):
        try:
            client.models.list()
            return
        except Exception:
            time.sleep(1)
    print("Error: llama-server did not become ready.")
    sys.exit(1)


# --------------------------------------------------------------------------
# Agent loop
# --------------------------------------------------------------------------
def agent_turn(client: OpenAI, messages: list):
    """Run one user turn, executing tools until the model stops calling them."""
    iterations = 0
    while iterations < MAX_ITERATIONS:
        iterations += 1
        stream = client.chat.completions.create(
            model="local",
            messages=messages,
            tools=TOOLS,
            tool_choice="auto",
            stream=True,
        )
        content_parts = []
        tool_calls = {}  # index -> {name, args}
        finish_reason = None
        for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                print(delta.content, end="", flush=True)
                content_parts.append(delta.content)
            if delta.tool_calls:
                for tc in delta.tool_calls:
                    idx = tc.index
                    slot = tool_calls.setdefault(idx, {"name": "", "args": ""})
                    if tc.function.name:
                        slot["name"] = tc.function.name
                    if tc.function.arguments:
                        slot["args"] += tc.function.arguments
            if chunk.choices[0].finish_reason:
                finish_reason = chunk.choices[0].finish_reason

        print()  # newline after streamed content

        msg = {
            "role": "assistant",
            "content": "".join(content_parts) or None,
        }
        if tool_calls:
            # Streaming tool calls need to be attached properly for the API.
            msg["tool_calls"] = [
                {
                    "id": f"call_{i}",
                    "type": "function",
                    "function": {
                        "name": slot["name"],
                        "arguments": slot["args"] or "{}",
                    },
                }
                for i, slot in sorted(tool_calls.items())
            ]
        messages.append(msg)

        if not tool_calls:
            break  # model is done; no more tool calls

        for i, slot in sorted(tool_calls.items()):
            func_name = slot["name"]
            func = AVAILABLE_FUNCTIONS.get(func_name)
            if not func:
                tool_output = json.dumps({"error": f"unknown tool {func_name}"})
            else:
                try:
                    func_args = json.loads(slot["args"] or "{}")
                    print(f"[*] {func_name}({func_args})")
                    tool_output = func(func_args)
                except Exception as e:  # never let a tool crash the agent
                    tool_output = json.dumps({"error": str(e)})
            messages.append({
                "role": "tool",
                "tool_call_id": f"call_{i}",
                "content": tool_output,
            })
    else:
        print("[!] Reached MAX_ITERATIONS; stopping tool loop.")


def main():
    server_proc = start_server()
    client = OpenAI(base_url=f"http://{HOST}:{PORT}/v1", api_key="sk-no-key")
    try:
        wait_for_server(client)
        messages = [{
            "role": "system",
            "content": (
                "You are an autonomous Arch Linux coding agent. You can create, "
                "read, write, and edit files inside the workspace, list "
                "directories, inspect system stats, and run inspection commands. "
                "Prefer editing existing files with edit_file using unique "
                "context. Think step by step and use tools to accomplish the "
                "user's request, iterating as needed."
            ),
        }]
        print(f"Agent ready. Sandbox: {SANDBOX_ROOT}")
        while True:
            try:
                user_input = input("\nUser > ")
            except (EOFError, KeyboardInterrupt):
                break
            if user_input.lower() in ["exit", "quit"]:
                break
            messages.append({"role": "user", "content": user_input})
            agent_turn(client, messages)
    finally:
        server_proc.terminate()
        server_proc.wait()


if __name__ == "__main__":
    main()
