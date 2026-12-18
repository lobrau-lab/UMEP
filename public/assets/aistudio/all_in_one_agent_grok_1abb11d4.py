#!/usr/bin/env python3
"""All-in-one local agent: llama-server LLM + web search + computer use + voice.

    python all_in_one_agent_grok.py           # text chat
    python all_in_one_agent_grok.py --voice   # talk (mlx_speech ASR/TTS), Enter to start/stop
    /voice  /text  /quit                      # switch modes mid-chat

Env: LLM_BASE_URL (default http://127.0.0.1:11433/v1), LLM_MODEL, ASR_MODEL, TTS_MODEL.
"""
import os
import sys
import tempfile

import numpy as np
from langchain.agents import create_agent
from langchain_core.tools import tool
from langchain_openai import ChatOpenAI

BASE = os.getenv("LLM_BASE_URL", "http://127.0.0.1:11433/v1")
ASR_MODEL = os.getenv("ASR_MODEL", "qwen3-asr-1.7b-int8")  # any key from mlx_speech.asr.list_models()
TTS_MODEL = os.getenv("TTS_MODEL", "dots-tts-mf-int8")  # any key from mlx_speech.tts.list_models()
SR = 16000


@tool
def web_search(query: str) -> str:
    """Search the web and return titles, links and snippets."""
    from ddgs import DDGS

    hits = DDGS().text(query, max_results=5)
    return "\n\n".join(f"{h['title']}\n{h['href']}\n{h['body']}" for h in hits) or "no results"


@tool
def computer(action: str, x: int = 0, y: int = 0, text: str = "", keys: str = "") -> str:
    """Drive the macOS desktop. action: screenshot | click | type | hotkey | scroll | move.

    click/move use x,y; type uses text; hotkey uses keys like "cmd+space"; scroll uses y as amount.
    """
    import pyautogui

    pyautogui.FAILSAFE = True
    if action == "screenshot":
        path = os.path.join(tempfile.gettempdir(), "agent_screen.png")
        pyautogui.screenshot(path)
        return f"saved {path} ({pyautogui.size().width}x{pyautogui.size().height})"
    if action == "click":
        pyautogui.click(x, y)
    elif action == "move":
        pyautogui.moveTo(x, y)
    elif action == "type":
        pyautogui.write(text, interval=0.02)
    elif action == "hotkey":
        pyautogui.hotkey(*keys.split("+"))
    elif action == "scroll":
        pyautogui.scroll(y)
    else:
        return f"unknown action {action}"
    return f"{action} ok"


TOOLS = [web_search, computer]


def record_until_enter() -> np.ndarray:
    """Record mic at 16 kHz until the user presses Enter."""
    import sounddevice as sd

    chunks = []

    def cb(indata, frames, time_info, status):
        chunks.append(indata.copy())

    with sd.InputStream(samplerate=SR, channels=1, dtype="float32", callback=cb):
        input("  (recording - Enter to stop) ")
    return np.concatenate(chunks)[:, 0] if chunks else np.zeros(0, dtype="float32")


def speak(text: str) -> None:
    import sounddevice as sd
    import mlx_speech.tts as tts

    out = tts.load(TTS_MODEL).generate(text)
    sd.play(np.asarray(out.waveform, dtype="float32"), out.sample_rate)
    sd.wait()


def listen() -> str:
    import mlx_speech.asr as asr

    audio = record_until_enter()
    if not len(audio):
        return ""
    return asr.load(ASR_MODEL).generate(audio, sample_rate=SR).text.strip()


def build_agent():
    from openai import OpenAI

    model = os.getenv("LLM_MODEL") or OpenAI(base_url=BASE, api_key="local").models.list().data[0].id
    llm = ChatOpenAI(base_url=BASE, api_key="local", model=model, temperature=0.3)
    return create_agent(llm, TOOLS), model


def main() -> None:
    voice = "--voice" in sys.argv
    try:
        agent, model = build_agent()
    except Exception as exc:
        sys.exit(f"cannot reach llama-server at {BASE}: {exc}")
    print(f"model: {model} | mode: {'voice' if voice else 'text'} | /voice /text /quit")

    history = []
    while True:
        try:
            if voice:
                print("🎤", end=" ")
                user = listen()
                if user:
                    print(user)
            else:
                user = input("\nyou> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not user:
            continue
        if user in ("/quit", "/exit", "exit", "quit"):
            break
        if user == "/voice":
            voice = True
            continue
        if user == "/text":
            voice = False
            continue

        history.append(("user", user))
        reply = ""
        for step in agent.stream({"messages": history}, stream_mode="values"):
            last = step["messages"][-1]
            if getattr(last, "tool_calls", None):
                print("  ·", ", ".join(c["name"] for c in last.tool_calls))
            reply = last.content
        history = step["messages"]
        print(f"\nai> {reply}")
        if voice and reply:
            speak(reply)


if __name__ == "__main__":
    main()
