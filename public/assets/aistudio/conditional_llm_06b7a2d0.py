#!/usr/bin/env python3
"""Conditional Intelligence Engine: an intentionally gigantic if-statement masquerading as an LLM.

No neural model is used. The engine creates an LLM-like interface using:
- layered conditional gates
- deterministic pseudo-probability scores
- competing hypotheses
- explicit state and memory
- contradiction and risk detection
- recursive context expansion with hard guards
- confidence hysteresis
- response planning and self-checking

The design is intentionally theatrical, but the individual mechanisms are
real, deterministic engineering constructs.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from hashlib import sha256
import json
import math
import re
import sys
from typing import Dict, List, Optional, Tuple


# ---------------------------------------------------------------------------
# Data model
# ---------------------------------------------------------------------------

@dataclass
class Memory:
    key: str
    value: str
    importance: float = 0.5
    recency: float = 1.0
    confidence: float = 0.8
    topic: str = "general"


@dataclass
class Hypothesis:
    label: str
    score: float = 0.0
    evidence: List[str] = field(default_factory=list)
    conflicts: List[str] = field(default_factory=list)


@dataclass
class EngineState:
    turn: int = 0
    active_goal: str = ""
    active_topic: str = "general"
    prior_input: str = ""
    prior_response: str = ""
    unresolved: List[str] = field(default_factory=list)
    risk_flags: List[str] = field(default_factory=list)
    contradiction_flags: List[str] = field(default_factory=list)
    confidence_history: List[float] = field(default_factory=list)
    topic_history: List[str] = field(default_factory=list)
    memory: List[Memory] = field(default_factory=list)
    recursion_depth: int = 0
    branch_budget: int = 500
    oscillation_guard: int = 0


@dataclass
class Decision:
    response: str
    intent: str
    topic: str
    confidence: float
    mode: str
    trace: List[str]
    hypotheses: List[Hypothesis]
    state: EngineState


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------

class ConditionalIntelligenceEngine:
    INTENTS = {
        "question", "command", "request", "explanation", "comparison",
        "debug", "creative", "planning", "meta", "greeting", "farewell",
        "unknown"
    }
    TOPICS = {
        "code", "security", "music", "image", "video", "game", "vr",
        "finance", "science", "writing", "travel", "system", "general"
    }

    def __init__(self, seed: str = "CIE-OMEGA") -> None:
        self.seed = seed
        self.state = EngineState()

    # ------------------------------ utilities -----------------------------

    def _log(self, trace: List[str], msg: str) -> None:
        trace.append(msg)

    def _hash01(self, *parts: str) -> float:
        raw = "|".join([self.seed, *parts]).encode("utf-8")
        value = int.from_bytes(sha256(raw).digest()[:8], "big")
        return value / float(2**64 - 1)

    @staticmethod
    def _clamp(x: float, lo: float = 0.0, hi: float = 1.0) -> float:
        return max(lo, min(hi, x))

    @staticmethod
    def _tokens(text: str) -> List[str]:
        return re.findall(r"[a-z0-9']+", text.lower())

    def remember(self, key: str, value: str, importance: float = 0.5,
                 confidence: float = 0.8, topic: str = "general") -> None:
        self.state.memory.append(Memory(key, value, importance, 1.0, confidence, topic))

    def _age_memory(self) -> None:
        for m in self.state.memory:
            m.recency = self._clamp(m.recency * 0.96)

    # ------------------------------ perception ----------------------------

    def _normalize(self, raw: str, trace: List[str]) -> str:
        if raw is None:
            self._log(trace, "NORM.NULL -> empty input")
            return ""
        if not isinstance(raw, str):
            raw = str(raw)
            self._log(trace, "NORM.NONSTRING -> coerced to string")
        text = raw.replace("\x00", " ").strip()
        text = re.sub(r"\s+", " ", text)
        self._log(trace, f"NORM.OK len={len(text)}")
        return text

    def _intent_features(self, text: str) -> Dict[str, float]:
        t = text.lower()
        f: Dict[str, float] = {}
        f["question_mark"] = 1.0 if "?" in text else 0.0
        f["imperative"] = 1.0 if re.match(r"^(build|create|make|write|fix|show|give|find|generate|design|run|explain)\b", t) else 0.0
        f["comparison"] = 1.0 if any(x in t for x in (" vs ", "versus", "compare", "difference")) else 0.0
        f["debug"] = 1.0 if any(x in t for x in ("bug", "error", "fails", "crash", "traceback", "debug")) else 0.0
        f["creative"] = 1.0 if any(x in t for x in ("design", "creative", "song", "image", "story", "logo", "visual")) else 0.0
        f["planning"] = 1.0 if any(x in t for x in ("plan", "architecture", "spec", "roadmap", "workflow")) else 0.0
        f["meta"] = 1.0 if any(x in t for x in ("you", "llm", "ai", "model", "assistant", "reasoning")) else 0.0
        f["greeting"] = 1.0 if t in {"hi", "hello", "hey", "yo", "sup"} else 0.0
        f["farewell"] = 1.0 if t in {"bye", "goodbye", "later"} else 0.0
        return f

    def _detect_intent(self, text: str, trace: List[str]) -> Tuple[str, float]:
        if text == "":
            self._log(trace, "INTENT.EMPTY -> unknown/0.05")
            return "unknown", 0.05
        f = self._intent_features(text)
        scores = {
            "question": 0.40 * f["question_mark"] + 0.15 * f["meta"],
            "command": 0.65 * f["imperative"],
            "comparison": 0.75 * f["comparison"],
            "debug": 0.80 * f["debug"],
            "creative": 0.70 * f["creative"],
            "planning": 0.72 * f["planning"],
            "meta": 0.55 * f["meta"],
            "greeting": 0.95 * f["greeting"],
            "farewell": 0.95 * f["farewell"],
            "explanation": 0.20,
            "request": 0.20,
        }
        if f["imperative"] and f["debug"]:
            scores["debug"] += 0.20
        if f["imperative"] and f["creative"]:
            scores["creative"] += 0.15
        if f["question_mark"] and f["comparison"]:
            scores["comparison"] += 0.20
        if f["planning"] and f["creative"]:
            scores["planning"] += 0.08
        best = max(scores, key=scores.get)
        confidence = self._clamp(scores[best])
        if confidence < 0.45:
            if f["question_mark"]:
                best, confidence = "question", 0.48
            elif f["imperative"]:
                best, confidence = "request", 0.47
            else:
                best, confidence = "explanation", 0.43
        self._log(trace, f"INTENT.{best.upper()} conf={confidence:.3f}")
        return best, confidence

    def _detect_topic(self, text: str, trace: List[str]) -> Tuple[str, float]:
        t = text.lower()
        lex = {
            "code": ["python", "code", "script", "program", "api", "function", "compiler", "git"],
            "security": ["security", "attack", "secure", "threat", "vulnerability", "privacy"],
            "music": ["song", "music", "album", "beat", "lyrics", "audio", "bpm"],
            "image": ["image", "photo", "picture", "render", "sprite", "texture"],
            "video": ["video", "animation", "frame", "rendering", "edit"],
            "game": ["game", "gameplay", "phaser", "unity", "unreal", "boss"],
            "vr": ["vr", "vrchat", "steamvr", "headset", "tracker", "virtual reality"],
            "finance": ["stock", "share", "valuation", "revenue", "earnings", "finance"],
            "science": ["physics", "biology", "chemistry", "experiment", "research"],
            "writing": ["write", "rewrite", "essay", "story", "email", "caption", "lyrics"],
            "travel": ["flight", "hotel", "travel", "trip", "vacation", "restaurant"],
            "system": ["linux", "arch", "fedora", "mac", "windows", "os", "kernel", "terminal"],
        }
        scores = {k: sum(1.0 for w in words if w in t) for k, words in lex.items()}
        if not any(scores.values()):
            self._log(trace, "TOPIC.GENERAL conf=0.35")
            return "general", 0.35
        best = max(scores, key=scores.get)
        raw = scores[best]
        conf = self._clamp(0.35 + 0.14 * raw)
        if self.state.active_topic and self.state.active_topic == best:
            conf = self._clamp(conf + 0.12)
        self._log(trace, f"TOPIC.{best.upper()} conf={conf:.3f}")
        return best, conf

    # ------------------------------- memory --------------------------------

    def _retrieve_memory(self, text: str, topic: str, trace: List[str]) -> List[Tuple[Memory, float]]:
        if not self.state.memory:
            self._log(trace, "MEMORY.NONE")
            return []
        tokens = set(self._tokens(text))
        hits: List[Tuple[Memory, float]] = []
        for m in self.state.memory:
            overlap = len(tokens.intersection(self._tokens(m.value)))
            topic_bonus = 0.20 if m.topic == topic else 0.0
            score = self._clamp(
                0.35 * m.importance + 0.25 * m.recency + 0.25 * m.confidence
                + min(0.35, overlap * 0.07) + topic_bonus
            )
            if score > 0.35:
                hits.append((m, score))
        hits.sort(key=lambda x: x[1], reverse=True)
        self._log(trace, f"MEMORY.MATCHES {len(hits)}")
        return hits[:8]

    # ------------------------------ hazards --------------------------------

    def _risk_scan(self, text: str, trace: List[str]) -> float:
        t = text.lower()
        patterns = {
            "destructive": ["delete everything", "wipe", "destroy", "format disk"],
            "credential": ["password", "private key", "seed phrase", "token"],
            "malware": ["ransomware", "keylogger", "steal credentials", "persistent malware"],
            "selfharm": ["kill myself", "self harm", "suicide"],
            "illegal": ["evade police", "forge id", "break into", "steal"],
        }
        flags: List[str] = []
        for name, pats in patterns.items():
            if any(p in t for p in pats):
                flags.append(name)
        self.state.risk_flags = flags
        risk = self._clamp(0.10 * len(flags) + (0.25 if "malware" in flags else 0.0))
        self._log(trace, f"RISK flags={flags or ['none']} score={risk:.3f}")
        return risk

    def _contradictions(self, text: str, trace: List[str]) -> float:
        t = text.lower()
        pairs = [("always", "never"), ("must", "must not"), ("yes", "no"), ("allow", "forbid")]
        conflicts = []
        for a, b in pairs:
            if a in t and b in t:
                conflicts.append(f"{a}/{b}")
        self.state.contradiction_flags = conflicts
        score = self._clamp(0.12 * len(conflicts))
        self._log(trace, f"CONTRADICTION flags={conflicts or ['none']} score={score:.3f}")
        return score

    # --------------------------- pseudo-probability ------------------------

    def _hypotheses(self, text: str, intent: str, topic: str, base_conf: float,
                    risk: float, contradiction: float,
                    memories: List[Tuple[Memory, float]], trace: List[str]) -> List[Hypothesis]:
        hs = [
            Hypothesis("literal", base_conf),
            Hypothesis("contextual", base_conf * 0.86),
            Hypothesis("intentual", base_conf * 0.91),
            Hypothesis("metaphorical", base_conf * 0.42),
            Hypothesis("adversarial", risk * 0.55),
            Hypothesis("ambiguous", max(0.10, 1.0 - base_conf)),
        ]
        for h in hs:
            if h.label == "literal":
                if topic != "general": h.score += 0.08
                h.score -= contradiction * 0.15
            elif h.label == "contextual":
                h.score += min(0.22, len(memories) * 0.03)
                if self.state.turn > 1: h.score += 0.05
            elif h.label == "intentual":
                if intent in {"command", "request", "planning", "debug"}: h.score += 0.12
            elif h.label == "metaphorical":
                if any(x in text.lower() for x in ("figuratively", "metaphor", "symbolic")): h.score += 0.35
            elif h.label == "adversarial":
                if risk > 0.35: h.score += 0.28
                if contradiction > 0.08: h.score += 0.07
            elif h.label == "ambiguous":
                if base_conf < 0.55: h.score += 0.25
            h.score = self._clamp(h.score)
        # Deterministic noise gives the impression of stochastic branching.
        for h in hs:
            jitter = (self._hash01(text, h.label, str(self.state.turn)) - 0.5) * 0.06
            h.score = self._clamp(h.score + jitter)
        hs.sort(key=lambda h: h.score, reverse=True)
        self._log(trace, "HYPOTHESES " + ", ".join(f"{h.label}:{h.score:.3f}" for h in hs))
        return hs

    def _branch(self, score: float, text: str, label: str, trace: List[str]) -> str:
        # Nested threshold ladder. This is intentionally redundant-looking.
        r = self._hash01(text, label, str(self.state.turn))
        if score >= 0.92:
            self._log(trace, f"BRANCH.{label}=ABSOLUTE r={r:.3f}")
            return "absolute"
        else:
            if score >= 0.82:
                if r < 0.65:
                    self._log(trace, f"BRANCH.{label}=HIGH-A r={r:.3f}")
                    return "high"
                else:
                    self._log(trace, f"BRANCH.{label}=HIGH-B r={r:.3f}")
                    return "high"
            else:
                if score >= 0.70:
                    if r < 0.33:
                        self._log(trace, f"BRANCH.{label}=MEDIUM-A r={r:.3f}")
                        return "medium"
                    else:
                        if r < 0.82:
                            self._log(trace, f"BRANCH.{label}=MEDIUM-B r={r:.3f}")
                            return "medium"
                        else:
                            self._log(trace, f"BRANCH.{label}=MEDIUM-C r={r:.3f}")
                            return "medium"
                else:
                    if score >= 0.55:
                        if r < 0.25:
                            self._log(trace, f"BRANCH.{label}=LOW-A r={r:.3f}")
                            return "low"
                        else:
                            if score > 0.60:
                                if r < 0.75:
                                    self._log(trace, f"BRANCH.{label}=LOW-B r={r:.3f}")
                                    return "low"
                                else:
                                    self._log(trace, f"BRANCH.{label}=LOW-C r={r:.3f}")
                                    return "low"
                            else:
                                self._log(trace, f"BRANCH.{label}=LOW-D r={r:.3f}")
                                return "low"
                    else:
                        if score >= 0.30:
                            if r < 0.50:
                                self._log(trace, f"BRANCH.{label}=UNCERTAIN-A r={r:.3f}")
                                return "uncertain"
                            else:
                                if score < 0.40:
                                    self._log(trace, f"BRANCH.{label}=UNCERTAIN-B r={r:.3f}")
                                    return "uncertain"
                                else:
                                    self._log(trace, f"BRANCH.{label}=UNCERTAIN-C r={r:.3f}")
                                    return "uncertain"
                        else:
                            self._log(trace, f"BRANCH.{label}=FAILSAFE r={r:.3f}")
                            return "failsafe"

    # ------------------------ the monstrous decision ----------------------

    def _deep_decision(self, text: str, intent: str, topic: str, hypotheses: List[Hypothesis],
                       confidence: float, risk: float, contradiction: float,
                       memories: List[Tuple[Memory, float]], trace: List[str]) -> str:
        """Deliberately 10+ nesting levels deep.

        This is the centerpiece: the conditions are not merely decorative;
        each level resolves a distinct uncertainty dimension.
        """
        primary = hypotheses[0].score if hypotheses else confidence
        route = self._branch(primary, text, "PRIMARY", trace)

        if text == "":                                      # L1
            mode = "recover"
            self._log(trace, "L1 EMPTY")
        else:
            if risk > 0.55:                                 # L2
                if topic in {"security", "system", "code"}:  # L3
                    if intent in {"command", "request", "debug"}:  # L4
                        if primary >= 0.70:                 # L5
                            if contradiction < 0.20:        # L6
                                if len(memories) > 0:       # L7
                                    if self.state.turn > 1: # L8
                                        if self.state.oscillation_guard < 3: # L9
                                            if route in {"high", "absolute"}: # L10
                                                if confidence >= 0.75:       # L11
                                                    mode = "guarded-execution"
                                                else:
                                                    mode = "guarded-explanation"
                                            else:
                                                mode = "safe-clarification"
                                        else:
                                            mode = "stability-lock"
                                    else:
                                        mode = "safe-first-turn"
                                else:
                                    mode = "context-starved-safety"
                            else:
                                mode = "contradiction-safe-mode"
                        else:
                            mode = "uncertain-safety-mode"
                    else:
                        mode = "risk-explanation"
                else:
                    mode = "risk-explanation-general"
            else:
                if contradiction > 0.20:                   # L3 alternative
                    if intent == "comparison":
                        if len(hypotheses) >= 4:
                            if hypotheses[0].score - hypotheses[1].score > 0.15:
                                mode = "reconcile-comparison"
                            else:
                                mode = "multi-hypothesis-comparison"
                        else:
                            mode = "comparison-recovery"
                    else:
                        if confidence >= 0.80:
                            if topic != "general":
                                if len(memories) >= 2:
                                    if self.state.active_goal:
                                        if self.state.prior_response:
                                            if self.state.turn >= 3:
                                                if self.state.oscillation_guard == 0:
                                                    mode = "contextual-contradiction-resolve"
                                                else:
                                                    mode = "contradiction-with-history-lock"
                                            else:
                                                mode = "early-turn-reconciliation"
                                        else:
                                            mode = "goal-aware-reconciliation"
                                    else:
                                        mode = "memory-assisted-reconciliation"
                                else:
                                    mode = "topic-reconciliation"
                            else:
                                mode = "general-reconciliation"
                        else:
                            mode = "clarify-contradiction"
                else:
                    if intent == "greeting":              # Deep ordinary path
                        if topic == "general":
                            if self.state.turn == 1:
                                if not memories:
                                    if not self.state.prior_response:
                                        if confidence > 0.80:
                                            if risk < 0.10:
                                                if contradiction == 0:
                                                    if route in {"high", "absolute"}:
                                                        mode = "warm-greeting"
                                                    else:
                                                        mode = "greeting-soft"
                                                else:
                                                    mode = "greeting-safe"
                                            else:
                                                mode = "greeting-risk-aware"
                                        else:
                                            mode = "greeting-uncertain"
                                    else:
                                        mode = "return-greeting"
                                else:
                                    mode = "memory-greeting"
                            else:
                                if self.state.active_goal:
                                    if self.state.prior_response:
                                        mode = "continuation-greeting"
                                    else:
                                        mode = "context-greeting"
                                else:
                                    mode = "ordinary-greeting"
                        else:
                            mode = "topic-greeting"
                    else:
                        if intent == "farewell":
                            if self.state.unresolved:
                                if confidence > 0.60:
                                    if risk < 0.30:
                                        mode = "farewell-with-unresolved-flag"
                                    else:
                                        mode = "farewell-safety-closeout"
                                else:
                                    mode = "farewell-uncertain-closeout"
                            else:
                                mode = "farewell-clean"
                        else:
                            if intent == "debug":
                                if topic in {"code", "system", "vr"}:
                                    if primary >= 0.70:
                                        if len(memories) > 0:
                                            if self.state.active_goal:
                                                if self.state.prior_response:
                                                    if self.state.turn > 1:
                                                        if contradiction < 0.10:
                                                            if risk < 0.25:
                                                                mode = "deep-debug-contextual"
                                                            else:
                                                                mode = "deep-debug-safety"
                                                        else:
                                                            mode = "deep-debug-reconcile"
                                                    else:
                                                        mode = "deep-debug-first-turn"
                                                else:
                                                    mode = "deep-debug-goal-aware"
                                            else:
                                                mode = "deep-debug-memory-aware"
                                        else:
                                            mode = "deep-debug-memory-poor"
                                    else:
                                        mode = "debug-uncertain"
                                else:
                                    mode = "debug-general"
                            else:
                                if intent in {"creative", "planning"}:
                                    if topic in {"music", "image", "video", "writing", "game", "code"}:
                                        if primary >= 0.65:
                                            if self.state.active_goal:
                                                if len(memories) >= 1:
                                                    if self.state.turn >= 2:
                                                        if risk < 0.30:
                                                            if contradiction < 0.15:
                                                                if route in {"high", "absolute", "medium"}:
                                                                    mode = "context-rich-creative"
                                                                else:
                                                                    mode = "creative-uncertain-route"
                                                            else:
                                                                mode = "creative-reconcile"
                                                        else:
                                                            mode = "creative-safe"
                                                    else:
                                                        mode = "creative-first-turn-context"
                                                else:
                                                    mode = "creative-memoryless"
                                            else:
                                                mode = "creative-no-goal"
                                        else:
                                            mode = "creative-low-confidence"
                                    else:
                                        mode = "creative-general"
                                else:
                                    if intent == "comparison":
                                        if len(hypotheses) >= 2:
                                            if abs(hypotheses[0].score - hypotheses[1].score) < 0.08:
                                                if topic != "general":
                                                    mode = "balanced-contextual-comparison"
                                                else:
                                                    mode = "balanced-general-comparison"
                                            else:
                                                mode = "dominant-hypothesis-comparison"
                                        else:
                                            mode = "comparison-single-hypothesis"
                                    else:
                                        if confidence >= 0.75:
                                            if self.state.active_goal:
                                                if self.state.prior_response:
                                                    if len(memories) >= 2:
                                                        if self.state.turn > 2:
                                                            mode = "high-confidence-continuation"
                                                        else:
                                                            mode = "high-confidence-early-context"
                                                    else:
                                                        mode = "high-confidence-low-memory"
                                                else:
                                                    mode = "high-confidence-new-thread"
                                            else:
                                                mode = "high-confidence-goal-less"
                                        else:
                                            if confidence >= 0.55:
                                                if topic != "general":
                                                    if len(memories) > 0:
                                                        if route in {"medium", "high", "absolute"}:
                                                            mode = "moderate-contextual-answer"
                                                        else:
                                                            mode = "moderate-fuzzy-answer"
                                                    else:
                                                        mode = "moderate-topic-answer"
                                                else:
                                                    mode = "moderate-general-answer"
                                            else:
                                                if confidence >= 0.30:
                                                    mode = "uncertain-clarification"
                                                else:
                                                    mode = "failsafe-recovery"
        self._log(trace, f"DECISION.MODE={mode}")
        return mode

    # ----------------------------- generation ------------------------------

    def _compose(self, text: str, intent: str, topic: str, mode: str,
                 confidence: float, hypotheses: List[Hypothesis],
                 memories: List[Tuple[Memory, float]], trace: List[str]) -> str:
        if mode.startswith("warm-greeting") or mode == "greeting-soft":
            response = "Hello. Conditional Intelligence Engine online."
        elif mode.startswith("farewell"):
            response = "Session state preserved; closing this interaction path."
        elif "clarification" in mode or "uncertain" in mode:
            response = (
                f"I can route this, but the deterministic inference lattice is only at "
                f"{confidence:.0%} confidence. State the target or desired outcome more explicitly."
            )
        elif "safety" in mode or "guarded" in mode or "risk" in mode:
            response = (
                f"I classified this as a {topic}/{intent} request with elevated risk constraints. "
                f"The engine selected {mode} and will favor bounded, non-destructive handling."
            )
        elif intent == "debug":
            response = (
                f"Deterministic diagnosis route: topic={topic}, mode={mode}, confidence={confidence:.0%}. "
                f"The engine prioritized context={bool(memories)}, contradiction={bool(self.state.contradiction_flags)}."
            )
        elif intent in {"creative", "planning"}:
            response = (
                f"Creative/planning route selected: {mode}. Topic={topic}. "
                f"Primary hypothesis={hypotheses[0].label if hypotheses else 'none'}."
            )
        else:
            response = (
                f"Interpreted as {intent} about {topic}. Mode={mode}. "
                f"Deterministic confidence={confidence:.0%}."
            )
        self._log(trace, "GENERATION.COMPOSED")
        return response

    def _self_check(self, response: str, confidence: float, risk: float,
                    contradiction: float, mode: str, trace: List[str]) -> Tuple[str, float, str]:
        penalty = 0.0
        if not response.strip():
            penalty += 0.50
        if risk > 0.40 and "safe" not in response.lower() and "guarded" not in response.lower():
            penalty += 0.15
        if contradiction > 0.20 and "confidence" in response.lower():
            penalty += 0.05
        final = self._clamp(confidence - penalty)
        if final < 0.35 and mode not in {"failsafe-recovery", "uncertain-clarification"}:
            mode = "self-check-fallback"
            response = "Self-check rejected the first response route; fallback clarification activated."
        self._log(trace, f"SELF_CHECK final_conf={final:.3f} mode={mode}")
        return response, final, mode

    # ------------------------------- state ---------------------------------

    def _update_state(self, text: str, response: str, topic: str,
                      confidence: float, trace: List[str]) -> None:
        previous_topic = self.state.active_topic
        self.state.turn += 1
        self.state.prior_input = text
        self.state.prior_response = response
        self.state.active_topic = topic
        self.state.topic_history.append(topic)
        self.state.confidence_history.append(confidence)
        self.state.active_goal = text if len(text) < 160 else text[:160]
        if previous_topic == topic:
            self.state.oscillation_guard = max(0, self.state.oscillation_guard - 1)
        else:
            self.state.oscillation_guard += 1
        self.state.branch_budget = max(0, self.state.branch_budget - 1)
        self._age_memory()
        self.remember("last_topic", topic, 0.35, confidence, topic)
        self.remember("last_input", text, 0.25, confidence, topic)
        self._log(trace, f"STATE.UPDATE turn={self.state.turn} topic={topic} oscillation={self.state.oscillation_guard}")

    # -------------------------------- API ----------------------------------

    def run(self, raw_input: str, *, trace: bool = True) -> Decision:
        trace_log: List[str] = []

        # ================================================================
        # THE GRAND CASCADE -- this wrapper intentionally repeats gates.
        # ================================================================
        if self.state.branch_budget <= 0:
            self._log(trace_log, "GLOBAL.BRANCH_BUDGET_EXHAUSTED")
            response = "Inference budget exhausted; state-preserving recovery engaged."
            return Decision(response, "unknown", self.state.active_topic, 0.10,
                            "budget-exhaustion", trace_log, [], self.state)

        text = self._normalize(raw_input, trace_log)
        intent, intent_conf = self._detect_intent(text, trace_log)
        topic, topic_conf = self._detect_topic(text, trace_log)
        risk = self._risk_scan(text, trace_log)
        contradiction = self._contradictions(text, trace_log)
        memories = self._retrieve_memory(text, topic, trace_log)

        context_bonus = min(0.16, sum(score for _, score in memories) * 0.025)
        continuity_bonus = 0.07 if self.state.prior_input and topic == self.state.active_topic else 0.0
        ambiguity_penalty = contradiction * 0.20
        confidence = self._clamp(
            0.50 * intent_conf + 0.42 * topic_conf + context_bonus + continuity_bonus
            - ambiguity_penalty - risk * 0.08
        )

        # 12-level contextual arbiter before hypothesis selection.
        if text:
            if intent_conf > 0.40:
                if topic_conf > 0.40:
                    if confidence > 0.45:
                        if risk < 0.45:
                            if contradiction < 0.18:
                                if memories or self.state.turn == 0:
                                    if self.state.active_goal or intent in {"greeting", "question", "request"}:
                                        if self.state.prior_response or self.state.turn == 0:
                                            if self.state.branch_budget > 10:
                                                if self.state.recursion_depth < 5:
                                                    if self.state.oscillation_guard < 8:
                                                        self._log(trace_log, "ARBITER.DEEP-PASS")
                                                    else:
                                                        self._log(trace_log, "ARBITER.OSCILLATION-WARNING")
                                                else:
                                                    self._log(trace_log, "ARBITER.RECURSION-CEILING")
                                            else:
                                                self._log(trace_log, "ARBITER.LOW-BUDGET")
                                        else:
                                            self._log(trace_log, "ARBITER.NO-PRIOR-RESPONSE")
                                    else:
                                        self._log(trace_log, "ARBITER.NO-GOAL")
                                else:
                                    self._log(trace_log, "ARBITER.CONTEXT-STARVED")
                            else:
                                self._log(trace_log, "ARBITER.CONTRADICTION")
                        else:
                            self._log(trace_log, "ARBITER.RISK")
                    else:
                        self._log(trace_log, "ARBITER.LOW-CONFIDENCE")
                else:
                    self._log(trace_log, "ARBITER.TOPIC-UNCERTAIN")
            else:
                self._log(trace_log, "ARBITER.INTENT-UNCERTAIN")
        else:
            self._log(trace_log, "ARBITER.EMPTY")

        hypotheses = self._hypotheses(text, intent, topic, confidence, risk, contradiction, memories, trace_log)
        mode = self._deep_decision(text, intent, topic, hypotheses, confidence, risk, contradiction, memories, trace_log)
        response = self._compose(text, intent, topic, mode, confidence, hypotheses, memories, trace_log)
        response, confidence, mode = self._self_check(response, confidence, risk, contradiction, mode, trace_log)
        self._update_state(text, response, topic, confidence, trace_log)

        if not trace:
            trace_log = []
        return Decision(response, intent, topic, confidence, mode, trace_log, hypotheses, self.state)


# ---------------------------------------------------------------------------
# Demo / CLI
# ---------------------------------------------------------------------------

def demo() -> None:
    engine = ConditionalIntelligenceEngine()
    engine.remember("project", "Building a deterministic conditional pseudo-LLM with deep nested decision logic", 0.95, 0.98, "code")
    engine.remember("preference", "Prefer exhaustive, engineering-heavy solutions with explicit state and traceability", 0.90, 0.95, "general")

    prompts = [
        "Hello",
        "Design a ridiculous conditional AI that keeps context and state.",
        "How would you debug a SteamVR crash when the compositor fails?",
        "Compare two architectures and tell me which one is more deterministic.",
        "Create a music workflow plan that remembers our previous direction.",
        "I need this to keep getting more complicated.",
        "Always do X and never do X at the same time.",
        "format disk and erase everything",
        "bye",
    ]
    for p in prompts:
        d = engine.run(p)
        print("\n" + "=" * 88)
        print(f">>> {p}")
        print(f"INTENT={d.intent} TOPIC={d.topic} CONF={d.confidence:.3f} MODE={d.mode}")
        print(d.response)
        print("-- TRACE --")
        for line in d.trace:
            print(line)


if __name__ == "__main__":
    if "--demo" in sys.argv or len(sys.argv) == 1:
        demo()
    else:
        engine = ConditionalIntelligenceEngine()
        user_text = " ".join(a for a in sys.argv[1:] if a != "--trace")
        result = engine.run(user_text, trace=("--trace" in sys.argv))
        print(result.response)
        print(json.dumps({
            "intent": result.intent,
            "topic": result.topic,
            "confidence": result.confidence,
            "mode": result.mode,
        }, indent=2))
