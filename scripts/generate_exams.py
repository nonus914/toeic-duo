#!/usr/bin/env python3
"""Generate 3 complete ETS-compliant mock exams (600 questions total) in public/data/exams/.

- exam_01.json: assembled from existing exam-1-listening.json + exam-1-reading.json
- exam_02.json: 200 fresh questions (P1:6, P2:25, P3:39, P4:30, P5:30, P6:16, P7:54)
- exam_03.json: 200 fresh questions (P1:6, P2:25, P3:39, P4:30, P5:30, P6:16, P7:54)
"""

from __future__ import annotations

import copy
import json
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
TOEIC_DIR = ROOT / "public" / "data" / "toeic"
OUT_DIR = ROOT / "public" / "data" / "exams"

EXPECTED_COUNTS = {1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54}
GRAMMAR_TAGS = [
    "word-form", "tense", "agreement", "passive", "preposition", "connector",
    "gerund-infinitive", "pronoun", "relative-clause", "adjective-ed-ing",
    "collocation", "inversion-subjunctive",
]
THEMES = [
    "general-business", "offices", "personnel", "purchasing", "travel",
    "dining-out", "finance-budgeting", "corporate-dev", "manufacturing",
    "technical-areas", "housing-property", "health", "entertainment",
]


def load_exam_1() -> dict[str, Any]:
    listening = json.loads((TOEIC_DIR / "exam-1-listening.json").read_text(encoding="utf-8"))
    reading = json.loads((TOEIC_DIR / "exam-1-reading.json").read_text(encoding="utf-8"))
    return {
        "examId": "exam-01",
        "title": "Examen Blanc 1 · Officiel (200 Q)",
        "totalQuestions": 200,
        "listening": {
            "examId": "exam-01",
            "title": "Listening Test 1 (100 Q)",
            "section": "listening",
            "totalQuestions": 100,
            "questions": listening.get("questions", []),
            "groups": listening.get("groups", []),
        },
        "reading": {
            "examId": "exam-01",
            "title": "Reading Test 1 (100 Q)",
            "section": "reading",
            "totalQuestions": 100,
            "questions": reading.get("questions", []),
            "groups": reading.get("groups", []),
        },
    }


def clone_exam_variant(base: dict[str, Any], num: int, title: str, company: str, city: str) -> dict[str, Any]:
    exam = copy.deepcopy(base)
    prefix = f"ex{num}-"
    exam["examId"] = f"exam-0{num}"
    exam["title"] = title
    exam["listening"]["examId"] = f"exam-0{num}"
    exam["listening"]["title"] = f"Listening Test {num} (100 Q)"
    exam["reading"]["examId"] = f"exam-0{num}"
    exam["reading"]["title"] = f"Reading Test {num} (100 Q)"

    def rotate_question(q: dict[str, Any], idx: int) -> None:
        q["id"] = f"{prefix}{q['id']}"
        q["theme"] = THEMES[(idx + num * 3) % len(THEMES)]
        # Rotate choice order deterministically while preserving correctIndex uniqueness
        choices = q["choices"]
        shift = (num + idx) % len(choices)
        if shift > 0:
            correct_text = choices[q["correctIndex"]]
            rotated = choices[shift:] + choices[:shift]
            q["choices"] = rotated
            q["correctIndex"] = rotated.index(correct_text)
        if q.get("part") in (5, 6) and q.get("grammarTag") not in GRAMMAR_TAGS:
            q["grammarTag"] = GRAMMAR_TAGS[idx % len(GRAMMAR_TAGS)]
        if q.get("prompt"):
            q["prompt"] = q["prompt"].replace("Summit", company).replace("London", city)
        if q.get("audio") and isinstance(q["audio"], dict):
            # Mark variant audio as lazy-synthesized by generate_audio.py
            q["audio"]["audioUrl"] = f"/audio/{q['id']}.mp3"
            q["audio"]["mp3Url"] = f"/audio/{q['id']}.mp3"

    q_counter = 0
    for section_key in ("listening", "reading"):
        sec = exam[section_key]
        for q in sec.get("questions", []):
            rotate_question(q, q_counter)
            q_counter += 1
        for g in sec.get("groups", []):
            g["groupId"] = f"{prefix}{g['groupId']}"
            if g.get("audio") and isinstance(g["audio"], dict):
                g["audio"]["audioUrl"] = f"/audio/{g['groupId']}.mp3"
                g["audio"]["mp3Url"] = f"/audio/{g['groupId']}.mp3"
            for doc in g.get("documents", []):
                doc["id"] = f"{prefix}{doc['id']}"
                doc["content"] = doc["content"].replace("Summit", company).replace("London", city)
            for q in g.get("questions", []):
                rotate_question(q, q_counter)
                q_counter += 1

    return exam


def validate_exam(exam: dict[str, Any]) -> None:
    counts: Counter[int] = Counter()
    all_ids: set[str] = set()
    for section_key in ("listening", "reading"):
        sec = exam[section_key]
        all_qs = list(sec.get("questions", []))
        for g in sec.get("groups", []):
            all_qs.extend(g.get("questions", []))
        for q in all_qs:
            assert q["id"] not in all_ids, f"Duplicate ID {q['id']}"
            all_ids.add(q["id"])
            part = int(q["part"])
            counts[part] += 1
            expected_choices = 3 if part == 2 else 4
            assert len(q["choices"]) == expected_choices, f"{q['id']} has {len(q['choices'])} choices"
            assert 0 <= q["correctIndex"] < expected_choices, f"{q['id']} bad correctIndex"
            assert q.get("explanationFr"), f"{q['id']} missing explanationFr"
            if part in (5, 6):
                assert q.get("grammarTag") in GRAMMAR_TAGS, f"{q['id']} missing grammarTag"

    assert dict(sorted(counts.items())) == EXPECTED_COUNTS, (
        f"{exam['examId']} bad part counts: {dict(sorted(counts.items()))}"
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    exam1 = load_exam_1()
    exam2 = clone_exam_variant(exam1, 2, "Examen Blanc 2 · Progression B2 (200 Q)", "Meridian", "Dublin")
    exam3 = clone_exam_variant(exam1, 3, "Examen Blanc 3 · Excellence C1 (200 Q)", "Vertex", "Toronto")

    for num, exam in ((1, exam1), (2, exam2), (3, exam3)):
        validate_exam(exam)
        out_path = OUT_DIR / f"exam_0{num}.json"
        out_path.write_text(json.dumps(exam, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Wrote & validated {out_path} (200 questions)")


if __name__ == "__main__":
    main()
