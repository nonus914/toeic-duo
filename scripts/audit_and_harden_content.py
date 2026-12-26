#!/usr/bin/env python3
"""Audit and harden ETS TOEIC L&R content across exams 1–3 and interactive exercises.

Usage:
  py scripts/audit_and_harden_content.py --prune-stale-audio
  py scripts/audit_and_harden_content.py --audit-only
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.hardened_content_bank import (
    EXAM2_P2,
    EXAM2_P5,
    EXAM3_P2,
    EXAM3_P5,
    INTERACTIVE_CONV_HARDENED,
)

EXAMS_DIR = ROOT / "public" / "data" / "exams"
EXERCISES_PATH = ROOT / "public" / "data" / "interactive" / "exercises.json"
AUDIO_DIR = ROOT / "public" / "audio"

VALID_DOC_TYPES = ("email", "slack", "invoice", "boarding-pass", "job-notice")
VALID_GRAMMAR_TAGS = {
    "word-form", "tense", "agreement", "passive", "preposition", "connector",
    "gerund-infinitive", "pronoun", "relative-clause", "adjective-ed-ing",
    "collocation", "inversion-subjunctive",
}
CLICHE_PATTERNS: list[tuple[str, str]] = [
    (r"\bthe manager announced that\b", "Management confirmed that"),
    (r"\bdelighted to inform\b", "writing to let you know"),
    (r"\bwe are pleased to announce\b", "We are sharing an update that"),
    (r"\bplease be advised\b", "Please note"),
    (r"\bin order to ensure\b", "to make sure"),
    (r"\bensure that\b", "verify that"),
]

# Indices (0-based) for balanced A/B/C distribution on 25 questions (9/8/8)
TARGET_P2_LETTERS = [i % 3 for i in range(25)]
# Indices (0-based) for balanced A/B/C/D distribution on 30 questions (8/8/7/7)
TARGET_P5_LETTERS = [i % 4 for i in range(30)]


def _map_doc_type(doc: dict[str, Any]) -> str:
    t = str(doc.get("type", "")).lower()
    title = str(doc.get("title", "")).lower()
    content = str(doc.get("content", "")).lower()
    if t == "email":
        return "email"
    if t == "chat":
        return "slack"
    if t == "invoice" or "invoice" in title or "receipt" in title:
        return "invoice"
    if t == "schedule" or "flight" in title or "itinerary" in title or "boarding" in content:
        return "boarding-pass"
    return "job-notice"


def _scrub_cliches(text: str) -> tuple[str, int]:
    count = 0
    out = text
    for pat, repl in CLICHE_PATTERNS:
        out, n = re.subn(pat, repl, out, flags=re.IGNORECASE)
        count += n
    return out, count


def _rotate_to_target(choices: list[str], correct_idx: int, target_idx: int) -> tuple[list[str], int]:
    if correct_idx == target_idx:
        return list(choices), correct_idx
    n = len(choices)
    correct_val = choices[correct_idx]
    out = list(choices)
    out[correct_idx], out[target_idx] = out[target_idx], correct_val
    return out, target_idx


def _format_p2_transcript(prompt: str, choices: list[str]) -> str:
    return f"{prompt}\n(A) {choices[0]}\n(B) {choices[1]}\n(C) {choices[2]}"


def _snapshot_transcripts(exam: dict[str, Any]) -> dict[str, str]:
    snap: dict[str, str] = {}
    for sec_key in ("listening", "reading"):
        sec = exam.get(sec_key, {})
        for q in sec.get("questions", []):
            a = q.get("audio")
            if isinstance(a, dict) and a.get("transcript"):
                snap[q["id"]] = str(a["transcript"])
        for g in sec.get("groups", []):
            a = g.get("audio")
            if isinstance(a, dict) and a.get("transcript"):
                snap[g["groupId"]] = str(a["transcript"])
    return snap


def _harden_exam(
    exam: dict[str, Any],
    exam_num: int,
) -> tuple[int, int]:
    """Harden P2/P5 banks, scrub clichés, and ensure explicit docType on P6/P7."""
    cliches_fixed = 0
    docs_tagged = 0

    # 1. Replace P2 in exam_02 and exam_03 with fresh non-duplicate indirect/trap questions
    p2_bank = EXAM2_P2 if exam_num == 2 else EXAM3_P2 if exam_num == 3 else None
    p2_qs = [q for q in exam["listening"]["questions"] if q.get("part") == 2]
    if p2_bank is not None:
        for i, q in enumerate(p2_qs):
            prompt, raw_choices, raw_correct, _is_ind, theme, expl = p2_bank[i]
            choices, new_correct = _rotate_to_target(raw_choices, raw_correct, TARGET_P2_LETTERS[i])
            q["choices"] = choices
            q["correctIndex"] = new_correct
            q["theme"] = theme
            q["explanationFr"] = expl
            q.setdefault("audio", {})
            q["audio"]["transcript"] = _format_p2_transcript(prompt, choices)
            q["audio"]["audioUrl"] = f"/audio/{q['id']}.mp3"
            q["audio"]["mp3Url"] = f"/audio/{q['id']}.mp3"

    # 2. Replace P5 in exam_02 and exam_03 with fresh hardened ETS questions
    p5_bank = EXAM2_P5 if exam_num == 2 else EXAM3_P5 if exam_num == 3 else None
    p5_qs = [q for q in exam["reading"]["questions"] if q.get("part") == 5]
    if p5_bank is not None:
        for i, q in enumerate(p5_qs):
            entry = p5_bank[i]
            if len(entry) == 6:
                prompt, raw_choices, raw_correct, tag, theme, expl = entry
            else:
                prompt, raw_choices, raw_correct, tag, expl = entry
                theme = q.get("theme", "general-business")
            choices, new_correct = _rotate_to_target(raw_choices, raw_correct, TARGET_P5_LETTERS[i])
            q["prompt"] = prompt
            q["choices"] = choices
            q["correctIndex"] = new_correct
            q["grammarTag"] = tag
            q["theme"] = theme
            q["explanationFr"] = expl

    # 3. Scrub AI clichés everywhere and assign explicit docType on every P6/P7 document
    for sec_key in ("listening", "reading"):
        sec = exam[sec_key]
        for q in sec.get("questions", []):
            for field in ("prompt", "explanationFr"):
                if isinstance(q.get(field), str):
                    cleaned, n = _scrub_cliches(q[field])
                    q[field] = cleaned
                    cliches_fixed += n
            a = q.get("audio")
            if isinstance(a, dict) and isinstance(a.get("transcript"), str):
                cleaned, n = _scrub_cliches(a["transcript"])
                a["transcript"] = cleaned
                cliches_fixed += n
        for g in sec.get("groups", []):
            a = g.get("audio")
            if isinstance(a, dict) and isinstance(a.get("transcript"), str):
                cleaned, n = _scrub_cliches(a["transcript"])
                a["transcript"] = cleaned
                cliches_fixed += n
            for doc in g.get("documents", []):
                dt = _map_doc_type(doc)
                if doc.get("docType") != dt:
                    doc["docType"] = dt
                    docs_tagged += 1
                if isinstance(doc.get("content"), str):
                    cleaned, n = _scrub_cliches(doc["content"])
                    doc["content"] = cleaned
                    cliches_fixed += n
            for q in g.get("questions", []):
                for field in ("prompt", "explanationFr"):
                    if isinstance(q.get(field), str):
                        cleaned, n = _scrub_cliches(q[field])
                        q[field] = cleaned
                        cliches_fixed += n

    return cliches_fixed, docs_tagged


def _harden_interactive(data: dict[str, Any]) -> tuple[int, list[str]]:
    exercises = data.get("exercises", [])
    cliches_fixed = 0
    changed_audio_ids: list[str] = []

    conv_idx = 0
    for ex in exercises:
        for field in ("promptFr", "explanationFr", "incomingText", "sentence", "statement"):
            if isinstance(ex.get(field), str):
                cleaned, n = _scrub_cliches(ex[field])
                if n > 0:
                    if field in ("incomingText", "sentence", "statement") and ex.get("id"):
                        changed_audio_ids.append(ex["id"])
                    ex[field] = cleaned
                    cliches_fixed += n

        if ex.get("exerciseType") == "complete-conversation" and conv_idx < len(INTERACTIVE_CONV_HARDENED):
            upd = INTERACTIVE_CONV_HARDENED[conv_idx]
            old_txt = ex.get("incomingText")
            ex["incomingText"] = upd["incomingText"]
            ex["choices"] = upd["choices"]
            ex["correctIndex"] = upd["correctIndex"]
            ex["explanationFr"] = upd["explanationFr"]
            if old_txt != upd["incomingText"] and ex.get("id"):
                changed_audio_ids.append(ex["id"])
            conv_idx += 1

    return cliches_fixed, changed_audio_ids


def _audit_all(exams: dict[str, dict[str, Any]], interactive: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    seen_p2_prompts: dict[str, str] = {}
    seen_p5_prompts: dict[str, str] = {}
    expected_counts = {1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54}

    for name, ex in exams.items():
        counts: Counter[int] = Counter()
        p2_dist: Counter[int] = Counter()
        p5_dist: Counter[int] = Counter()
        doc_types: Counter[str] = Counter()
        multi_p7 = 0

        for sec_key in ("listening", "reading"):
            sec = ex[sec_key]
            for q in sec.get("questions", []):
                p = q.get("part")
                counts[p] += 1
                choices = q.get("choices", [])
                if p == 2:
                    if len(choices) != 3:
                        errors.append(f"{name}/{q['id']}: P2 must have 3 choices")
                    p2_dist[q["correctIndex"]] += 1
                    prompt_line = str(q.get("audio", {}).get("transcript", "")).splitlines()[0].strip()
                    if prompt_line in seen_p2_prompts:
                        errors.append(f"{name}/{q['id']}: duplicate P2 prompt with {seen_p2_prompts[prompt_line]}")
                    seen_p2_prompts[prompt_line] = f"{name}/{q['id']}"
                elif p == 5:
                    if len(choices) != 4:
                        errors.append(f"{name}/{q['id']}: P5 must have 4 choices")
                    if q.get("grammarTag") not in VALID_GRAMMAR_TAGS:
                        errors.append(f"{name}/{q['id']}: invalid grammarTag {q.get('grammarTag')}")
                    p5_dist[q["correctIndex"]] += 1
                    pr = str(q.get("prompt", "")).strip()
                    if pr in seen_p5_prompts:
                        errors.append(f"{name}/{q['id']}: duplicate P5 prompt with {seen_p5_prompts[pr]}")
                    seen_p5_prompts[pr] = f"{name}/{q['id']}"

            for g in sec.get("groups", []):
                gp = g.get("part")
                docs = g.get("documents", [])
                if gp == 7 and len(docs) >= 2:
                    multi_p7 += 1
                if gp in (6, 7):
                    for d in docs:
                        dt = d.get("docType")
                        if dt not in VALID_DOC_TYPES:
                            errors.append(f"{name}/{g['groupId']}/{d.get('id')}: invalid docType {dt!r}")
                        doc_types[str(dt)] += 1
                for q in g.get("questions", []):
                    counts[q.get("part")] += 1
                    if q.get("part") == 6 and q.get("grammarTag") not in VALID_GRAMMAR_TAGS:
                        errors.append(f"{name}/{q['id']}: invalid P6 grammarTag {q.get('grammarTag')}")

        if dict(counts) != expected_counts:
            errors.append(f"{name}: bad part counts {dict(counts)} != {expected_counts}")
        if multi_p7 < 2:
            errors.append(f"{name}: expected >=2 P7 multi-passage groups, got {multi_p7}")
        for dt in VALID_DOC_TYPES:
            if doc_types[dt] == 0:
                errors.append(f"{name}: missing docType '{dt}' in P6/P7")
        for letter, cnt in p5_dist.items():
            pct = cnt / 30.0
            if not (0.20 <= pct <= 0.30):
                errors.append(f"{name}: P5 letter {letter} out of 20-30% range ({cnt}/30 = {pct:.1%})")
        print(
            f"AUDIT {name}: P2_dist={dict(sorted(p2_dist.items()))} "
            f"P5_dist={dict(sorted(p5_dist.items()))} "
            f"P7_multi={multi_p7} docTypes={dict(sorted(doc_types.items()))}"
        )

    exercises = interactive.get("exercises", [])
    print(f"AUDIT interactive: {len(exercises)} exercises checked.")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit and harden ETS TOEIC content.")
    parser.add_argument("--audit-only", action="store_true", help="Only run audit checks without modifying files.")
    parser.add_argument("--prune-stale-audio", action="store_true", help="Delete MP3 files whose transcript changed so generate_audio.py regenerates only those.")
    args = parser.parse_args()

    exam_files = [EXAMS_DIR / f"exam_0{i}.json" for i in (1, 2, 3)]
    exams: dict[str, dict[str, Any]] = {
        p.name: json.loads(p.read_text(encoding="utf-8")) for p in exam_files
    }
    interactive = json.loads(EXERCISES_PATH.read_text(encoding="utf-8"))

    stale_ids: list[str] = []
    if not args.audit_only:
        total_cliches = 0
        total_tagged = 0
        for idx, p in enumerate(exam_files, start=1):
            before = _snapshot_transcripts(exams[p.name])
            c_fixed, d_tagged = _harden_exam(exams[p.name], idx)
            after = _snapshot_transcripts(exams[p.name])
            changed = [k for k, v in after.items() if before.get(k) != v]
            stale_ids.extend(changed)
            total_cliches += c_fixed
            total_tagged += d_tagged
            p.write_text(json.dumps(exams[p.name], ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"HARDENED {p.name}: cliches_fixed={c_fixed}, docs_tagged={d_tagged}, changed_audio={len(changed)}")

        i_cliches, i_changed = _harden_interactive(interactive)
        total_cliches += i_cliches
        stale_ids.extend(i_changed)
        EXERCISES_PATH.write_text(json.dumps(interactive, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"HARDENED exercises.json: cliches_fixed={i_cliches}, changed_audio={len(i_changed)}")

        if args.prune_stale_audio and stale_ids:
            pruned = 0
            for sid in sorted(set(stale_ids)):
                mp3 = AUDIO_DIR / f"{sid}.mp3"
                if mp3.exists():
                    mp3.unlink()
                    pruned += 1
            print(f"PRUNED {pruned} stale MP3 files (out of {len(set(stale_ids))} changed transcripts).")

    errors = _audit_all(exams, interactive)
    if errors:
        print("AUDIT FAILED:")
        for e in errors:
            print(" -", e)
        return 1

    print("AUDIT PASSED: 0 errors.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
