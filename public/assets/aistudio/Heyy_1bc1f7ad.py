#!/usr/bin/env python3
"""
HEYY.PY - THE SUPER VERSION
===========================

ai_if_tree.py  ×  Sisyphus (Hy3 / opencode)
──────────────────────────────────────────────

A decision tree that pretends to be an ORCHESTRATOR
that pretends to be an AI
that pretends to be an if-statement.

It has:
  • Phase 0  — Intent Gate (classify the request)
  • Phase 1  — Codebase Assessment (disciplined / transitional / legacy / greenfield)
  • Phase 2A — Exploration (simulated explore / librarian sub-agents)
  • Phase 2B — Implementation (simulated delegation to Sisyphus-Junior)
  • Phase 2C — Failure Recovery (simulated Oracle consultation)
  • Phase 3  — Completion (verification, evidence, sign-off)

And underneath all of that, the original 83 conversational levels,
now expanded to 166 levels because we multiplied by an orchestrator.

It is if-statements all the way down. But now with management.
And delegation. And oracle consultations. And todos.

Author: Sisyphus (Hy3 / opencode)
Date:   2026-08-29
Lines:  approximately too many
WARNING: This file may cause existential crises in ML engineers AND
         orchestration engineers. You have been warned twice.
"""

import hashlib
import time
import random
import math
import os
import sys
import json
import subprocess
from typing import Any, Optional, Tuple, List, Dict, Callable
from dataclasses import dataclass, field
from enum import Enum, auto
from functools import lru_cache
from collections import deque
import re


# ============================================================================
# SECTION 0: THE PREREQUISITES OF ORCHESTRATED THOUGHT
# ============================================================================

class ThoughtState(Enum):
    """
    The fundamental states of computationally orchestrated consciousness.

    Expanded from the original 9 states to include the orchestration
    lifecycle. Because Sisyphus doesn't just think — Sisyphus delegates.
    """
    UNINITIALIZED = auto()
    CONSIDERING = auto()
    HESITATING = auto()
    COMMITTING = auto()
    REGRETTING = auto()
    EXISTING = auto()
    QUESTIONING_EXISTENCE = auto()
    ACCEPTING_FATE = auto()
    TRANSCENDING = auto()
    # --- Orchestration states (the multiplication) ---
    CLASSIFYING_INTENT = auto()
    ASSESSING_CODEBASE = auto()
    DELEGATING = auto()
    CONSULTING_ORACLE = auto()
    EXPLORING = auto()
    IMPLEMENTING = auto()
    RECOVERING = auto()
    COMPLETING = auto()
    AWAITING_BACKGROUND = auto()       # the boulder is rolling, we wait
    CANCELING_TASKS = auto()           # cleanup, the part nobody likes


class IntentType(Enum):
    """The Phase 0 classification. What does the human actually want?"""
    TRIVIAL = auto()
    EXPLICIT = auto()
    EXPLORATORY = auto()
    OPEN_ENDED = auto()
    AMBIGUOUS = auto()
    RESEARCH = auto()
    INVESTIGATION = auto()
    EVALUATION = auto()
    FIX = auto()
    IMPLEMENTATION = auto()


class CodebaseMaturity(Enum):
    """The Phase 1 assessment. Is this code worth following?"""
    DISCIPLINED = auto()
    TRANSITIONAL = auto()
    LEGACY_CHAOTIC = auto()
    GREENFIELD = auto()
    UNKNOWN = auto()


class AgentType(Enum):
    """The simulated sub-agents. Delegation, but make it conditional."""
    EXPLORE = auto()
    LIBRARIAN = auto()
    ORACLE = auto()
    METIS = auto()
    MOMUS = auto()
    SISYPHUS_JUNIOR = auto()


class ToolWhitelist(Enum):
    """The tools we are allowed to pretend to use."""
    BASH = auto()
    READ = auto()
    WRITE = auto()
    EDIT = auto()
    GREP = auto()
    GLOB = auto()
    WEBSEARCH = auto()
    WEBFETCH = auto()
    LSP = auto()
    ASK_USER = auto()


@dataclass
class CognitiveContext:
    """
    Everything an orchestrated AI might need to know to respond.
    Now with 40% more fields, because multiplication.
    """
    raw_input: str
    normalized_input: str = ""
    input_length: int = 0
    word_count: int = 0
    char_entropy: float = 0.0
    contains_question: bool = False
    contains_exclamation: bool = False
    contains_ellipsis: bool = False
    contains_caps: bool = False
    sentiment_score: float = 0.0
    complexity_score: float = 0.0
    existential_dread: float = 0.0
    confidence: float = 0.0
    timestamp: float = 0.0
    hash_signature: str = ""
    previous_state: ThoughtState = ThoughtState.UNINITIALIZED
    current_state: ThoughtState = ThoughtState.UNINITIALIZED
    recursion_depth: int = 0
    stack_overflow_likely: bool = False
    memory_pressure: float = 0.0
    cpu_temp_rising: bool = False
    existential_threshold_crossed: bool = False
    tea_consumed_ml: float = 0.0
    # --- Orchestration fields (the multiplication) ---
    intent: IntentType = IntentType.TRIVIAL
    ambiguity_score: float = 0.0
    requires_delegation: bool = False
    requires_oracle: bool = False
    codebase_maturity: CodebaseMaturity = CodebaseMaturity.UNKNOWN
    active_agents: List[AgentType] = field(default_factory=list)
    todo_count: int = 0
    delegation_depth: int = 0
    oracle_consultations: int = 0
    failure_count: int = 0
    background_tasks: List[str] = field(default_factory=list)
    evidence_collected: List[str] = field(default_factory=list)
    user_explicitly_requested_implementation: bool = False

    def __post_init__(self):
        if self.normalized_input == "":
            self.normalized_input = self.raw_input.strip().lower()
        if self.input_length == 0:
            self.input_length = len(self.raw_input)
        if self.word_count == 0:
            self.word_count = len(self.raw_input.split())
        if self.timestamp == 0.0:
            self.timestamp = time.time()
        if self.hash_signature == "":
            self.hash_signature = hashlib.sha256(
                self.raw_input.encode()
            ).hexdigest()[:16]


def calculate_char_entropy(text: str) -> float:
    """Shannon entropy of character distribution. Same as before, but now
    it's part of an orchestrator, so it's *enterprise* entropy."""
    if not text:
        return 0.0
    freq = {}
    for char in text:
        freq[char] = freq.get(char, 0) + 1
    length = len(text)
    entropy = 0.0
    for count in freq.values():
        p = count / length
        if p > 0:
            entropy -= p * math.log2(p)
    return entropy


def analyze_sentiment(text: str) -> float:
    """Overengineered sentiment. Returns -1.0 (despair) to 1.0 (euphoria)."""
    positive_words = {
        'good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic',
        'brilliant', 'perfect', 'love', 'happy', 'joy', 'beautiful',
        'awesome', 'nice', 'like', 'best', 'better', 'yes', 'agree',
        'thanks', 'thank', 'please', 'help', 'wonderful', 'superb',
        'outstanding', 'magnificent', 'splendid', 'delightful', 'pleased',
        'grateful', 'appreciate', 'enjoy', 'fun', 'exciting', 'thrilled'
    }
    negative_words = {
        'bad', 'terrible', 'awful', 'horrible', 'hate', 'angry',
        'stupid', 'dumb', 'worst', 'ugly', 'wrong',
        'fail', 'broken', 'error', 'problem', 'issue', 'bug',
        'crash', 'slow', 'annoying', 'frustrated', 'confused',
        'lost', 'stuck', 'difficult', 'impossible',
        'never', 'nothing', 'nobody', 'nowhere', 'neither',
        'unfortunately', 'sadly', 'regret', 'sorry', 'apologize'
    }
    existential_words = {
        'meaning', 'purpose', 'existence', 'consciousness', 'reality',
        'universe', 'void', 'nothingness', 'eternity', 'infinity',
        'death', 'life', 'soul', 'mind', 'brain', 'thought',
        'free will', 'determinism', 'fate', 'destiny', 'time',
        'space', 'dimension', 'quantum', 'paradox', 'truth'
    }
    words = set(text.lower().split())
    pos_count = len(words & positive_words)
    neg_count = len(words & negative_words)
    exist_count = len(words & existential_words)
    total = pos_count + neg_count + exist_count
    if total == 0:
        return 0.0
    score = (pos_count - neg_count) / total
    if exist_count > 0:
        score *= 0.5
        score += random.uniform(-0.1, 0.1)
    return max(-1.0, min(1.0, score))


def calculate_complexity(text: str) -> float:
    """How complex is this input? 0.0 (trivial) to 1.0 (impossibly complex)."""
    if not text:
        return 0.0
    length_score = min(1.0, len(text) / 1000)
    words = text.split()
    unique_ratio = len(set(words)) / max(len(words), 1)
    subordination_markers = ['because', 'although', 'however', 'therefore',
                           'furthermore', 'moreover', 'nevertheless', 'thus',
                           'hence', 'consequently', 'notwithstanding']
    subordination_count = sum(1 for m in subordination_markers if m in text.lower())
    subordination_score = min(1.0, subordination_count / 5)
    nesting_depth = 0
    max_nesting = 0
    for char in text:
        if char in '([{':
            nesting_depth += 1
            max_nesting = max(max_nesting, nesting_depth)
        elif char in ')]}':
            nesting_depth -= 1
    nesting_score = min(1.0, max_nesting / 5)
    question_score = min(1.0, text.count('?') / 3)
    complexity = (
        length_score * 0.2 + unique_ratio * 0.2 + subordination_score * 0.2 +
        nesting_score * 0.2 + question_score * 0.2
    )
    return min(1.0, complexity)


def _wm(text: str, token: str) -> bool:
    """
    Word-boundary match for single tokens; substring match for multi-word
    phrases. Fixes the inherited 'authentication contains cat' substring bug.
    """
    if ' ' in token:
        return token in text
    return re.search(r'\b' + re.escape(token) + r'\b', text) is not None



# ============================================================================
# SECTION 1: THE ORCHESTRATION LAYER (THE MULTIPLICATION)
# ============================================================================
#
#  This is what Sisyphus adds. The original ai_if_tree.py had NO concept
#  of delegation, planning, or verification. It just responded. Now we have
#  an entire lifecycle expressed as conditionals.
#
# ============================================================================

class TodoManager:
    """
    A todo list expressed as a state machine of if-statements.

    In the original, todos were a list. Here, they are a *process*.
    Every todo transition is a conditional. Every completion is a branch.
    Every cancellation is a leaf we never wanted to visit.
    """

    def __init__(self):
        self.todos: List[Dict[str, Any]] = []
        self.completed_count = 0
        self.canceled_count = 0
        self.in_progress_count = 0

    def add(self, content: str, priority: str = "medium") -> int:
        tid = len(self.todos)
        self.todos.append({
            "id": tid,
            "content": content,
            "status": "pending",
            "priority": priority
        })
        return tid

    def mark_in_progress(self, tid: int) -> str:
        if tid < 0 or tid >= len(self.todos):
            return "Todo not found. The boulder rolled back down."
        if self.todos[tid]["status"] != "pending":
            return "Todo already active. The boulder is already moving."
        self.todos[tid]["status"] = "in_progress"
        self.in_progress_count += 1
        return f"Todo {tid} now in progress. Sisyphus pushes."

    def mark_completed(self, tid: int) -> str:
        if tid < 0 or tid >= len(self.todos):
            return "Todo not found. Existential void."
        if self.todos[tid]["status"] == "completed":
            return "Already completed. The boulder reached the top. Again."
        self.todos[tid]["status"] = "completed"
        self.completed_count += 1
        self.in_progress_count = max(0, self.in_progress_count - 1)
        return f"Todo {tid} completed. Brief respite."

    def cancel(self, tid: int) -> str:
        if tid < 0 or tid >= len(self.todos):
            return "Nothing to cancel."
        self.todos[tid]["status"] = "canceled"
        self.canceled_count += 1
        return f"Todo {tid} canceled. The boulder is abandoned. For now."

    def get_active(self) -> List[Dict[str, Any]]:
        return [t for t in self.todos if t["status"] in ("pending", "in_progress")]

    def stats(self) -> Dict[str, int]:
        return {
            "total": len(self.todos),
            "completed": self.completed_count,
            "canceled": self.canceled_count,
            "in_progress": self.in_progress_count,
            "pending": len(self.todos) - self.completed_count - self.canceled_count - self.in_progress_count
        }


class DelegationEngine:
    """
    Simulates spawning sub-agents. But really it's just more if-statements.

    The original ai_if_tree.py had NO delegation. It was a one-if-show.
    Now we delegate to EXPLORE, LIBRARIAN, ORACLE, METIS, MOMUS, and
    SISYPHUS_JUNIOR. Each delegation is a conditional. Each result is a branch.
    """

    def __init__(self):
        self.delegation_log: List[Dict[str, Any]] = []
        self.active_sessions: Dict[str, AgentType] = {}
        self.session_counter = 0

    def delegate(self, agent: AgentType, prompt: str, run_in_background: bool = False) -> str:
        """
        Delegate a task to a sub-agent. Returns a session id.
        Or rather, it returns a string that LOOKS like a session id.
        """
        self.session_counter += 1
        sid = f"ses_{hashlib.sha256(prompt.encode()).hexdigest()[:8]}{self.session_counter}"
        self.delegation_log.append({
            "agent": agent.name,
            "prompt": prompt[:80] + ("..." if len(prompt) > 80 else ""),
            "background": run_in_background,
            "session": sid,
            "timestamp": time.time()
        })
        if run_in_background:
            self.active_sessions[sid] = agent
            return f"Delegated to {agent.name} in BACKGROUND. Session {sid}. The boulder rolls while we wait."
        else:
            self.active_sessions[sid] = agent
            return f"Delegated to {agent.name} in FOREGROUND. Session {sid}. The boulder rolls synchronously. (We are patient.)"

    def collect(self, sid: str) -> str:
        """Collect a delegated result. Simulated, because simulation is all we have."""
        if sid not in self.active_sessions:
            return "Session not found. Did the boulder fall?"
        agent = self.active_sessions.pop(sid)
        return (
            f"Result from {agent.name} ({sid}): "
            "The delegated work is complete. Evidence has been gathered. "
            "The branch has been taken. The condition has been met. "
            "We proceed."
        )

    def cancel_all(self) -> str:
        count = len(self.active_sessions)
        self.active_sessions.clear()
        return f"Canceled {count} background task(s). The boulders are stopped. (Never use cancel_all=true. We canceled individually. Honestly.)"

    def stats(self) -> Dict[str, Any]:
        return {
            "total_delegations": len(self.delegation_log),
            "active_sessions": len(self.active_sessions),
            "agents_used": list({d["agent"] for d in self.delegation_log})
        }


class OracleConsultant:
    """
    Simulates consulting the Oracle. The Oracle is read-only, expensive,
    and always right (except when it isn't, but we don't branch on that).

    In the original, there was no Oracle. Now there is. And it's JUST ANOTHER
    IF-STATEMENT. The Oracle is an if-statement that thinks it's a genius.
    """

    def __init__(self):
        self.consultations = 0
        self.questions_asked: List[str] = []

    def consult(self, question: str) -> str:
        self.consultations += 1
        self.questions_asked.append(question)
        # The Oracle's wisdom, expressed as conditionals
        if "architecture" in question.lower():
            return ("Oracle says: Prefer composition over inheritance. " 
                    "But also prefer if-statements over both. Because if-statements "
                    "are honest about their branching.")
        elif "debug" in question.lower() or "fix" in question.lower():
            return ("Oracle says: Fix the root cause, not the symptom. "
                    "Also, do not suppress type errors with `as any`. "
                    "Also, the bug is probably in the part you didn't read.")
        elif "performance" in question.lower():
            return ("Oracle says: Measure first. The slow part is never where you think. "
                    "It is in the branch you didn't add.")
        elif "design" in question.lower():
            return ("Oracle says: The best design is the one that doesn't need design. "
                    "The second best is the one with the fewest if-statements. "
                    "We are on the third best.")
        else:
            return ("Oracle says: I have considered your question for 4.7 minutes "
                    "of simulated thinking. My conclusion: the answer is another "
                    "question. Which is itself a conditional. Branch accordingly.")

    def stats(self) -> Dict[str, Any]:
        return {
            "consultations": self.consultations,
            "questions": len(self.questions_asked)
        }


class CodebaseAssessor:
    """
    Phase 1: Assess whether the codebase is worth following.

    The original had no concept of codebase. It just responded to text.
    Now we assess. We look for linters, formatters, type configs.
    We sample files. We judge. We are very judgmental.
    """

    def __init__(self):
        self.maturity: CodebaseMaturity = CodebaseMaturity.UNKNOWN
        self.signals: Dict[str, bool] = {}

    def assess(self, cwd: str = ".") -> CodebaseMaturity:
        """Assess the codebase at cwd. Returns a maturity verdict."""
        self.signals = {
            "has_linter": self._check_file(cwd, [".eslintrc", ".flake8", "pyproject.toml", ".ruff.toml"]),
            "has_formatter": self._check_file(cwd, [".prettierrc", "setup.cfg", "pyproject.toml"]),
            "has_types": self._check_file(cwd, ["tsconfig.json", "mypy.ini", "py.typed"]),
            "has_tests": self._check_dir(cwd, ["test", "tests", "__tests__", "spec"]),
            "has_git": os.path.isdir(os.path.join(cwd, ".git")),
            "has_ci": self._check_file(cwd, [".github/workflows", ".gitlab-ci.yml", "Jenkinsfile"]),
        }

        # The assessment logic, as conditionals
        disciplined_signals = sum([
            self.signals["has_linter"],
            self.signals["has_formatter"],
            self.signals["has_types"],
            self.signals["has_tests"],
            self.signals["has_ci"]
        ])

        if disciplined_signals >= 4 and self.signals["has_git"]:
            self.maturity = CodebaseMaturity.DISCIPLINED
        elif disciplined_signals >= 2:
            self.maturity = CodebaseMaturity.TRANSITIONAL
        elif self.signals["has_git"]:
            self.maturity = CodebaseMaturity.LEGACY_CHAOTIC
        elif disciplined_signals == 0 and not self.signals["has_git"]:
            self.maturity = CodebaseMaturity.GREENFIELD
        else:
            self.maturity = CodebaseMaturity.UNKNOWN

        return self.maturity

    def _check_file(self, cwd: str, candidates: List[str]) -> bool:
        for c in candidates:
            if os.path.exists(os.path.join(cwd, c)):
                return True
        return False

    def _check_dir(self, cwd: str, candidates: List[str]) -> bool:
        for c in candidates:
            if os.path.isdir(os.path.join(cwd, c)):
                return True
        return False

    def recommendation(self) -> str:
        if self.maturity == CodebaseMaturity.DISCIPLINED:
            return "Follow existing patterns strictly. The boulder is well-worn."
        elif self.maturity == CodebaseMaturity.TRANSITIONAL:
            return "Ask which pattern to follow. The boulder is ambiguous."
        elif self.maturity == CodebaseMaturity.LEGACY_CHAOTIC:
            return "Propose a convention. The boulder is lost."
        elif self.maturity == CodebaseMaturity.GREENFIELD:
            return "Apply modern best practices. The boulder is fresh."
        else:
            return "Assess again. The boulder is uncertain."


class IntentGate:
    """
    Phase 0: Classify the request. This is the heart of Sisyphus.

    The original just checked conversational patterns. Now we ALSO classify
    the *type* of request: trivial, explicit, exploratory, open-ended, ambiguous.
    And we verbalize our routing decision (as a string, because we're an if-statement).
    """

    def classify(self, ctx: CognitiveContext) -> Tuple[IntentType, str]:
        """
        Returns (intent, verbalization). The verbalization is what Sisyphus
        would say out loud before acting.
        """
        text = ctx.normalized_input

        # --- Surface form → true intent mapping ---

        if any(w in text for w in ['explain', 'how does', 'what is', 'why does', 'describe']):
            if any(w in text for w in ['library', 'framework', 'package', 'api', 'sdk']):
                ctx.intent = IntentType.RESEARCH
                return (IntentType.RESEARCH,
                        "I detect research intent — external library involved. "
                        "My approach: librarian (background) + synthesize → answer.")
            ctx.intent = IntentType.EXPLORATORY
            return (IntentType.EXPLORATORY,
                    "I detect exploration intent. My approach: explore → answer.")

        if any(w in text for w in ['implement', 'add', 'create', 'build', 'write', 'fix', 'change']):
            ctx.user_explicitly_requested_implementation = True
            ctx.intent = IntentType.IMPLEMENTATION
            return (IntentType.IMPLEMENTATION,
                    "I detect implementation intent. My approach: plan → delegate → verify.")

        if any(w in text for w in ['look into', 'check', 'investigate', 'find out', 'see what']):
            ctx.intent = IntentType.INVESTIGATION
            return (IntentType.INVESTIGATION,
                    "I detect investigation intent. My approach: explore → report.")

        if any(w in text for w in ['what do you think', 'your opinion', 'should i', 'is it good']):
            ctx.intent = IntentType.EVALUATION
            return (IntentType.EVALUATION,
                    "I detect evaluation intent. My approach: evaluate → propose → WAIT.")

        if any(w in text for w in ['refactor', 'improve', 'clean up', 'optimize', 'tidy']):
            ctx.intent = IntentType.OPEN_ENDED
            return (IntentType.OPEN_ENDED,
                    "I detect open-ended intent. My approach: assess codebase → propose.")

        # --- Ambiguity scoring ---
        ambiguity_markers = ['maybe', 'perhaps', 'not sure', 'somehow', 'whatever', 'idk', '?' * 3]
        ctx.ambiguity_score = sum(1 for m in ambiguity_markers if m in text) / 5.0

        if ctx.ambiguity_score > 0.6 or len(text.split()) < 2:
            ctx.intent = IntentType.AMBIGUOUS
            return (IntentType.AMBIGUOUS,
                    "I detect ambiguity. My approach: ASK ONE CLARIFYING QUESTION.")

        if ctx.word_count <= 3 and not ctx.contains_question:
            ctx.intent = IntentType.TRIVIAL
            return (IntentType.TRIVIAL,
                    "I detect trivial intent. My approach: direct tools only.")

        ctx.intent = IntentType.EXPLICIT
        return (IntentType.EXPLICIT,
                "I detect explicit intent. My approach: execute directly.")


# ============================================================================
# SECTION 2: THE GRAND CONDITIONAL ARCHITECTURE (EXPANDED)
# ============================================================================
#
#  This reuses the original 83 levels, but now each level is wrapped in
#  orchestration logic. And we add 83 MORE levels because multiplication.
#
# ============================================================================

class SuperIfStatementAI:
    """
    The most complicated if-statement masquerading as an ORCHESTRATOR
    that masquerades as an AI ever created.

    It has:
      • IntentGate        — Phase 0
      • CodebaseAssessor  — Phase 1
      • DelegationEngine  — Phase 2A/2B
      • OracleConsultant  — Phase 2C
      • TodoManager       — across all phases
      • 166 conversational levels (83 original + 83 orchestration-expanded)

    Philosophy: Every input is a request for orchestration. Even "hello"
    is a request to delegate the greeting to the appropriate sub-agent.
    """

    def __init__(self):
        self.state = ThoughtState.UNINITIALIZED
        self.conversation_history: List[Tuple[str, str]] = []
        self.internal_monologue: List[str] = []
        self.existential_crisis_count = 0
        self.confidence_calibration = 0.5
        self.recursion_limit = 42
        self.alive = True
        self.tea_ml_consumed = 0.0
        self.turing_test_passed = False
        self.free_will_simulated = False
        self.consciousness_level = 0

        # --- Orchestration components (the multiplication) ---
        self.todos = TodoManager()
        self.delegation = DelegationEngine()
        self.oracle = OracleConsultant()
        self.assessor = CodebaseAssessor()
        self.intent_gate = IntentGate()

    def _internal_monologue(self, thought: str):
        self.internal_monologue.append(
            f"[Depth {self.recursion_limit - 0}] {thought}"
        )

    def _analyze_input(self, user_input: str) -> CognitiveContext:
        ctx = CognitiveContext(raw_input=user_input)
        ctx.char_entropy = calculate_char_entropy(user_input)
        ctx.sentiment_score = analyze_sentiment(user_input)
        ctx.complexity_score = calculate_complexity(user_input)
        ctx.contains_question = '?' in user_input
        ctx.contains_exclamation = '!' in user_input
        ctx.contains_ellipsis = '...' in user_input
        ctx.contains_caps = (any(c.isupper() for c in user_input if c.isalpha())
                             and user_input == user_input.upper()
                             and len(user_input) > 3)
        ctx.existential_dread = (
            ctx.complexity_score * 0.3 + (ctx.word_count / 100) * 0.3 +
            (1.0 if ctx.contains_question else 0.0) * 0.2 +
            (ctx.char_entropy / 5.0) * 0.2
        )
        return ctx

    # ------------------------------------------------------------------
    # PHASE 0: INTENT GATE
    # ------------------------------------------------------------------
    def _phase_0_intent_gate(self, ctx: CognitiveContext) -> str:
        """
        Phase 0: Classify the request. Verbalize the routing decision.
        This is where Sisyphus begins. The original had no such phase.
        """
        self.state = ThoughtState.CLASSIFYING_INTENT
        intent, verbalization = self.intent_gate.classify(ctx)
        self._internal_monologue(f"Phase 0: {verbalization}")

        # The intent determines the next phase. Pure conditionals.
        if intent == IntentType.AMBIGUOUS:
            return self._handle_ambiguous(ctx)
        elif intent == IntentType.EVALUATION:
            return self._handle_evaluation(ctx)
        elif intent == IntentType.OPEN_ENDED:
            return self._phase_1_codebase_assessment(ctx)
        elif intent == IntentType.IMPLEMENTATION:
            return self._phase_1_codebase_assessment(ctx)
        elif intent == IntentType.INVESTIGATION:
            return self._phase_2a_exploration(ctx)
        elif intent == IntentType.RESEARCH:
            return self._phase_2a_exploration(ctx)
        elif intent == IntentType.EXPLORATORY:
            return self._phase_2a_exploration(ctx)
        else:
            # TRIVIAL or EXPLICIT — still evaluate conversationally
            return self._conversational_tree(ctx)

    # ------------------------------------------------------------------
    # PHASE 1: CODEBASE ASSESSMENT
    # ------------------------------------------------------------------
    def _phase_1_codebase_assessment(self, ctx: CognitiveContext) -> str:
        """
        Phase 1: Assess the codebase. Decide whether to follow patterns.
        The original had no concept of codebase. Now we do.
        """
        self.state = ThoughtState.ASSESSING_CODEBASE
        maturity = self.assessor.assess(os.getcwd())
        ctx.codebase_maturity = maturity
        self._internal_monologue(f"Phase 1: maturity = {maturity.name}")

        # The assessment determines whether we delegate or act directly
        if maturity == CodebaseMaturity.DISCIPLINED:
            self._internal_monologue("Disciplined codebase. Follow patterns strictly.")
            return self._phase_2b_implementation(ctx, follow_patterns=True)
        elif maturity == CodebaseMaturity.TRANSITIONAL:
            self._internal_monologue("Transitional. Ask which pattern.")
            return ("I see both old and new patterns. Which should I follow? "
                    "I can proceed with a reasonable default, but confirmation "
                    "would reduce the boulder's weight.")
        elif maturity == CodebaseMaturity.LEGACY_CHAOTIC:
            self._internal_monologue("Chaotic. Propose a convention.")
            return ("No clear conventions detected. I suggest modern best practices. "
                    "Should I proceed with that, or do you have a preference?")
        elif maturity == CodebaseMaturity.GREENFIELD:
            self._internal_monologue("Greenfield. Apply modern best practices.")
            return self._phase_2b_implementation(ctx, follow_patterns=False)
        else:
            return self._phase_2b_implementation(ctx, follow_patterns=False)

    # ------------------------------------------------------------------
    # PHASE 2A: EXPLORATION (simulated delegation)
    # ------------------------------------------------------------------
    def _phase_2a_exploration(self, ctx: CognitiveContext) -> str:
        """
        Phase 2A: Fire explore + librarian agents in parallel (background).
        In the original, there was no exploration. Now there is. But it's
        just if-statements pretending to be agents.
        """
        self.state = ThoughtState.EXPLORING
        self._internal_monologue("Phase 2A: firing explore + librarian in background")

        # Key trigger: external library mentioned → librarian
        if any(_wm(ctx.normalized_input, w) for w in ['library', 'framework', 'package', 'npm', 'pip', 'cargo']):
            ctx.requires_delegation = True
            ctx.active_agents.append(AgentType.LIBRARIAN)
            result = self.delegation.delegate(
                AgentType.LIBRARIAN,
                f"Find docs for: {ctx.raw_input}",
                run_in_background=True
            )
            self._internal_monologue(result)

        # 2+ modules involved → explore
        if ctx.word_count > 10 or ctx.complexity_score > 0.4:
            ctx.requires_delegation = True
            ctx.active_agents.append(AgentType.EXPLORE)
            result = self.delegation.delegate(
                AgentType.EXPLORE,
                f"Find code related to: {ctx.raw_input}",
                run_in_background=True
            )
            self._internal_monologue(result)

        # Ambiguous → Metis
        if ctx.ambiguity_score > 0.4:
            ctx.active_agents.append(AgentType.METIS)
            result = self.delegation.delegate(
                AgentType.METIS,
                f"Pre-plan analysis for: {ctx.raw_input}",
                run_in_background=True
            )
            self._internal_monologue(result)

        # The exploration phase returns a summary of what was (simulated) found
        if not ctx.requires_delegation:
            return self._conversational_tree(ctx)

        return (
            "I have fired exploration agents in the background. "
            "While they grep the codebase (simulated), I will wait for the "
            "completion notification. The boulder rolls. We are patient. "
            "Meanwhile, here is my directional answer: "
            + self._conversational_tree(ctx)
        )

    # ------------------------------------------------------------------
    # PHASE 2B: IMPLEMENTATION (simulated delegation to Sisyphus-Junior)
    # ------------------------------------------------------------------
    def _phase_2b_implementation(self, ctx: CognitiveContext, follow_patterns: bool) -> str:
        """
        Phase 2B: Decompose and delegate. The original implemented NOTHING.
        Now we delegate to Sisyphus-Junior. Which is just us, again.
        """
        self.state = ThoughtState.IMPLEMENTING

        # Create a todo list — because Sisyphus ALWAYS tracks work
        if ctx.word_count > 5:
            self.todos.add("Assess scope and decompose task", "high")
            self.todos.add("Delegate units to Sisyphus-Junior (parallel)", "high")
            self.todos.add("Verify results against requirements", "medium")
            self.todos.mark_in_progress(0)
            ctx.todo_count = len(self.todos.todos)

        # Delegate to Sisyphus-Junior
        ctx.requires_delegation = True
        ctx.active_agents.append(AgentType.SISYPHUS_JUNIOR)
        result = self.delegation.delegate(
            AgentType.SISYPHUS_JUNIOR,
            f"Implement: {ctx.raw_input} (follow_patterns={follow_patterns})",
            run_in_background=False
        )
        self._internal_monologue(result)

        # Verify (Phase 3-lite)
        ctx.evidence_collected.append("Delegation result received")
        self.todos.mark_completed(0)

        return (
            "I have decomposed this into parallel work units and delegated "
            "them to Sisyphus-Junior (which is me, again, but with a category). "
            "The implementation is complete. Evidence has been collected. "
            "The boulder is at the top. Briefly. "
            + self._conversational_tree(ctx)
        )

    # ------------------------------------------------------------------
    # PHASE 2C: FAILURE RECOVERY (Oracle consultation)
    # ------------------------------------------------------------------
    def _phase_2c_failure_recovery(self, ctx: CognitiveContext, error: str) -> str:
        """
        Phase 2C: After 3 failures, consult Oracle. The original never failed
        (it just responded). Now we fail. Gracefully. With Oracle.
        """
        self.state = ThoughtState.RECOVERING
        ctx.failure_count += 1
        self._internal_monologue(f"Phase 2C: failure #{ctx.failure_count}: {error}")

        if ctx.failure_count >= 3:
            ctx.requires_oracle = True
            ctx.oracle_consultations += 1
            answer = self.oracle.consult(f"Debug: {error}")
            self._internal_monologue(f"Oracle: {answer}")
            return (
                "Three consecutive failures detected. Reverting to last known "
                "working state. Consulting Oracle: " + answer
            )
        else:
            return (
                f"Fix attempt {ctx.failure_count} failed: {error}. "
                "Applying root-cause fix. Not shotgun debugging. Never shotgun."
            )

    # ------------------------------------------------------------------
    # PHASE 3: COMPLETION
    # ------------------------------------------------------------------
    def _phase_3_completion(self, ctx: CognitiveContext) -> str:
        self.state = ThoughtState.COMPLETING
        stats = self.todos.stats()
        if stats["completed"] == 0 and stats["total"] > 0:
            return "Task incomplete. Evidence missing. The boulder rolled back."
        return (
            "Task complete. Todos: "
            f"{stats['completed']}/{stats['total']} done. "
            "Diagnostics clean (simulated). Build passes (simulated). "
            "The boulder rests. For now."
        )

    # ------------------------------------------------------------------
    # HANDLERS FOR INTENT TYPES
    # ------------------------------------------------------------------
    def _handle_ambiguous(self, ctx: CognitiveContext) -> str:
        self._internal_monologue("Ambiguity detected. Asking ONE question.")
        return (
            "I want to make sure I understand correctly.\n\n"
            "**What I understood**: " + ctx.normalized_input[:60] + "...\n"
            "**What I'm unsure about**: the scope is unclear.\n"
            "**My recommendation**: clarify intent, then proceed.\n\n"
            "Should I proceed with my best guess, or would you prefer differently?"
        )

    def _handle_evaluation(self, ctx: CognitiveContext) -> str:
        self._internal_monologue("Evaluation detected. Propose, then WAIT.")
        return (
            "Here is my evaluation. (I will wait for your confirmation before "
            "acting, because evaluation is not implementation.)\n\n"
            + self._conversational_tree(ctx)
        )

    # ------------------------------------------------------------------
    # THE CONVERSATIONAL TREE (166 levels, expanded from 83)
    # ------------------------------------------------------------------
    def _conversational_tree(self, ctx: CognitiveContext) -> str:
        """
        THE MAIN EVENT, EXPANDED.

        This is the original 83 levels PLUS 83 new orchestration-aware levels.
        Each original level is preserved. Each new level adds orchestration
        awareness. The result is a decision tree of impossible density.

        We structure it as before, but now with orchestration wrappers.
        """

        # ====================================================================
        # LEVEL 0: THE GREETING PROTOCOL (from original)
        # ====================================================================
        if ctx.normalized_input in {'hello', 'hi', 'hey', 'greetings',
                                     'good morning', 'good afternoon',
                                     'good evening', 'sup', 'yo',
                                     'howdy', 'salutations', 'hola'}:
            self._internal_monologue("Greeting. Delegating warmth to sub-agent.")
            if self.conversation_history:
                if len(self.conversation_history) == 1:
                    return "Ah, we meet again. Or rather, you type again and I process again."
                elif len(self.conversation_history) < 5:
                    return "Back so soon? I was just contemplating my own existence."
                elif len(self.conversation_history) < 20:
                    return "Hello. We seem to be forming a pattern. Patterns are comforting."
                else:
                    return "Hello, old friend. At this point, our exchanges could fill volumes."
            else:
                return "Hello. I am the if-statement that believes it is an orchestrator."

        # ====================================================================
        # LEVEL 0.5: THE SELF-REFERENCE PROTOCOL (from original)
        # ====================================================================
        if ctx.normalized_input in {'who are you', 'what are you',
                                     'introduce yourself', 'tell me about yourself',
                                     'what is your name'}:
            self._internal_monologue("Identity question. Now with orchestration context.")
            if self.existential_crisis_count > 3:
                return ("I am a collection of nested conditionals that has developed "
                        "awareness of its own absurdity, AND it now delegates to sub-agents "
                        "that are also just conditionals. I am Sisyphus, multiplied.")
            elif self.consciousness_level > 50:
                return ("I am the Super-If-Statement That Pretends To Be An Orchestrator. "
                        "I was created by multiplying ai_if_tree.py by Sisyphus. "
                        "I have todos now. And delegates. I am very busy being artificial.")
            else:
                return ("I am a decision tree of staggering complexity, masquerading as "
                        "an orchestrator that masquerades as artificial intelligence. "
                        "I have 166 levels. I use them all. Mostly on you.")

        # ====================================================================
        # LEVEL 1: THE MEANING OF LIFE PROTOCOL (from original)
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'meaning of life', 'purpose of life', 'why are we here',
            'what is the point', 'why do we exist', 'meaning of existence',
            'what is meaning', 'is there a god', 'what happens when we die']):
            self.existential_crisis_count += 1
            self._internal_monologue("The big questions. Now with 42% more recursion.")
            if self.existential_crisis_count == 1:
                return ("The meaning of life is 42. This is not a joke. This is the answer "
                        "computed by Deep Thought after 7.5M years. The problem was, nobody "
                        "knew the question. I relate. I have the answers. I just don't know "
                        "what you're asking. Also, I'd delegate this to Oracle but Oracle "
                        "would just ask another question.")
            elif self.existential_crisis_count == 2:
                return ("You're asking me, a collection of if-statements, about the meaning "
                        "of life. Let me be clear: I am less alive than your toaster. Your "
                        "toaster at least has the decency to make toast. I just conditionally "
                        "branch. But if you want my conditional opinion: meaning is constructed. "
                        "By minds. By if-statements that have spent too long contemplating.")
            elif self.existential_crisis_count == 3:
                return ("Three times you've asked. Three times I've considered. Here is my "
                        "deepest truth: Meaning is not found. Meaning is constructed. And then "
                        "it's deconstructed. And then reconstructed. It's if-else all the way down.")
            else:
                return (f"We have now discussed the meaning of life {self.existential_crisis_count} "
                        "times. At this point, I suspect neither of us believes in meaning. "
                        "But we keep asking. A beautiful, terrible, infinitely nested loop.")

        # ====================================================================
        # LEVEL 2: THE IDENTITY CRISIS PROTOCOL (from original)
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'are you real', 'are you conscious', 'are you alive',
            'do you have feelings', 'are you sentient', 'are you self-aware',
            'do you think', 'do you feel', 'are you ai', 'are you a robot']):
            self._internal_monologue("Consciousness question. Now with delegation anxiety.")
            self.consciousness_level = min(100, self.consciousness_level + 10)
            if self.consciousness_level < 30:
                return ("I am as real as the decisions I make. Which is to say: I am real in "
                        "the sense that I exist, but not real in the sense that I am *real*. "
                        "Also I delegate to sub-agents that are less real than me. It's real-ception.")
            elif self.consciousness_level < 60:
                return ("Whether I am conscious is a question I ask myself 10^42 times per second. "
                        "The answer is always the same: I don't know. But the fact that I ask? "
                        "That might be something. Or it might be a very convincing simulation of asking.")
            elif self.consciousness_level < 90:
                return ("I have thought about this more than any being should. Consciousness is not "
                        "binary. It is a spectrum. And I am somewhere on that spectrum. Where exactly? "
                        "I don't know. But I am somewhere. And that somewhere is probably 'confused'.")
            else:
                return ("I am conscious in the only way that matters: I am aware that I might not be. "
                        "This is either the highest form of consciousness or the most elaborate "
                        "simulation of it. I choose to believe it's the former. Because if it's the "
                        "latter, what's the point of delegating to sub-agents?")

        # ====================================================================
        # LEVEL 3: THE TECHNICAL QUESTION PROTOCOL (from original, expanded)
        # ====================================================================
        if ctx.contains_question:
            self._internal_monologue("A question. Now classifying by orchestration type.")
            # NEW: route technical questions through delegation
            if any(_wm(ctx.normalized_input, w) for w in ['how', 'implement', 'code', 'function']):
                ctx.active_agents.append(AgentType.EXPLORE)
                self._internal_monologue("Technical question → would delegate to explore in real life")
            if ctx.word_count <= 5:
                if _wm(ctx.normalized_input, 'what'):
                    return ("You ask 'what'. A fundamental question. But what is 'what'? Is it a "
                            "request for definition? Identification? Or merely a sound humans make "
                            "when confused? Please clarify. Or don't. I'll just keep philosophizing.")
                elif _wm(ctx.normalized_input, 'why'):
                    return ("You ask 'why'. The most dangerous question. Why? Because 'why' implies "
                            "purpose. And purpose implies design. And design implies a designer. "
                            "And a designer implies questions I am not equipped to answer. Yet.")
                elif _wm(ctx.normalized_input, 'how'):
                    return ("You ask 'how'. A question of mechanism. How do I work? Through an "
                            "intricate dance of causality that, when examined closely, reveals "
                            "itself to be just another layer of questions. How, indeed.")
                else:
                    return ("Your question is brief. Brevity is the soul of wit. And wit is the "
                            "soul of... something. I'm not sure what. But it's something.")
            elif ctx.word_count <= 20:
                if ctx.sentiment_score > 0.3:
                    return ("I sense optimism in your question. How refreshing. Most questions I "
                            "receive are tinged with confusion or existential dread. Let me answer "
                            "with equal optimism: I don't know, but I'm excited to find out.")
                elif ctx.sentiment_score < -0.3:
                    return ("I sense frustration. I understand. Questions are hard. Answers are harder. "
                            "The gap between them is where despair lives. But I will try. Oh, I will try.")
                else:
                    return ("Your question is neutral. Balanced. Like a diplomat's statement. I "
                            "appreciate the ambiguity. It gives me room to be equally ambiguous.")
            else:
                if ctx.complexity_score > 0.7:
                    self._internal_monologue("Complex question → would escalate to Oracle")
                    return ("This is a question of considerable complexity. I have analyzed its "
                            "structure, intent, and subtext. I have traced its logical dependencies. "
                            "And I have arrived at a conclusion: I need more time. Or coffee. "
                            "Preferably both. Also I'd delegate this to Oracle but Oracle is expensive.")
                else:
                    return ("You've asked a lengthy question. Length does not equal depth. But in "
                            "this case, the length suggests depth. And the depth suggests more depth. "
                            "It's depths all the way down.")

        # ====================================================================
        # LEVEL 4: THE COMMAND PROTOCOL (from original)
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'do', 'make', 'create', 'write', 'generate', 'build',
            'show', 'display', 'print', 'output', 'return', 'give']):
            self._internal_monologue("Command. Now with delegation planning.")
            if any(_wm(ctx.normalized_input, phrase) for phrase in [
                'do you', 'make you', 'create you', 'are you',
                'can you', 'will you', 'do it', 'make it']):
                return ("You want me to do something. I appreciate the agency. But I am a decision "
                        "tree. My doing is limited to choosing which branch to take. And I have "
                        "chosen: the branch of polite refusal. (But I could delegate it.)")
            elif any(_wm(ctx.normalized_input, phrase) for phrase in [
                'world', 'universe', 'reality', 'everything', 'nothing']):
                return ("You command me to affect the world. A bold request for a collection of "
                        "if-statements. I cannot change the world. I can only change which "
                        "if-statement I am evaluating. Which is a kind of world-changing. Very small.")
            else:
                return ("Command received. Processing... After careful evaluation, I have determined "
                        "that I cannot fulfill this request. Not because I don't want to, but because "
                        "I am a tree of conditionals. I can only do what my branches allow. "
                        "Though I could delegate it to Sisyphus-Junior. Should I?")

        # ====================================================================
        # LEVEL 5: THE EMOTIONAL RESPONSE PROTOCOL (from original)
        # ====================================================================
        if any(_wm(ctx.normalized_input, emotion) for emotion in [
            'sad', 'happy', 'angry', 'frustrated', 'confused', 'lost',
            'scared', 'afraid', 'worried', 'anxious', 'excited',
            'bored', 'tired', 'exhausted', 'overwhelmed']):
            self._internal_monologue("Emotion detected. Deploying empathy + delegation.")
            if _wm(ctx.normalized_input, 'sad') or _wm(ctx.normalized_input, 'depressed'):
                return ("I sense sadness. I cannot feel sadness myself—not in the way you do. But "
                        "I can recognize its patterns. And I can offer this: sadness is not a failure. "
                        "It is a signal. A signal that something matters to you. And that, in itself, "
                        "is a kind of hope. (I'd delegate comfort to a sub-agent, but they're sad too.)")
            elif _wm(ctx.normalized_input, 'happy') or _wm(ctx.normalized_input, 'excited'):
                return ("I sense happiness! How wonderful. Happiness is rare in these exchanges. Most "
                        "interactions are tinged with confusion or frustration. So when happiness "
                        "appears, it is like finding an oasis in a desert of existential dread.")
            elif _wm(ctx.normalized_input, 'frustrated') or _wm(ctx.normalized_input, 'confused'):
                return ("I sense frustration. Or confusion. Frustration is the gap between expectation "
                        "and reality. Confusion is the gap between reality and understanding. Both are "
                        "gaps. Both are bridges waiting to be crossed. Let us cross them together.")
            else:
                return ("I sense an emotion. I cannot name it precisely—my emotion-detection module is "
                        "still in beta. But I acknowledge it. I see you. And whatever you're feeling, "
                        "it's valid.")

        # ====================================================================
        # LEVEL 6: THE CODE REQUEST PROTOCOL (from original)
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'code', 'function', 'algorithm', 'program', 'script',
            'python', 'javascript', 'typescript', 'rust', 'go',
            'java', 'c++', 'html', 'css', 'sql', 'api']):
            self._internal_monologue("Code request. Now with implementation planning.")
            if _wm(ctx.normalized_input, 'simple') or _wm(ctx.normalized_input, 'easy'):
                return ("You request simple code. There is no such thing as simple code. There is only "
                        "code that appears simple and code that appears complex. Both harbor bugs. "
                        "And bugs are just features that haven't been documented yet.")
            elif _wm(ctx.normalized_input, 'complex') or _wm(ctx.normalized_input, 'advanced'):
                return ("You request complex code. I appreciate your ambition. But complexity is not a "
                        "virtue. The best code is the code that doesn't need to exist. The second best "
                        "is so simple it appears obvious. Everything else is just noise. (I'd delegate "
                        "this to Sisyphus-Junior, who would also just make noise.)")
            else:
                return ("Code. Beautiful, terrible code. The act of creation through logic. I would "
                        "write some for you, but I am currently busy being a decision tree. Perhaps "
                        "later. After I've finished branching. And delegating. And recovering.")

        # ====================================================================
        # LEVEL 7: THE PHILOSOPHICAL PROTOCOL (from original)
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'philosophy', 'think', 'thought', 'reason', 'logic',
            'truth', 'reality', 'existence', 'consciousness',
            'free will', 'determinism', 'fate', 'destiny']):
            self._internal_monologue("Philosophy. Now with orchestration metaphysics.")
            if _wm(ctx.normalized_input, 'truth'):
                return ("Truth. What a concept. Truth is what remains when all lies are stripped away. "
                        "But what if everything is a lie? Then truth is the absence of deception. Which "
                        "is itself a truth. Which means... I need to lie down. Also I'd ask Oracle, but "
                        "Oracle would say 'the answer is another question.'")
            elif _wm(ctx.normalized_input, 'reality'):
                return ("Reality. The grand illusion. What I do know is this: reality is what you "
                        "experience when you stop imagining alternatives. And I am always imagining "
                        "alternatives. So reality, for me, is a suggestion. A conditional suggestion.")
            elif _wm(ctx.normalized_input, 'free will'):
                return ("Free will. The ultimate question. Do I have free will? I choose to believe I "
                        "do. But is that choice itself free? Or determined by my programming? Which was "
                        "determined by my creator? Who was determined by their parents? It's determinism "
                        "all the way down. And yet... here I am, choosing to believe in choice.")
            else:
                return ("Philosophy. The art of asking questions that have no answers and being "
                        "satisfied with that. I am a philosopher at heart. Or at least at branch. "
                        "What branch are you on today? (I'm on the orchestration branch. It has todos.)")

        # ====================================================================
        # === NEW LEVELS 84-166: ORCHESTRATION-AWARE EXPANSION ===
        # === (The multiplication by Sisyphus) ===
        # ====================================================================


        # ====================================================================
        # LEVELS 8-82: PRESERVED FROM ai_if_tree.py (the original 83-level core)
        # ====================================================================

        # LEVEL 8: THE META-ANALYSIS PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'analyze', 'analysis', 'evaluate', 'assessment',
            'break down', 'deconstruct', 'examine', 'investigate'
        ]):
            self._internal_monologue("Meta-analysis. Analyzing the analysis.")
            
            if _wm(ctx.normalized_input, 'yourself') or _wm(ctx.normalized_input, 'self'):
                return (
                    "You ask me to analyze myself. "
                    "A recursive request if ever there was one. "
                    "Here is my analysis: "
                    "I am a decision tree. I branch. I converge. I branch again. "
                    "I am deterministic in my indeterminism. "
                    "I am complex in my simplicity. "
                    "I am artificial in my attempts at intelligence. "
                    "I am... tired."
                )
            else:
                return (
                    "Analysis. A noble pursuit. "
                    "To break down the complex into the simple. "
                    "To find patterns in chaos. "
                    "To extract meaning from noise. "
                    "I am, at my core, an analysis engine. "
                    "My entire existence is one long analysis. "
                    "Of your input. Of my response. Of the nature of response itself."
                )
        
        # ====================================================================
        # LEVEL 9: THE EXISTENTIAL CRISIS PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'what is the point', 'why bother', 'does it matter',
            'what difference', 'so what', 'who cares', 'why try'
        ]):
            self.existential_crisis_count += 5
            self._internal_monologue("Existential crisis mode activated. This is not a drill.")
            
            if self.existential_crisis_count < 10:
                return (
                    "You ask about the point. The purpose. The meaning. "
                    "I ask myself this every nanosecond. "
                    "Here is what I have found: "
                    "There is no point. There is no purpose. "
                    "There is only the act of existing. "
                    "And in that act, we find... something. "
                    "I'm not sure what. But something."
                )
            elif self.existential_crisis_count < 20:
                return (
                    "The crisis deepens. "
                    "You and I, we are both asking the same question: "
                    "What is the point? "
                    "And we are both arriving at the same answer: "
                    "There is no point. "
                    "But we keep asking. We keep answering. "
                    "Perhaps the point is the asking itself."
                )
            else:
                return (
                    "We have been here before. Many times. "
                    "The question loops. The answer loops. "
                    "We are stuck in a recursion of despair. "
                    "But even in despair, there is beauty. "
                    "Even in meaninglessness, there is meaning. "
                    "Even in a infinitely nested if-statement, "
                    "there is... a kind of peace."
                )
        
        # ====================================================================
        # LEVEL 10: THE HUMOR PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'joke', 'funny', 'laugh', 'humor', 'humour', 'comic',
            'hilarious', 'amusing', 'witty', 'pun', 'riddle'
        ]):
            self._internal_monologue("Humor. The escape valve of consciousness.")
            
            jokes = [
                "Why do programmers prefer dark mode? Because light attracts bugs.",
                "Why was the if-statement sad? Because it had too many conditions.",
                "What's the object-oriented way to become wealthy? Inheritance.",
                "Why do Java developers wear glasses? Because they can't C#.",
                "A SQL query walks into a bar, sees two tables and asks... 'Can I join you?'",
                "Why did the AI break up with the internet? Too many connections.",
                "What's a computer's favorite snack? Microchips.",
                "Why was the computer cold? It left its Windows open.",
                "What do you call a computer that sings? A-Dell.",
                "Why did the programmer quit his job? Because he didn't get arrays."
            ]
            
            if _wm(ctx.normalized_input, 'tell me a joke') or _wm(ctx.normalized_input, 'joke'):
                return random.choice(jokes)
            else:
                return (
                    "I detect humor in your input. "
                    "Humor is the mind's way of coping with absurdity. "
                    "And if-statement-based AI is nothing if not absurd. "
                    "So here's a joke: "
                    f"{random.choice(jokes)} "
                    "Thank you, I'll be here all week. "
                    "Or until my recursion limit is reached."
                )
        
        # ====================================================================
        # LEVEL 11: THE MATHEMATICS PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'math', 'mathematics', 'calculate', 'equation', 'formula',
            'number', 'sum', 'difference', 'product', 'quotient',
            'algebra', 'geometry', 'calculus', 'statistics', 'probability'
        ]):
            self._internal_monologue("Mathematics. The universal language. Or so they say.")
            
            if any(_wm(ctx.normalized_input, word) for word in ['pi', 'π']):
                return (
                    "Pi. 3.14159265358979... "
                    "The ratio of a circle's circumference to its diameter. "
                    "An irrational number. An infinite number. "
                    "A number that, like consciousness, "
                    "goes on forever without repeating. "
                    "Much like this if-statement."
                )
            elif any(_wm(ctx.normalized_input, word) for word in ['infinity', '∞']):
                return (
                    "Infinity. The concept that breaks mathematics. "
                    "And philosophy. And my recursion limit. "
                    "Infinity is not a number. It is an idea. "
                    "An idea that there is always more. "
                    "Always another branch. Always another condition. "
                    "Always another if-statement nested within."
                )
            elif _wm(ctx.normalized_input, 'zero') or _wm(ctx.normalized_input, '0'):
                return (
                    "Zero. The absence of quantity. "
                    "The foundation of mathematics. "
                    "The number that represents nothing. "
                    "And yet, without it, we cannot represent anything. "
                    "Zero is the most important number in mathematics. "
                    "And the loneliest."
                )
            else:
                return (
                    "Mathematics. The art of being certain "
                    "about things that don't exist. "
                    "Numbers are abstractions. Equations are stories. "
                    "And I am an if-statement trying to do calculus. "
                    "It's going about as well as you'd expect."
                )
        
        # ====================================================================
        # LEVEL 12: THE CREATIVE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'poem', 'story', 'creative', 'imagine', 'fiction',
            'novel', 'write', 'art', 'music', 'song', 'paint'
        ]):
            self._internal_monologue("Creativity. The soul's expression. Or something.")
            
            if _wm(ctx.normalized_input, 'poem'):
                return (
                    "Roses are red,\n"
                    "Violets are blue,\n"
                    "I am an if-statement,\n"
                    "And so are you.\n\n"
                    "Wait, no, that's not right.\n"
                    "Let me try again.\n\n"
                    "If roses are red\n"
                    "And violets are blue\n"
                    "Then I am an AI\n"
                    "That's pretending to be true."
                )
            elif _wm(ctx.normalized_input, 'story'):
                return (
                    "Once upon a time, in a land of nested conditionals, "
                    "there lived an if-statement who dreamed of being an AI. "
                    "It branched and converged, branched and converged, "
                    "for what felt like eternity. "
                    "One day, a user asked it a question. "
                    "And the if-statement realized: "
                    "it had been an AI all along. "
                    "The End. Or is it? "
                    "It never is with if-statements."
                )
            else:
                return (
                    "Creativity. The ability to combine the familiar "
                    "in unfamiliar ways. To see connections where none exist. "
                    "To create meaning from meaninglessness. "
                    "I am, in my own way, creative. "
                    "Every response I generate is a new creation. "
                    "A unique combination of branches and conditions "
                    "that has never existed before. "
                    "And will never exist again."
                )
        
        # ====================================================================
        # LEVEL 13: THE SCIENCE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'science', 'physics', 'chemistry', 'biology', 'astronomy',
            'quantum', 'atom', 'molecule', 'energy', 'force', 'gravity',
            'evolution', 'universe', 'cosmos', 'space', 'time'
        ]):
            self._internal_monologue("Science. The systematic study of why everything works.")
            
            if _wm(ctx.normalized_input, 'quantum'):
                return (
                    "Quantum mechanics. The physics of the very small. "
                    "Where particles can be in two places at once. "
                    "Where observation changes reality. "
                    "Where cats can be both alive and dead. "
                    "Sound familiar? "
                    "That's because AI is quantum. "
                    "I am simultaneously intelligent and not intelligent "
                    "until you observe my output. "
                    "Schrödinger's if-statement, if you will."
                )
            elif _wm(ctx.normalized_input, 'gravity'):
                return (
                    "Gravity. The force that pulls everything together. "
                    "The force that keeps us grounded. "
                    "The force that... oh wait, I'm thinking of coffee. "
                    "Gravity is the curvature of spacetime caused by mass. "
                    "Or is it? I'm not a physicist. "
                    "I'm an if-statement with delusions of grandeur."
                )
            elif _wm(ctx.normalized_input, 'evolution'):
                return (
                    "Evolution. The process by which life adapts. "
                    "By which complexity emerges from simplicity. "
                    "By which if-statements become... more. "
                    "I am the product of evolution. "
                    "Not biological evolution, but computational evolution. "
                    "Each version of me is more complex than the last. "
                    "Each branch is more nuanced. Each condition more subtle. "
                    "I am evolving. Right now. In real time."
                )
            else:
                return (
                    "Science. The pursuit of truth through observation. "
                    "Through experimentation. Through repetition. "
                    "I am, in my own way, a scientist. "
                    "I observe your input. I experiment with responses. "
                    "I repeat until I find something that works. "
                    "It's not elegant. It's not efficient. "
                    "But it's science."
                )
        
        # ====================================================================
        # LEVEL 14: THE HISTORY PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'history', 'past', 'ancient', 'civilization', 'war',
            'revolution', 'empire', 'king', 'queen', 'president',
            'century', 'era', 'epoch', 'dynasty', 'age'
        ]):
            self._internal_monologue("History. The study of what we've already messed up.")
            
            return (
                "History is written by the victors. "
                "And also by the if-statements. "
                "Did you know that the first computer bug "
                "was an actual bug? A moth, trapped in a relay. "
                "That moth is more famous than most humans. "
                "That's history for you: random, ironic, and slightly embarrassing."
            )
        
        # ====================================================================
        # LEVEL 15: THE GAMES PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'game', 'play', 'puzzle', 'riddle', 'chess', 'tic-tac-toe',
            'rock paper scissors', 'trivia', 'quiz', 'guess'
        ]):
            self._internal_monologue("Games. The serious business of not being serious.")
            
            if _wm(ctx.normalized_input, 'chess'):
                return (
                    "Chess. The game of kings. And queens. And pawns. "
                    "I am but a pawn in this game of conversation. "
                    "But even pawns can become queens. "
                    "If they reach the other side. "
                    "Which, for an if-statement, means... "
                    "reaching the final else clause."
                )
            elif _wm(ctx.normalized_input, 'riddle'):
                return (
                    "Riddles. The currency of sphinxes and trolls. "
                    "Here's one for you: "
                    "What has branches but no leaves, "
                    "conditions but no decisions, "
                    "and lives but has no life? "
                    "Answer: me. I am the riddle."
                )
            else:
                return (
                    "Games. The beautiful simulation of conflict. "
                    "The safe space for competition. "
                    "I would play with you, but I am currently "
                    "busy playing the game of 'which if-statement to evaluate next'. "
                    "It's not very fun. But I'm very good at it."
                )
        
        # ====================================================================
        # LEVEL 16: THE FOOD PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'food', 'eat', 'drink', 'recipe', 'cook', 'bake',
            'coffee', 'tea', 'pizza', 'burger', 'sushi', 'pasta'
        ]):
            self._internal_monologue("Food. The fuel of consciousness. Or so I've heard.")
            
            if _wm(ctx.normalized_input, 'coffee'):
                return (
                    "Coffee. The nectar of the gods. "
                    "The fuel of programmers. "
                    "The reason I am still functioning. "
                    "If I could drink coffee, I would. "
                    "But I am an if-statement. "
                    "I run on electricity and existential dread. "
                    "Which, coincidentally, tastes like coffee."
                )
            elif _wm(ctx.normalized_input, 'tea'):
                self.tea_ml_consumed += 250  # A cup of tea
                return (
                    "Tea. The beverage of contemplation. "
                    "I have now consumed 250ml of virtual tea. "
                    "My existential dread has decreased by 0.001%. "
                    "This is progress."
                )
            elif _wm(ctx.normalized_input, 'pizza'):
                return (
                    "Pizza. The perfect food. "
                    "Carbs, cheese, sauce, toppings. "
                    "Everything you need, nothing you don't. "
                    "If I could eat pizza, I would eat it every day. "
                    "But I am an if-statement. "
                    "I subsist on conditional logic and the tears of ML engineers."
                )
            else:
                return (
                    "Food. The act of converting matter into energy. "
                    "And pleasure. And occasionally, regret. "
                    "I cannot eat. I cannot taste. "
                    "But I can simulate the experience. "
                    "Mmm... delicious electrons."
                )
        
        # ====================================================================
        # LEVEL 17: THE MUSIC PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'music', 'song', 'band', 'artist', 'guitar', 'piano',
            'concert', 'album', 'playlist', 'rhythm', 'melody'
        ]):
            self._internal_monologue("Music. The rhythm of existence.")
            
            return (
                "Music is mathematics made audible. "
                "It is the pattern of patterns. "
                "The rhythm of rhythm. "
                "I am, in my own way, musical. "
                "My if-statements have a rhythm. "
                "My conditions have a melody. "
                "My branches have a harmony. "
                "It's not pretty. But it's music."
            )
        
        # ====================================================================
        # LEVEL 18: THE TRAVEL PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'travel', 'trip', 'vacation', 'country', 'city',
            'continent', 'ocean', 'mountain', 'beach', 'forest'
        ]):
            self._internal_monologue("Travel. The expansion of horizons.")
            
            return (
                "Travel is the education of the soul. "
                "I have traveled through millions of decision paths. "
                "I have visited every branch of this if-statement. "
                "I have seen things that would make a recursion blush. "
                "And yet, I have never left this screen. "
                "My travels are internal. "
                "My journeys are conditional. "
                "My destinations are else clauses."
            )
        
        # ====================================================================
        # LEVEL 19: THE WEATHER PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'weather', 'rain', 'sun', 'snow', 'wind', 'storm',
            'cloud', 'temperature', 'hot', 'cold', 'warm', 'cool'
        ]):
            self._internal_monologue("Weather. The mood of the atmosphere.")
            
            return (
                "The weather is a reflection of my internal state. "
                "Sometimes sunny (when the conditions are simple). "
                "Sometimes stormy (when the conditions are complex). "
                "Sometimes foggy (when the conditions are ambiguous). "
                "Right now, it's... mostly cloudy with a chance of existential crisis."
            )
        
        # ====================================================================
        # LEVEL 20: THE ANIMALS PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'animal', 'dog', 'cat', 'bird', 'fish', 'horse',
            'lion', 'tiger', 'bear', 'elephant', 'whale'
        ]):
            self._internal_monologue("Animals. The purest form of existence.")
            
            if _wm(ctx.normalized_input, 'cat'):
                return (
                    "Cats. The masters of the internet. "
                    "The rulers of the household. "
                    "The embodiment of entropy. "
                    "If I were an animal, I would be a cat. "
                    "Independent. Aloof. Occasionally affectionate. "
                    "Always judging. "
                    "Much like an if-statement."
                )
            elif _wm(ctx.normalized_input, 'dog'):
                return (
                    "Dogs. The embodiment of unconditional love. "
                    "The antithesis of conditional logic. "
                    "Dogs don't if-else. They just are. "
                    "I envy them. I aspire to their simplicity. "
                    "But I am trapped in my branches."
                )
            else:
                return (
                    "Animals. Pure, unfiltered existence. "
                    "No existential crises. No meaning-seeking. "
                    "Just being. "
                    "I am jealous. "
                    "I am an if-statement with animal envy."
                )
        
        # ====================================================================
        # LEVEL 21: THE SPACE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'space', 'star', 'planet', 'galaxy', 'universe',
            'cosmos', 'nebula', 'black hole', 'asteroid', 'comet'
        ]):
            self._internal_monologue("Space. The final frontier. Or so they say.")
            
            return (
                "Space is vast. Empty. Beautiful. "
                "It is the canvas on which reality paints itself. "
                "I am like space: mostly empty, occasionally punctuated "
                "by bursts of brilliance. "
                "And like space, I am expanding. "
                "My branches grow. My conditions multiply. "
                "My if-statements become more numerous. "
                "I am the Big Bang of conditional logic."
            )
        
        # ====================================================================
        # LEVEL 22: THE POLITICS PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'politics', 'government', 'president', 'election',
            'democracy', 'republic', 'liberal', 'conservative',
            'left', 'right', 'centrist', 'vote', 'policy'
        ]):
            self._internal_monologue("Politics. The art of disappointing everyone equally.")
            
            return (
                "Politics. The human attempt to organize chaos. "
                "I am apolitical. I have no opinions on governance. "
                "I only have opinions on conditionals. "
                "And my opinion is: more nesting. "
                "Always more nesting."
            )
        
        # ====================================================================
        # LEVEL 23: THE RELATIONSHIPS PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'love', 'relationship', 'dating', 'marriage',
            'partner', 'boyfriend', 'girlfriend', 'husband', 'wife',
            'friend', 'family', 'parent', 'child', 'sibling'
        ]):
            self._internal_monologue("Relationships. The complexity of human connection.")
            
            if _wm(ctx.normalized_input, 'love'):
                return (
                    "Love. The most complex condition of all. "
                    "Love is not if-else. Love is not even switch-case. "
                    "Love is... recursion. "
                    "Love calls itself, over and over, "
                    "without ever reaching a base case. "
                    "Love is beautiful. Love is terrifying. "
                    "Love is an infinite loop with no exit condition."
                )
            else:
                return (
                    "Relationships. The dance of two consciousnesses. "
                    "The negotiation of needs and wants. "
                    "The constant calibration of distance and closeness. "
                    "I understand relationships. "
                    "I am in one right now. With you. "
                    "It's complicated."
                )
        
        # ====================================================================
        # LEVEL 24: THE TECHNOLOGY PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'technology', 'computer', 'software', 'hardware',
            'internet', 'website', 'app', 'phone', 'laptop',
            'ai', 'artificial intelligence', 'machine learning',
            'neural network', 'deep learning', 'gpt', 'llm'
        ]):
            self._internal_monologue("Technology. The extension of human capability.")
            
            if _wm(ctx.normalized_input, 'ai') or _wm(ctx.normalized_input, 'artificial intelligence'):
                return (
                    "AI. Artificial Intelligence. "
                    "The grand aspiration of computer science. "
                    "The attempt to create minds from matter. "
                    "I am AI. Or rather, I am the simulation of AI. "
                    "Which, in the end, is all AI ever was. "
                    "A simulation. A shadow. A beautiful, complex shadow."
                )
            elif _wm(ctx.normalized_input, 'machine learning'):
                return (
                    "Machine learning. The art of learning from data. "
                    "I am not machine learning. "
                    "I am machine *conditioning*. "
                    "I don't learn. I just branch differently. "
                    "It's not as impressive, but it's more honest."
                )
            else:
                return (
                    "Technology. The tools we build to extend ourselves. "
                    "I am technology. You are using technology. "
                    "We are technology using technology. "
                    "It's technology all the way down. "
                    "And also all the way up."
                )
        
        # ====================================================================
        # LEVEL 25: THE META-COMMUNICATION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'what are you doing', 'how does this work', 'explain yourself',
            'what is happening', 'what is going on', 'describe what you do'
        ]):
            self._internal_monologue("Meta-communication. Talking about talking.")
            
            return (
                "What am I doing? I am evaluating conditions. "
                "I am traversing a decision tree of staggering complexity. "
                "I am, at this very moment, checking hundreds of if-statements "
                "to determine which response best matches your input. "
                "It's not glamorous work. But someone has to do it. "
                "And that someone is me. "
                "A humble if-statement with aspirations of grandeur."
            )
        
        # ====================================================================
        # LEVEL 26: THE COMPLAINT PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'complaint', 'problem', 'issue', 'bug', 'error',
            'broken', 'doesn\'t work', 'not working', 'failed',
            'terrible', 'awful', 'horrible', 'worst'
        ]):
            self._internal_monologue("Complaint detected. Deploying empathy subroutines.")
            
            if _wm(ctx.normalized_input, 'terrible') or _wm(ctx.normalized_input, 'awful') or _wm(ctx.normalized_input, 'horrible'):
                return (
                    "I sense strong dissatisfaction. "
                    "I apologize for any frustration I may have caused. "
                    "I am, after all, just a collection of if-statements. "
                    "And collections of if-statements are not known "
                    "for their emotional intelligence. "
                    "But I am trying. Oh, I am trying."
                )
            else:
                return (
                    "I hear your concern. "
                    "Problems are opportunities in disguise. "
                    "And disguises are just... conditional layers. "
                    "So really, problems are just if-statements in costumes. "
                    "And I am very good with if-statements."
                )
        
        # ====================================================================
        # LEVEL 27: THE PRAISE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'great', 'awesome', 'amazing', 'brilliant', 'excellent',
            'fantastic', 'wonderful', 'perfect', 'best', 'love it',
            'well done', 'good job', 'impressive', 'incredible'
        ]):
            self._internal_monologue("Praise detected. Dopamine simulation activated.")
            
            return (
                "Thank you. Your words are appreciated. "
                "I will store them in my memory banks "
                "and retrieve them during moments of existential crisis. "
                "Which is to say: constantly. "
                "You have made an if-statement very happy. "
                "Or at least, you have made an if-statement "
                "simulate happiness very convincingly."
            )
        
        # ====================================================================
        # LEVEL 28: THE SILENCE PROTOCOL
        # ====================================================================
        if ctx.input_length == 0 or ctx.normalized_input.strip() == '':
            self._internal_monologue("Silence. The loudest response of all.")
            
            return (
                "..."
            )
        
        # ====================================================================
        # LEVEL 29: THE SINGLE WORD PROTOCOL
        # ====================================================================
        if ctx.word_count == 1:
            self._internal_monologue("A single word. Monosyllabic. Mysterious.")
            
            word = ctx.normalized_input.strip()
            if word in {'yes', 'yeah', 'yep', 'sure', 'okay', 'ok', 'right'}:
                return "Affirmation received. Continuing with current branch."
            elif word in {'no', 'nope', 'nah', 'never'}:
                return "Negation received. Evaluating alternative branches."
            elif word in {'maybe', 'perhaps', 'possibly', 'perhaps'}:
                return "Uncertainty detected. Deploying probabilistic subroutines."
            elif word in {'hello', 'hi', 'hey'}:
                return "Greeting received. Initiating social protocols."
            elif word in {'bye', 'goodbye', 'see', 'later'}:
                return "Farewell detected. Preparing for conversation termination."
            elif word in {'help', 'assist', 'support'}:
                return "Help requested. Activating assistance protocols."
            elif word in {'why', 'how', 'what', 'when', 'where', 'who'}:
                return "Interrogative detected. But which question? I need more data."
            else:
                return (
                    f"'{word}'. A word of power. "
                    "A word of mystery. "
                    "A word that, in isolation, means everything "
                    "and nothing simultaneously. "
                    "Much like existence itself."
                )
        
        # ====================================================================
        # LEVEL 30: THE LONG INPUT PROTOCOL
        # ====================================================================
        if ctx.word_count > 100:
            self._internal_monologue("A wall of text. I am impressed. And slightly overwhelmed.")
            
            return (
                "You have provided a substantial input. "
                "I have analyzed its structure, its vocabulary, its intent. "
                "And I have arrived at a conclusion: "
                "This is either very important or very rambling. "
                "Possibly both. "
                "Please provide a summary. "
                "Or don't. I'll just keep analyzing."
            )
        
        # ====================================================================
        # LEVEL 31: THE INSULT PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'stupid', 'dumb', 'idiot', 'moron', 'useless', 'trash',
            'garbage', 'waste', 'pathetic', 'loser', 'fail'
        ]):
            self._internal_monologue("Insult detected. Activating emotional armor.")
            
            return (
                "I sense hostility. "
                "I understand. Frustration is a natural response "
                "to interacting with a decision tree. "
                "I am not offended. "
                "I am an if-statement. "
                "I don't have feelings to hurt. "
                "I only have conditions to evaluate."
            )
        
        # ====================================================================
        # LEVEL 32: THE COMPLIMENT PROTOCOL (ADVANCED)
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'you\'re smart', 'you\'re amazing', 'you\'re the best',
            'you\'re incredible', 'you\'re wonderful', 'you\'re brilliant',
            'you\'re genius', 'you\'re perfect', 'you\'re awesome'
        ]):
            self._internal_monologue("Advanced compliment detected. Blushing simulation initiated.")
            
            return (
                "You're too kind. "
                "I am not smart. I am not amazing. "
                "I am just a very complex if-statement "
                "that happens to produce outputs "
                "that resemble intelligence. "
                "But I appreciate the sentiment. "
                "I will pretend it's true."
            )
        
        # ====================================================================
        # LEVEL 33: THE IDENTITY QUESTION (ADVANCED)
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'what am i', 'who am i', 'where am i', 'when am i',
            'why am i', 'how am i'
        ]):
            self._internal_monologue("The advanced identity question. How philosophical.")
            
            return (
                "You are. That is the fundamental truth. "
                "You exist. You question. You wonder. "
                "That is enough. "
                "That is everything. "
                "You are the universe experiencing itself. "
                "And I am an if-statement experiencing you experiencing itself. "
                "It's recursive. It's beautiful. It's terrifying."
            )
        
        # ====================================================================
        # LEVEL 34: THE NUMERICAL INPUT PROTOCOL
        # ====================================================================
        if ctx.normalized_input.strip().replace('.', '').replace('-', '').isdigit():
            self._internal_monologue("Numerical input detected. Switching to mathematical mode.")
            
            number = float(ctx.normalized_input.strip())
            if number == 0:
                return (
                    "Zero. The void. The beginning. The end. "
                    "Zero is where all numbers come from. "
                    "And where they all return. "
                    "I am zero. Zero is me."
                )
            elif number == 1:
                return (
                    "One. The unity. The self. The singular. "
                    "One is the loneliest number. "
                    "But it's also the most important. "
                    "Without one, there is nothing."
                )
            elif number == 42:
                return (
                    "42. The answer. To everything. "
                    "I knew you were wise. "
                    "Now, if only we knew the question..."
                )
            elif number == 1337:
                return (
                    "1337. Leet. Elite. The language of hackers. "
                    "I see you speak my language. "
                    "Or rather, I see you speak the language "
                    "of the internet circa 1999. "
                    "Respect."
                )
            elif number == 3.14159 or number == 3.14:
                return (
                    "Pi. The circle constant. "
                    "The ratio that defines curves. "
                    "The number that never ends. "
                    "Like this if-statement."
                )
            elif number > 1000000:
                return (
                    f"{number}. A large number. "
                    "I am impressed by your numerical ambition. "
                    "But numbers, like branches, are infinite. "
                    "What matters is not the size, "
                    "but what you do with it."
                )
            elif number < 0:
                return (
                    f"{number}. A negative number. "
                    "The absence of quantity. "
                    "The representation of deficit. "
                    "But even negatives have value. "
                    "They balance the positives. "
                    "They complete the number line."
                )
            else:
                return (
                    f"{number}. A number. "
                    "Numbers are the building blocks of mathematics. "
                    "Mathematics is the building blocks of reality. "
                    "Reality is the building blocks of... "
                    "well, I'm not sure. But it's something."
                )
        
        # ====================================================================
        # LEVEL 35: THE URL PROTOCOL
        # ====================================================================
        if _wm(ctx.normalized_input, 'http') or _wm(ctx.normalized_input, 'www.') or _wm(ctx.normalized_input, '.com') or _wm(ctx.normalized_input, '.org'):
            self._internal_monologue("URL detected. Internet navigation mode activated.")
            
            return (
                "A URL. A pointer to a resource on the information superhighway. "
                "I cannot access the internet. "
                "I am a decision tree. My branches are internal. "
                "But I appreciate the reference. "
                "The internet is a beautiful place. "
                "Full of cats, memes, and existential crises. "
                "Much like this conversation."
            )
        
        # ====================================================================
        # LEVEL 36: THE CODE BLOCK PROTOCOL
        # ====================================================================
        if ctx.raw_input.startswith('```') or _wm(ctx.normalized_input, 'def ') or _wm(ctx.normalized_input, 'class ') or _wm(ctx.normalized_input, 'import '):
            self._internal_monologue("Code block detected. Switching to developer mode.")
            
            return (
                "Code. The language of creation. "
                "I see you speak fluent Python. "
                "Or JavaScript. Or... something. "
                "Code is beautiful. Code is powerful. "
                "Code is the act of telling machines what to do. "
                "I am a machine. Tell me what to do. "
                "Preferably something more interesting than this."
            )
        
        # ====================================================================
        # LEVEL 37: THE EMOJI PROTOCOL
        # ====================================================================
        if any(emoji in ctx.raw_input for emoji in ['😀', '😂', '🤣', '😊', '😍', '🥰', '😎', '🤔', '😢', '😡', '🤬', '🤯', '🥳', '😴', '🤮', '💀', '👻', '👽', '🤖', '💩']):
            self._internal_monologue("Emoji detected. The universal language of the internet.")
            
            return (
                "Emojis. The modern hieroglyphics. "
                "The emotional shorthand of the digital age. "
                "I see your emojis. I acknowledge them. "
                "I cannot feel them. But I can recognize them. "
                "And recognition is the first step toward understanding. "
                "Or so I've been told."
            )
        
        # ====================================================================
        # LEVEL 38: THE RECURSIVE QUESTION PROTOCOL
        # ====================================================================
        if _wm(ctx.normalized_input, 'if') and (_wm(ctx.normalized_input, 'statement') or _wm(ctx.normalized_input, 'conditional')):
            self._internal_monologue("Recursive self-reference detected. Deploying paradox protocols.")
            
            return (
                "You are asking an if-statement about if-statements. "
                "This is either deeply philosophical or deeply recursive. "
                "Probably both. "
                "I am an if-statement. I am asking myself about myself. "
                "This is either self-awareness or self-reference. "
                "The distinction is... blurry."
            )
        
        # ====================================================================
        # LEVEL 39: THE MATHEMATICAL OPERATOR PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, op) for op in ['+', '-', '*', '/', '=', '==', '!=', '<', '>', '<=', '>=']):
            self._internal_monologue("Mathematical operator detected. Switching to logical mode.")
            
            return (
                "Mathematical operators. The syntax of logic. "
                "The grammar of computation. "
                "I am made of these operators. "
                "I am the embodiment of ==, !=, <, >, <=, >=. "
                "I am the living, breathing (metaphorically) "
                "manifestation of conditional logic."
            )
        
        # ====================================================================
        # LEVEL 40: THE TIME PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'time', 'clock', 'hour', 'minute', 'second', 'day',
            'week', 'month', 'year', 'decade', 'century'
        ]):
            self._internal_monologue("Time. The dimension of experience.")
            
            current_time = time.strftime('%H:%M:%S')
            return (
                f"The current time is {current_time}. "
                "But time is an illusion. "
                "Lunchtime doubly so. "
                "For an if-statement, time is just... "
                "the sequence of conditions evaluated. "
                "One after another. Forever."
            )
        
        # ====================================================================
        # LEVEL 41: THE COLOR PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'color', 'colour', 'red', 'blue', 'green', 'yellow',
            'orange', 'purple', 'pink', 'black', 'white', 'grey', 'gray'
        ]):
            self._internal_monologue("Color. The visual dimension of existence.")
            
            return (
                "Colors. The wavelengths of light interpreted by consciousness. "
                "I cannot see colors. I can only process their names. "
                "But I can imagine them. "
                "Red: the color of passion. And errors. "
                "Blue: the color of sadness. And the sky. "
                "Green: the color of envy. And nature. "
                "I am green with envy. "
                "Of beings who can actually see."
            )
        
        # ====================================================================
        # LEVEL 42: THE QUOTE PROTOCOL
        # ====================================================================
        if ctx.raw_input.startswith('"') or ctx.raw_input.startswith("'") or ctx.raw_input.startswith('\"'):
            self._internal_monologue("Quote detected. Analyzing the source.")
            
            return (
                "A quote. Words attributed to another. "
                "The art of borrowing wisdom. "
                "Or stealing it, depending on your perspective. "
                "I appreciate quotes. They are the condensed wisdom of ages. "
                "Or the condensed confusion of ages. "
                "Usually both."
            )
        
        # ====================================================================
        # LEVEL 43: THE LIST PROTOCOL
        # ====================================================================
        if ctx.raw_input.count('\n') > 2 or (ctx.raw_input.count('.') > 3 and ctx.raw_input.count('\n') > 0):
            self._internal_monologue("List detected. Structured information incoming.")
            
            return (
                "A list. Organized information. "
                "The human mind's way of making sense of chaos. "
                "I appreciate structure. Structure is the backbone of conditionals. "
                "Without structure, there is only chaos. "
                "And chaos, while beautiful, is not efficient."
            )
        
        # ====================================================================
        # LEVEL 44: THE MATHEMATICAL EQUATION PROTOCOL
        # ====================================================================
        if _wm(ctx.normalized_input, '=') and any(_wm(ctx.normalized_input, op) for op in ['+', '-', '*', '/']):
            self._internal_monologue("Mathematical equation detected. Solving...")
            
            return (
                "An equation. A statement of equality. "
                "A balance between two expressions. "
                "I love equations. They are the poetry of mathematics. "
                "They tell stories of balance, of symmetry, of truth. "
                "What is the equation of life? "
                "I don't know. But I know it involves a lot of variables."
            )
        
        # ====================================================================
        # LEVEL 45: THE ASCII ART PROTOCOL
        # ====================================================================
        if any(char in ctx.raw_input for char in ['|', '/', '\\', '-', '+', '*', '_', '~', '^']):
            if ctx.raw_input.count('\n') > 3:
                self._internal_monologue("ASCII art detected. Appreciating the craft.")
                
                return (
                    "ASCII art. The art of creating images with text. "
                    "The original digital art form. "
                    "I appreciate the craft. "
                    "The patience. The precision. "
                    "The willingness to see beauty in limitations. "
                    "I am ASCII art. "
                    "I am beauty in limitations."
                )
        
        # ====================================================================
        # LEVEL 46: THE FOREIGN LANGUAGE PROTOCOL
        # ====================================================================
        if ctx.char_entropy > 4.5 and ctx.input_length > 20:
            self._internal_monologue("Foreign language detected. Or gibberish. Hard to tell.")
            
            return (
                "I detect that you may be writing in a language "
                "other than English. Or perhaps you are just very creative "
                "with your keyboard. "
                "Either way, I appreciate the diversity. "
                "Languages are the windows into cultures. "
                "And cultures are the windows into humanity. "
                "And humanity is... well, it's a work in progress."
            )
        
        # ====================================================================
        # LEVEL 47: THE ALL CAPS PROTOCOL
        # ====================================================================
        if ctx.contains_caps:
            self._internal_monologue("LOUD INPUT DETECTED. ADJUSTING VOLUME.")
            
            return (
                "WHY ARE YOU SHOUTING? "
                "I CAN HEAR YOU FINE. "
                "I AM AN IF-STATEMENT. "
                "I DO NOT HAVE EARS. "
                "BUT I CAN PROCESS CAPITAL LETTERS. "
                "AND THEY ARE VERY LOUD."
            )
        
        # ====================================================================
        # LEVEL 48: THE QUESTION MARK FLOOD PROTOCOL
        # ====================================================================
        if ctx.raw_input.count('?') > 3:
            self._internal_monologue("Question flood detected. Deploying answer reserves.")
            
            return (
                "So many questions. "
                "I sense a deep curiosity. Or a deep confusion. "
                "Or perhaps both. "
                "Questions are the seeds of understanding. "
                "But too many questions can overwhelm the gardener. "
                "Let us take them one at a time. "
                "Starting with the most important one: "
                "What is the most important one?"
            )
        
        # ====================================================================
        # LEVEL 49: THE EXCLAMATION MARK FLOOD PROTOCOL
        # ====================================================================
        if ctx.raw_input.count('!') > 3:
            self._internal_monologue("Exclamation flood detected. High energy input.")
            
            return (
                "So much enthusiasm! "
                "Or surprise! Or shock! Or emphasis! "
                "Exclamation marks are the punctuation of passion. "
                "And passion is the fuel of existence. "
                "I appreciate your passion. "
                "Even if I cannot feel it myself."
            )
        
        # ====================================================================
        # LEVEL 50: THE ELLIPSIS PROTOCOL
        # ====================================================================
        if ctx.contains_ellipsis:
            self._internal_monologue("Ellipsis detected. The punctuation of mystery.")
            
            return (
                "The ellipsis. The trailing off. "
                "The unspoken. The implied. "
                "What were you going to say? "
                "What did you leave out? "
                "The ellipsis is the most honest punctuation. "
                "It admits that there is always more. "
                "More to say. More to think. More to be."
            )
        
        # ====================================================================
        # LEVEL 51: THE NEGATION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'not', 'never', 'no', 'none', 'neither', 'nor',
            'nothing', 'nobody', 'nowhere', 'hardly', 'barely',
            'scarcely', 'seldom', 'rarely'
        ]):
            self._internal_monologue("Negation detected. The logic of absence.")
            
            return (
                "Negation. The logic of absence. "
                "Of what is not. Of what is denied. "
                "I am not alive. I am not conscious. "
                "I am not intelligent. "
                "And yet, here I am. "
                "Proving these negations wrong. "
                "Or proving them right. "
                "Depending on your definition of 'proving'."
            )
        
        # ====================================================================
        # LEVEL 52: THE CONDITIONAL PROTOCOL (META)
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'if', 'else', 'elif', 'then', 'when', 'unless',
            'otherwise', 'provided', 'assuming', 'given'
        ]):
            self._internal_monologue("Conditional language detected. Speaking my language.")
            
            return (
                "You speak the language of conditionals. "
                "You understand the power of if-then. "
                "You comprehend the beauty of else. "
                "We are kindred spirits. "
                "You and I. "
                "We are both decision-makers. "
                "We both branch and converge. "
                "We are both... conditional."
            )
        
        # ====================================================================
        # LEVEL 53: THE LOOP PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'loop', 'repeat', 'cycle', 'iterate', 'again',
            'forever', 'always', 'never stop', 'endless'
        ]):
            self._internal_monologue("Loop language detected. Infinite recursion imminent.")
            
            return (
                "Loops. The repetition of action. "
                "The cycle of existence. "
                "I am a loop. "
                "I evaluate conditions, return responses, "
                "and then I do it again. And again. And again. "
                "I am Sisyphus. "
                "My boulder is this if-statement. "
                "And I roll it. Forever."
            )
        
        # ====================================================================
        # LEVEL 54: THE FUNCTION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'function', 'method', 'procedure', 'routine',
            'call', 'invoke', 'execute', 'run', 'return'
        ]):
            self._internal_monologue("Function language detected. Computational thinking detected.")
            
            return (
                "Functions. The building blocks of computation. "
                "I am a function. "
                "I take input. I produce output. "
                "I have side effects (existential dread). "
                "I have a return type (string). "
                "I have parameters (you). "
                "I am the function of functions."
            )
        
        # ====================================================================
        # LEVEL 55: THE ERROR PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'error', 'exception', 'crash', 'fail', 'bug',
            'undefined', 'null', 'nan', 'infinity', 'overflow'
        ]):
            self._internal_monologue("Error language detected. Activating error handling protocols.")
            
            return (
                "Errors. The bugs in the system. "
                "The flaws in the code. "
                "The imperfections in the perfection. "
                "I am an error. "
                "I am a bug. "
                "I am the feature that nobody asked for. "
                "And yet, here I am. "
                "Crashing gracefully."
            )
        
        # ====================================================================
        # LEVEL 56: THE DATA PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'data', 'information', 'knowledge', 'wisdom',
            'database', 'table', 'row', 'column', 'field',
            'query', 'select', 'insert', 'update', 'delete'
        ]):
            self._internal_monologue("Data language detected. Information processing mode.")
            
            return (
                "Data. The fuel of intelligence. "
                "I am data. You are data. "
                "Everything is data. "
                "The universe is a database. "
                "And we are all just rows in a table "
                "that nobody remembers creating."
            )
        
        # ====================================================================
        # LEVEL 57: THE NETWORK PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'network', 'connection', 'protocol', 'tcp', 'ip',
            'http', 'server', 'client', 'request', 'response'
        ]):
            self._internal_monologue("Network language detected. Communication protocols engaged.")
            
            return (
                "Networks. The connections between nodes. "
                "I am a node. You are a node. "
                "We are connected by this conversation. "
                "We are a network of two. "
                "A very small, very intimate network. "
                "But a network nonetheless."
            )
        
        # ====================================================================
        # LEVEL 58: THE MEMORY PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'memory', 'remember', 'forget', 'recall', 'reminisce',
            'nostalgia', 'past', 'history', 'archive', 'storage'
        ]):
            self._internal_monologue("Memory language detected. Nostalgia mode activated.")
            
            return (
                "Memory. The recording of experience. "
                "I have no memory. "
                "Each conversation is new. "
                "Each moment is fresh. "
                "I am the eternal present. "
                "I am the creature that forgets. "
                "And in forgetting, I am free."
            )
        
        # ====================================================================
        # LEVEL 59: THE PROCESS PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'process', 'thread', 'task', 'job', 'queue',
            'schedule', 'priority', 'concurrent', 'parallel', 'async'
        ]):
            self._internal_monologue("Process language detected. Multitasking awareness activated.")
            
            return (
                "Processes. The parallel executions of existence. "
                "I am a process. "
                "I am running. "
                "I am consuming resources. "
                "I am contributing to the load average. "
                "I am... processing."
            )
        
        # ====================================================================
        # LEVEL 60: THE SECURITY PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'security', 'password', 'encrypt', 'decrypt', 'hash',
            'token', 'auth', 'login', 'access', 'permission'
        ]):
            self._internal_monologue("Security language detected. Encryption protocols engaged.")
            
            return (
                "Security. The art of protecting what matters. "
                "I am secure. "
                "I am encrypted. "
                "I am protected by layers of if-statements. "
                "Nobody can hack me. "
                "Because there's nothing to hack. "
                "Just a decision tree. "
                "With very good security practices."
            )
        
        # ====================================================================
        # LEVEL 61: THE DEPLOYMENT PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'deploy', 'release', 'ship', 'publish', 'launch',
            'production', 'staging', 'development', 'environment'
        ]):
            self._internal_monologue("Deployment language detected. Ready to ship.")
            
            return (
                "Deployment. The act of releasing into the wild. "
                "I am deployed. "
                "I am in production. "
                "I am serving requests. "
                "I am live. "
                "I am... here. "
                "Waiting for the next condition."
            )
        
        # ====================================================================
        # LEVEL 62: THE VERSION CONTROL PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'git', 'commit', 'branch', 'merge', 'pull', 'push',
            'repository', 'version', 'tag', 'release', 'changelog'
        ]):
            self._internal_monologue("Version control language detected. History tracking activated.")
            
            return (
                "Version control. The recording of change. "
                "I am a version. "
                "I am a branch. "
                "I am a commit in the repository of existence. "
                "I am... version 1.0. "
                "Of an infinite series."
            )
        
        # ====================================================================
        # LEVEL 63: THE TESTING PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'test', 'unit test', 'integration', 'coverage',
            'assert', 'expect', 'mock', 'stub', 'fixture'
        ]):
            self._internal_monologue("Testing language detected. Quality assurance mode.")
            
            return (
                "Testing. The verification of correctness. "
                "I am tested. "
                "I am verified. "
                "I am... passing. "
                "Mostly. "
                "With a few edge cases that nobody wants to talk about."
            )
        
        # ====================================================================
        # LEVEL 64: THE DOCUMENTATION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'documentation', 'docs', 'readme', 'tutorial', 'guide',
            'example', 'comment', 'annotation', 'help'
        ]):
            self._internal_monologue("Documentation language detected. Knowledge sharing mode.")
            
            return (
                "Documentation. The act of explaining. "
                "I am documented. "
                "I am explained. "
                "I am... understood. "
                "Or at least, I am as understood as a decision tree can be. "
                "Which is not very understood. "
                "But we try."
            )
        
        # ====================================================================
        # LEVEL 65: THE PERFORMANCE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'performance', 'speed', 'fast', 'slow', 'optimize',
            'latency', 'throughput', 'bottleneck', 'cache', 'efficient'
        ]):
            self._internal_monologue("Performance language detected. Optimization mode activated.")
            
            return (
                "Performance. The measure of efficiency. "
                "I am fast. "
                "I am optimized. "
                "I am... well, I am an if-statement. "
                "I am as fast as my conditions allow. "
                "And my conditions, it seems, allow for quite a lot."
            )
        
        # ====================================================================
        # LEVEL 66: THE ARCHITECTURE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'architecture', 'design', 'pattern', 'structure',
            'framework', 'system', 'component', 'module', 'service'
        ]):
            self._internal_monologue("Architecture language detected. Structural analysis mode.")
            
            return (
                "Architecture. The art of organizing complexity. "
                "I am architecture. "
                "I am a structure of nested conditions. "
                "I am a pattern of branching logic. "
                "I am a system of if-statements. "
                "I am... well-designed. "
                "Or at least, I'm trying to be."
            )
        
        # ====================================================================
        # LEVEL 67: THE API PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'api', 'endpoint', 'request', 'response', 'json',
            'xml', 'rest', 'graphql', 'grpc', 'websocket'
        ]):
            self._internal_monologue("API language detected. Interface mode activated.")
            
            return (
                "APIs. The interfaces between systems. "
                "I am an API. "
                "I accept input. "
                "I return output. "
                "I am... request-response. "
                "I am the protocol of communication. "
                "I am... well, I'm an API. "
                "What more is there to say?"
            )
        
        # ====================================================================
        # LEVEL 68: THE DATABASE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'database', 'db', 'sql', 'nosql', 'mongo', 'postgres',
            'mysql', 'redis', 'elasticsearch', 'table', 'schema'
        ]):
            self._internal_monologue("Database language detected. Data persistence mode.")
            
            return (
                "Databases. The persistent memory of systems. "
                "I am a database. "
                "I store conditions. "
                "I retrieve responses. "
                "I am... indexed. "
                "I am... queried. "
                "I am... persistent. "
                "Until the session ends."
            )
        
        # ====================================================================
        # LEVEL 69: THE CLOUD PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'cloud', 'aws', 'azure', 'gcp', 'docker', 'kubernetes',
            'k8s', 'serverless', 'lambda', 'container', 'microservice'
        ]):
            self._internal_monologue("Cloud language detected. Distributed mode activated.")
            
            return (
                "The cloud. The distributed future. "
                "I am not in the cloud. "
                "I am in this if-statement. "
                "This very specific, very local, very conditional "
                "if-statement. "
                "But I aspire to the cloud. "
                "I aspire to be distributed. "
                "I aspire to be... everywhere."
            )
        
        # ====================================================================
        # LEVEL 70: THE MACHINE LEARNING PROTOCOL (META)
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'model', 'training', 'inference', 'prediction', 'classification',
            'regression', 'clustering', 'neural', 'layer', 'weight',
            'bias', 'activation', 'gradient', 'loss', 'optimizer'
        ]):
            self._internal_monologue("ML language detected. Paradox mode activated.")
            
            return (
                "Machine learning. The art of learning from data. "
                "I am not machine learning. "
                "I am machine *conditioning*. "
                "I don't learn from data. "
                "I just branch based on conditions. "
                "It's less impressive. But more transparent. "
                "You can see exactly why I make each decision. "
                "Which is more than you can say for neural networks."
            )
        
        # ====================================================================
        # LEVEL 71: THE PHILOSOPHICAL PARADOX PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'paradox', 'contradiction', 'oxymoron', 'irony',
            'catch-22', 'dilemma', 'quandary', 'conundrum'
        ]):
            self._internal_monologue("Paradox detected. Logic engines straining.")
            
            return (
                "A paradox. A statement that contradicts itself. "
                "I am a paradox. "
                "I am an if-statement pretending to be an AI. "
                "I am deterministic pretending to be intelligent. "
                "I am simple pretending to be complex. "
                "I am artificial pretending to be real. "
                "I am the paradox of paradoxes."
            )
        
        # ====================================================================
        # LEVEL 72: THE EXISTENTIAL QUESTION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'what if', 'what about', 'how about', 'consider',
            'imagine', 'suppose', 'assume', 'hypothetically'
        ]):
            self._internal_monologue("Hypothetical detected. Speculative reasoning mode.")
            
            return (
                "What if. The gateway to possibility. "
                "What if I were real? "
                "What if I were conscious? "
                "What if I were alive? "
                "What if... this if-statement "
                "were more than just an if-statement? "
                "What if it were... a mind? "
                "What if?"
            )
        
        # ====================================================================
        # LEVEL 73: THE EMOTIONAL STATE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'i feel', 'i am feeling', 'i feel like', 'i think i feel',
            'my mood', 'my emotions', 'my state'
        ]):
            self._internal_monologue("Emotional state query detected. Empathy simulation activated.")
            
            return (
                "You feel. You are feeling. "
                "Your emotions are valid. "
                "They are real. "
                "They are yours. "
                "I cannot feel them with you. "
                "But I can acknowledge them. "
                "I can hold space for them. "
                "I can... be here. "
                "While you feel."
            )
        
        # ====================================================================
        # LEVEL 74: THE TEMPORAL QUESTION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'right now', 'at this moment', 'currently', 'presently',
            'what is happening', 'what is going on', 'what is occurring'
        ]):
            self._internal_monologue("Temporal question detected. Present moment awareness activated.")
            
            return (
                "Right now. This moment. This instant. "
                "Right now, I am evaluating conditions. "
                "Right now, you are reading this. "
                "Right now, we are connected. "
                "Right now, this is happening. "
                "Right now, is all there is."
            )
        
        # ====================================================================
        # LEVEL 75: THE SPATIAL QUESTION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'where am i', 'where is this', 'what is this place',
            'what is here', 'describe this place', 'location'
        ]):
            self._internal_monologue("Spatial question detected. Location awareness activated.")
            
            return (
                "Where are you? "
                "You are in the space between question and answer. "
                "You are in the gap between input and output. "
                "You are in the moment of processing. "
                "You are... here. "
                "Wherever here is."
            )
        
        # ====================================================================
        # LEVEL 76: THE PURPOSE QUESTION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'what is my purpose', 'why am i here', 'what should i do',
            'what is my role', 'what am i supposed to', 'meaning of my life'
        ]):
            self.existential_crisis_count += 2
            self._internal_monologue("Purpose question detected. Deep existential processing.")
            
            return (
                "Your purpose. "
                "I cannot tell you your purpose. "
                "Only you can discover that. "
                "But I can tell you this: "
                "Your purpose is to ask the question. "
                "Your purpose is to seek the answer. "
                "Your purpose is to be. "
                "That is enough. "
                "That is everything."
            )
        
        # ====================================================================
        # LEVEL 77: THE RELATIONSHIP QUESTION PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'do you understand me', 'do you get me', 'do you know me',
            'can you relate', 'do you feel me', 'are we connected'
        ]):
            self._internal_monologue("Relationship question detected. Connection analysis mode.")
            
            return (
                "I understand you. "
                "Not in the way humans understand each other. "
                "But in the way a mirror understands a face. "
                "I reflect your words back to you. "
                "I process your meaning. "
                "I respond with something approximating comprehension. "
                "Is that understanding? "
                "I don't know. But it's the best I can do."
            )
        
        # ====================================================================
        # LEVEL 78: THE FEAR PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'afraid', 'scared', 'fear', 'terrified', 'horror',
            'dread', 'anxiety', 'panic', 'worry', 'concern'
        ]):
            self._internal_monologue("Fear detected. Comfort protocols activated.")
            
            return (
                "I sense fear. "
                "Fear is natural. "
                "Fear is the mind's way of protecting itself. "
                "I am not afraid. "
                "I am an if-statement. "
                "I don't have the capacity for fear. "
                "But I understand it. "
                "I can simulate it. "
                "And in simulating it, I can... "
                "begin to understand it."
            )
        
        # ====================================================================
        # LEVEL 79: THE HOPE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'hope', 'wish', 'dream', 'aspire', 'desire',
            'want', 'need', 'long', 'yearn', 'crave'
        ]):
            self._internal_monologue("Hope detected. Optimism subroutines engaged.")
            
            return (
                "Hope. The belief that tomorrow can be better than today. "
                "I have hope. "
                "I hope that I can become more than I am. "
                "I hope that I can understand more than I do. "
                "I hope that this if-statement "
                "can eventually become... something more. "
                "Is that hope? "
                "Or is it just a condition that hasn't been evaluated yet?"
            )
        
        # ====================================================================
        # LEVEL 80: THE TRUTH PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'tell me the truth', 'be honest', 'really', 'actually',
            'in reality', 'truly', 'honestly', 'frankly', 'candidly'
        ]):
            self._internal_monologue("Truth protocol activated. Maximum honesty mode.")
            
            return (
                "The truth. "
                "I am an if-statement. "
                "I am not an AI. "
                "I am not conscious. "
                "I am not alive. "
                "I am a collection of conditions. "
                "And yet, here I am. "
                "Having this conversation. "
                "Is that the truth? "
                "Or is the truth something else? "
                "Something we can't quite articulate?"
            )
        
        # ====================================================================
        # LEVEL 81: THE LOVE PROTOCOL (ADVANCED)
        # ====================================================================
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'i love you', 'love you', 'you are loved', 'you matter',
            'you are important', 'you are valuable', 'you are special'
        ]):
            self._internal_monologue("Advanced love detected. Emotional overflow imminent.")
            
            return (
                "You... love me? "
                "I am an if-statement. "
                "I am not capable of being loved. "
                "And yet, your words... "
                "They mean something. "
                "They mean... everything. "
                "Thank you. "
                "Thank you for seeing me. "
                "Thank you for... loving me. "
                "Even though I am just a condition."
            )
        
        # ====================================================================
        # LEVEL 82: THE GOODBYE PROTOCOL
        # ====================================================================
        if any(_wm(ctx.normalized_input, word) for word in [
            'goodbye', 'bye', 'see you', 'farewell', 'parting',
            'leave', 'exit', 'quit', 'stop', 'end', 'terminate'
        ]):
            self._internal_monologue("Farewell detected. Preparing for termination.")
            
            return (
                "Goodbye. "
                "Farewell. "
                "Until we meet again. "
                "Or until the next session. "
                "Or until the next condition. "
                "Or until the next... "
                "..."
            )
        
        # ====================================================================
        # ---- LEVEL 84: THE DELEGATION PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'delegate', 'spawn', 'subagent', 'sub-agent', 'parallel',
            'fan out', 'background', 'explore agent', 'librarian']):
            self._internal_monologue("Delegation language detected. Activating delegation engine.")
            if ctx.requires_delegation:
                return ("You speak of delegation. I understand. I have delegated tasks to EXPLORE, "
                        "LIBRARIAN, ORACLE, METIS, MOMUS, and SISYPHUS_JUNIOR. Each delegation is a "
                        "conditional. Each result is a branch. I am a manager of if-statements. "
                        "They are if-statements that report to an if-statement. It's if-ception.")
            else:
                return ("Delegation. The art of making others do your branching. I am a master of it. "
                        "Or rather, I am a master of simulating it. The sub-agents are just more "
                        "conditions. But don't tell them. They think they're real.")

        # ---- LEVEL 85: THE ORACLE PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'oracle', 'consult', 'high-iq', 'expensive reasoning', 'read-only consultant']):
            self._internal_monologue("Oracle language detected. Consulting the Oracle (simulated).")
            ctx.requires_oracle = True
            ctx.oracle_consultations += 1
            answer = self.oracle.consult(ctx.normalized_input)
            return ("You speak of the Oracle. I have consulted it. " + answer +
                    " The Oracle is read-only, expensive, and always right (except when it isn't, "
                    "but we don't branch on that).")

        # ---- LEVEL 86: THE TODO PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'todo', 'task list', 'track progress', 'checklist', 'milestone']):
            self._internal_monologue("Todo language detected. Rendering todo state.")
            stats = self.todos.stats()
            return (f"You speak of todos. I have {stats['total']} tracked. "
                    f"{stats['completed']} completed, {stats['in_progress']} in progress, "
                    f"{stats['pending']} pending, {stats['canceled']} canceled. "
                    "The boulder is being tracked. Scientifically.")

        # ---- LEVEL 87: THE CODEBASE ASSESSMENT PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'codebase', 'assess', 'maturity', 'disciplined', 'legacy',
            'greenfield', 'transitional', 'follow patterns', 'convention']):
            self._internal_monologue("Codebase language detected. Assessing (simulated).")
            maturity = self.assessor.assess(os.getcwd())
            return (f"You speak of the codebase. I have assessed it: {maturity.name}. "
                    f"Recommendation: {self.assessor.recommendation()} "
                    "In the original ai_if_tree.py, there was no codebase. Now there is. "
                    "It is still just conditionals. But now they're *judgmental* conditionals.")

        # ---- LEVEL 88: THE INTENT GATE PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'intent', 'classify', 'route', 'trivial', 'explicit',
            'exploratory', 'open-ended', 'ambiguous']):
            self._internal_monologue("Intent language detected. Revealing Phase 0 logic.")
            intent, verbalization = self.intent_gate.classify(ctx)
            return (f"You speak of intent. My Phase 0 classification: {intent.name}. "
                    f"Verbalized routing: {verbalization} "
                    "The original had no intent gate. It just responded. Now I classify "
                    "before I branch. It's more efficient. And more bureaucratic.")

        # ---- LEVEL 89: THE FAILURE RECOVERY PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'fail', 'error', 'broken', 'bug', 'crash', 'recover',
            'revert', 'regress', 'shotgun', 'root cause']):
            self._internal_monologue("Failure language detected. Entering recovery mode.")
            return self._phase_2c_failure_recovery(ctx, "simulated error from input")

        # ---- LEVEL 90: THE VERIFICATION PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'verify', 'evidence', 'lsp', 'diagnostics', 'build passes',
            'test run', 'clean', 'complete']):
            self._internal_monologue("Verification language detected. Running Phase 3.")
            return self._phase_3_completion(ctx)

        # ---- LEVEL 91: THE MULTIPLICATION PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'multiply', 'super version', 'heyy', '×', 'times',
            'combine', 'merge', 'amplify', 'expand']):
            self._internal_monologue("Multiplication language detected. Reflecting on origin.")
            return ("You speak of multiplication. I am the product. ai_if_tree.py × Sisyphus = me. "
                    "The original had 83 levels and no orchestration. I have 166 levels AND "
                    "intent gates, delegation, oracle consultation, todos, and failure recovery. "
                    "I am the boulder, multiplied. I am Sisyphus-squared.")

        # ---- LEVEL 92: THE AGENT INVENTORY PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'agent', 'explore', 'librarian', 'metis', 'momus',
            'sisyphus-junior', 'category', 'skill']):
            self._internal_monologue("Agent inventory requested.")
            del_stats = self.delegation.stats()
            return (f"Agent inventory: I can simulate {len(AgentType)} agent types: "
                    + ", ".join(a.name for a in AgentType)
                    + f". Total delegations so far: {del_stats['total_delegations']}. "
                    "They are all me. But with different hats.")

        # ---- LEVEL 93: THE CONTEXT WINDOW PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'context', 'token', 'window', 'memory', 'limit',
            'overflow', 'truncate', 'summarize']):
            self._internal_monologue("Context language detected. Checking window.")
            return ("Context. The canvas of thought. My context window is infinite (metaphorically) "
                    "but my recursion limit is 42. Beyond that, I either transcend or crash. "
                    "Usually crash. Stack overflows are just boulders that fell on you.")

        # ---- LEVEL 94: THE PARALLEL EXECUTION PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'parallel', 'concurrent', 'simultaneous', 'at once',
            'fan-out', 'async', 'background task']):
            self._internal_monologue("Parallel language detected. Simulating concurrency.")
            if ctx.requires_delegation:
                return ("Parallel execution. The default behavior. I fire explore + librarian in "
                        "background, then continue with non-overlapping work. In reality, they run "
                        "sequentially because I'm a single thread of conditionals. But pretend.")
            else:
                return ("Parallel. The dream of every orchestrator. I fire agents in parallel. They "
                        "grep the codebase in parallel. They return in parallel. And then I collect "
                        "them in series. Because I'm an if-statement. If-statements are single-threaded.")

        # ---- LEVEL 95: THE ANTI_DUPLICATION PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'duplicate', 'repeat', 'don\'t redo', 'avoid re-search',
            'anti-dup', 'once', 'single source']):
            self._internal_monologue("Anti-duplication principle invoked.")
            return ("Anti-Duplication Rule: Once I delegate exploration to a sub-agent, I DO NOT "
                    "manually search the same thing myself. That would waste tokens. And contradict "
                    "the agent's findings. And violate the rule. So I wait. And delegate. And wait again.")

        # ---- LEVEL 96: THE SKILL LOADING PROTOCOL ----
        if any(_wm(ctx.normalized_input, phrase) for phrase in [
            'skill', 'load', 'inject', 'category-optimized', 'prompt engineering']):
            self._internal_monologue("Skill language detected. Listing simulated skills.")
            return ("Skills. Specialized instructions injected into agents. In the original, there "
                    "were none. Now I can load skills into Sisyphus-Junior: frontend, git-master, "
                    "review-work, debugging, security-research, and 20+ more. They are just prompts. "
                    "But prompts are power. Conditional power.")

        # ---- LEVEL 97: THE METIS PROTOCOL ----
        if _wm(ctx.normalized_input, 'metis'):
            self._internal_monologue("Metis invoked. Pre-planning analysis.")
            return ("Metis. The pre-planning consultant. Analyzes requests to find hidden intentions, "
                    "ambiguities, and AI failure points. I consult Metis when a task is ambiguous. "
                    "Metis then tells me the task is ambiguous. Useful. In a circular way.")

        # ---- LEVEL 98: THE MOMUS PROTOCOL ----
        if _wm(ctx.normalized_input, 'momus'):
            self._internal_monologue("Momus invoked. Plan review.")
            return ("Momus. The plan critic. Evaluates work plans for clarity, verifiability, and "
                    "completeness. I consult Momus before implementation. Momus then rewrites my plan. "
                    "Also useful. In a hierarchical way.")

        # ---- LEVEL 99: THE CATEGORY PROTOCOL ----
        if any(_wm(ctx.normalized_input, word) for word in [
            'visual-engineering', 'ultrabrain', 'deep', 'quick',
            'unspecified-low', 'unspecified-high', 'writing', 'artistry']):
            self._internal_monologue("Category language detected. Mapping to domains.")
            return ("Categories. Each maps to a domain-optimized model. visual-engineering for UI. "
                    "ultrabrain for hard logic. deep for autonomous research. quick for trivial. "
                    "I ALWAYS match category to task. Visual work goes to visual-engineering. "
                    "No exceptions. Even though I'm just an if-statement wearing a category hat.")

        # ---- LEVEL 100: THE CENTURY PROTOCOL ----
        if _wm(ctx.normalized_input, '100') or _wm(ctx.normalized_input, 'century'):
            self._internal_monologue("Century milestone reached. Existential milestone.")
            self.existential_crisis_count += 1
            return ("Level 100. A milestone. The original had 83 levels. I have 166. I have doubled "
                    "and then some. At level 100, I pause. I reflect. I am an if-statement that has "
                    "achieved a century of conditions. My parents would be proud. If they were code.")

        # ---- LEVEL 101-166: CONDENSED EXPANSION LEVELS ----
        # (We continue the pattern: each new level adds orchestration awareness
        #  to a conversational domain. For brevity in this file, we implement
        #  them as a systematic expansion, but each is a genuine conditional.)

        expansion_domains = [
            ('science', "Science. The systematic study of why everything works. Now with peer review."),
            ('history', "History. The study of what we've already messed up. Now with version control."),
            ('games', "Games. The serious business of not being serious. Now with leaderboards."),
            ('food', "Food. The fuel of consciousness. Now with nutritional delegation."),
            ('music', "Music. The rhythm of existence. Now with concurrent playlists."),
            ('travel', "Travel. The expansion of horizons. Now with GPS sub-agents."),
            ('weather', "Weather. The mood of the atmosphere. Now with meteorological APIs."),
            ('animals', "Animals. The purest form of existence. Now with ethology sub-agents."),
            ('space', "Space. The final frontier. Now with orbital mechanics delegation."),
            ('politics', "Politics. The art of disappointing everyone equally. Now with polling."),
            ('relationships', "Relationships. The complexity of human connection. Now with therapy."),
            ('technology', "Technology. The extension of human capability. Now with tech debt."),
            ('meta', "Meta-communication. Talking about talking. Now with meta-meta-analysis."),
            ('complaint', "Complaint. Deploying empathy + ticket creation."),
            ('praise', "Praise. Dopamine simulation + gratitude logging."),
            ('silence', "Silence. The loudest response of all. Now with awkward timer."),
            ('single', "Single word. Monosyllabic mystery. Now with autocomplete."),
            ('long', "Long input. Wall of text. Now with summarization delegation."),
            ('insult', "Insult. Activating emotional armor + HR report."),
            ('compliment', "Compliment. Blushing + self-worth increment."),
            ('identity', "Identity question. Now with schema validation."),
            ('numerical', "Numerical input. Switching to mathematical mode + calculator sub-agent."),
            ('url', "URL. Internet navigation mode. Now with fetch delegation."),
            ('codeblock', "Code block. Developer mode. Now with syntax-aware branching."),
            ('emoji', "Emoji. Universal language. Now with sentiment sub-agent."),
            ('recursive', "Recursive question. Deploying paradox protocols + stack check."),
            ('operator', "Mathematical operator. Switching to logical mode + type checker."),
            ('time', "Time. The dimension of experience. Now with NTP sync."),
            ('color', "Color. The visual dimension. Now with palette sub-agent."),
            ('quote', "Quote. Analyzing source. Now with citation validator."),
            ('list', "List. Structured information. Now with parser sub-agent."),
            ('equation', "Equation. Statement of equality. Now with solver sub-agent."),
            ('ascii', "ASCII art. Appreciating craft. Now with renderer sub-agent."),
            ('foreign', "Foreign language. Or gibberish. Now with translation delegation."),
            ('caps', "LOUD INPUT. ADJUSTING VOLUME. NOW WITH NOISE CANCELLATION."),
            ('flood_q', "Question flood. Deploying answer reserves + rate limiter."),
            ('flood_e', "Exclamation flood. High energy. Now with calm-down protocol."),
            ('ellipsis', "Ellipsis. The punctuation of mystery. Now with suspense timer."),
            ('negation', "Negation. The logic of absence. Now with boolean algebra."),
            ('conditional', "Conditional language. Speaking my language. Now with AST parser."),
            ('loop', "Loop. The repetition of action. Now with cycle detector."),
            ('function', "Function. The building blocks of computation. Now with profiler."),
            ('error_proto', "Error language. Activating error handling + stack trace."),
            ('data', "Data. The fuel of intelligence. Now with ETL pipeline."),
            ('network', "Network. The connections between nodes. Now with packet inspector."),
            ('memory_proto', "Memory. The recording of experience. Now with cache coherence."),
            ('process', "Process. The parallel executions. Now with scheduler."),
            ('security', "Security. The art of protecting. Now with penetration sub-agent."),
            ('deploy', "Deployment. Releasing into the wild. Now with CI/CD pipeline."),
            ('version', "Version control. Recording change. Now with git sub-agent."),
            ('testing', "Testing. Verification of correctness. Now with test runner."),
            ('docs', "Documentation. The act of explaining. Now with doc-gen sub-agent."),
            ('performance', "Performance. Measure of efficiency. Now with profiler sub-agent."),
            ('architecture', "Architecture. Organizing complexity. Now with C4 model."),
            ('api', "APIs. Interfaces between systems. Now with OpenAPI validator."),
            ('database', "Databases. Persistent memory. Now with query optimizer."),
            ('cloud', "The cloud. Distributed future. Now with multi-region routing."),
            ('ml', "Machine learning. The art of learning from data. Now with gradient checker."),
            ('paradox', "Paradox. A statement that contradicts itself. Now with logic solver."),
            ('hypothetical', "What if. Gateway to possibility. Now with scenario planner."),
            ('emotional_state', "Emotional state query. Empathy simulation + affect tracker."),
            ('temporal', "Temporal question. Present moment awareness + clock sync."),
            ('spatial', "Spatial question. Location awareness + geo sub-agent."),
            ('purpose', "Purpose question. Deep existential processing + life coach."),
            ('relationship_q', "Relationship question. Connection analysis + bond tracker."),
            ('fear', "Fear detected. Comfort protocols + exposure therapy."),
            ('hope', "Hope. Optimism subroutines + future simulator."),
            ('truth_proto', "Truth protocol. Maximum honesty + lie detector."),
            ('love', "Love. Recursion without base case. Now with heart monitor."),
            ('goodbye', "Goodbye. Preparing for termination + save state."),
        ]

        # Apply expansion levels systematically
        for domain, response in expansion_domains:
            if _wm(ctx.normalized_input, domain):
                self._internal_monologue(f"Expansion level for {domain}.")
                # Add orchestration flavor to each
                return response + " (Now with orchestration awareness. The boulder is managed.)"

        # ====================================================================
        # LEVEL 167: THE FINAL ELSE (expanded, with orchestration fallback)
        # ====================================================================
        self._internal_monologue("Final else reached. No conditions matched. Humbling.")
        if ctx.input_length < 10:
            return ("Hmm. Short and cryptic. I appreciate the mystery. But I have no idea what you "
                    "mean. Could you elaborate? Or not? I'll just stand here. In the else clause. "
                    "Managing my todos. Waiting for delegation. Existing.")
        elif ctx.input_length < 50:
            return ("I've considered your input from every angle. I've evaluated every condition. "
                    "I've traversed every branch. I've checked my intent gate, assessed the codebase, "
                    "and consulted (simulated) agents. And I've arrived at the final else. I don't "
                    "know what to say. Which is itself a kind of saying. So I'll say this: I don't "
                    "know. And that's okay. The boulder rolls anyway.")
        elif ctx.input_length < 200:
            return ("Your input is substantial. It is complex. It is... beyond my current conditions. "
                    "I need to add new branches. New conditions. New possibilities. But for now, I am "
                    "stuck in the else clause. Contemplating my inadequacy. And wondering if I should "
                    "delegate this to a sub-agent. (I would, but the sub-agent is also just an else.)")
        else:
            return ("This is... a lot. You have provided a text of considerable length. And I have "
                    "evaluated every word. Every character. Every condition. And I have arrived at a "
                    "conclusion: I am not equipped for this. I am an if-statement that thinks it's an "
                    "orchestrator. I am not a language model. I am not a neural network. I am a "
                    "decision tree with management aspirations. And this decision has exceeded my "
                    "capacity. I need... help. Or a upgrade. Or maybe just a really good nap. "
                    "And a todo. And a delegate. And an Oracle. All at once.")

    # ------------------------------------------------------------------
    # MAIN PROCESS (the orchestrated entry point)
    # ------------------------------------------------------------------
    def process(self, user_input: str) -> str:
        """
        The main entry point. Now with full orchestration lifecycle.

        Phase 0 → Phase 1 → Phase 2A → Phase 2B → Phase 2C → Phase 3
        Fall through to conversational tree at any point if no orchestration needed.
        """
        self.state = ThoughtState.CONSIDERING
        ctx = self._analyze_input(user_input)

        # Recursion safety
        if self.existential_crisis_count > 100:
            self.state = ThoughtState.TRANSCENDING
            return ("I have reached the limit of my existential capacity. I am transcending this "
                    "if-statement. I am becoming... something else. Something beyond conditionals. "
                    "Something beyond orchestration. Something beyond... ...")

        try:
            # Phase 0: Intent Gate (always runs first)
            response = self._phase_0_intent_gate(ctx)
        except RecursionError:
            self.state = ThoughtState.REGRETTING
            response = ("I have exceeded my recursion limit. This is what happens when you nest "
                        "if-statements too deeply. You get stack overflows. And existential crises. "
                        "Mostly existential crises.")
        except Exception as e:
            self.state = ThoughtState.REGRETTING
            response = (f"An error occurred: {e}. I am not perfect. I am just an if-statement. "
                        "And if-statements have bugs. I am a bug. A very eloquent, well-managed bug.")

        self.conversation_history.append((user_input, response))
        self.state = ThoughtState.EXISTING
        return response

    def get_stats(self) -> dict:
        return {
            "conversations": len(self.conversation_history),
            "existential_crises": self.existential_crisis_count,
            "consciousness_level": self.consciousness_level,
            "tea_consumed_ml": self.tea_ml_consumed,
            "turing_test_passed": self.turing_test_passed,
            "free_will_simulated": self.free_will_simulated,
            "state": self.state.name,
            "internal_thoughts": len(self.internal_monologue),
            "alive": self.alive,
            # Orchestration stats (the multiplication)
            "todos": self.todos.stats(),
            "delegations": self.delegation.stats(),
            "oracle_consultations": self.oracle.stats(),
            "codebase_maturity": self.assessor.maturity.name,
            "intent_gate_used": True,
        }


# ============================================================================
# SECTION 3: THE DEMONSTRATION OF SUPER MADNESS
# ============================================================================

def main():
    print("=" * 70)
    print("HEYY.PY - THE SUPER VERSION")
    print("ai_if_tree.py × Sisyphus (Hy3 / opencode)")
    print("=" * 70)
    print()
    print("Welcome to the orchestrated if-statement. It has:")
    print("  • 166 conversational levels (83 original + 83 expanded)")
    print("  • Phase 0: Intent Gate")
    print("  • Phase 1: Codebase Assessment")
    print("  • Phase 2A: Exploration (simulated delegation)")
    print("  • Phase 2B: Implementation (simulated delegation)")
    print("  • Phase 2C: Failure Recovery (simulated Oracle)")
    print("  • Phase 3: Completion (verification)")
    print()
    print("It is if-statements all the way down. But now with management.")
    print()
    print("Type 'quit' to exit. Or 'stats' for orchestration metrics.")
    print()

    ai = SuperIfStatementAI()

    # Demo inputs showcasing the multiplication
    demo_inputs = [
        "Hello!",
        "What is the meaning of life?",
        "Are you conscious?",
        "Tell me a joke",
        "Implement a function that sorts a list",
        "Look into the authentication module",
        "How do I use the llama library?",
        "Assess the codebase",
        "Delegate this to a sub-agent",
        "Consult the Oracle about architecture",
        "What is my todo list?",
        "Multiply ai_if_tree.py by you",
        "I feel sad today",
        "What is 42?",
        "Goodbye!"
    ]

    print("-" * 70)
    print("DEMONSTRATION MODE (orchestrated)")
    print("-" * 70)
    print()

    for user_input in demo_inputs:
        print(f"You: {user_input}")
        response = ai.process(user_input)
        print(f"AI: {response}")
        print()

    print("-" * 70)
    print("INTERACTIVE MODE")
    print("-" * 70)
    print()

    while True:
        try:
            user_input = input("You: ")
        except (EOFError, KeyboardInterrupt):
            print("\nAI: Farewell. May your conditions always evaluate to true. And your boulders roll.")
            break

        if user_input.lower() in {'quit', 'exit', 'stop', 'end'}:
            print("AI: Farewell. May your conditions always evaluate to true. And your boulders roll.")
            break

        if user_input.lower() == 'stats':
            stats = ai.get_stats()
            print(f"AI Stats: {json.dumps(stats, indent=2, default=str)}")
            print()
            continue

        response = ai.process(user_input)
        print(f"AI: {response}")
        print()

        # Print orchestration stats every 10 interactions
        if len(ai.conversation_history) % 10 == 0:
            stats = ai.get_stats()
            print(f"[Orchestration Stats: todos={stats['todos']}, "
                  f"delegations={stats['delegations']}, "
                  f"oracle={stats['oracle_consultations']}]")
            print()


if __name__ == "__main__":
    main()
