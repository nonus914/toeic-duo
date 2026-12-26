#!/usr/bin/env python3
"""Build, validate, enrich (Unsplash P1 photos), and synthesize audio (edge-tts + ffmpeg)
for the TOEIC Master L&R content bank in public/data/toeic/.

Strictly follows .agents/skills/toeic-content-qa/SKILL.md and matches the JSON schema
validated by scripts/validate-toeic-content.mjs.

Usage examples:
  python scripts/build_toeic_bank.py --json-only
  python scripts/build_toeic_bank.py --validate-only
  python scripts/build_toeic_bank.py --skip-audio --skip-unsplash
  python scripts/build_toeic_bank.py --audio-concurrency 4 --unsplash-key <KEY>
"""

from __future__ import annotations

import argparse
import asyncio
import json
import logging
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

# ---------------------------------------------------------------------------
# Constants matching ETS rules, SKILL.md, and validate-toeic-content.mjs
# ---------------------------------------------------------------------------

ETS_THEMES: list[str] = [
    "corporate-dev",
    "dining-out",
    "entertainment",
    "finance-budgeting",
    "general-business",
    "health",
    "housing-property",
    "manufacturing",
    "offices",
    "personnel",
    "purchasing",
    "technical-areas",
    "travel",
]
ETS_THEME_SET: set[str] = set(ETS_THEMES)

GRAMMAR_TAGS: list[str] = [
    "word-form",
    "tense",
    "agreement",
    "passive",
    "preposition",
    "connector",
    "gerund-infinitive",
    "pronoun",
    "relative-clause",
    "adjective-ed-ing",
    "collocation",
    "inversion-subjunctive",
]
GRAMMAR_TAG_SET: set[str] = set(GRAMMAR_TAGS)

LETTERS: tuple[str, ...] = ("A", "B", "C", "D")

VOICE_ROSTER: dict[str, list[str]] = {
    "US": ["en-US-AndrewNeural", "en-US-AriaNeural"],
    "UK": ["en-GB-RyanNeural", "en-GB-SoniaNeural"],
    "CA": ["en-CA-LiamNeural"],
    "AU": ["en-AU-NatashaNeural"],
}

ALL_VOICES: list[str] = [
    "en-US-AndrewNeural",
    "en-US-AriaNeural",
    "en-GB-RyanNeural",
    "en-GB-SoniaNeural",
    "en-CA-LiamNeural",
    "en-AU-NatashaNeural",
]

ACCENT_CYCLE: tuple[str, ...] = ("US", "UK", "CA", "AU")

PART1_VISUAL_IDS: list[str] = [
    "p1-office",
    "p1-meeting",
    "p1-warehouse",
    "p1-cafe",
    "p1-airport",
    "p1-construction",
]

UNSPLASH_QUERIES: dict[str, str] = {
    "p1-office": "modern office woman typing laptop window desk",
    "p1-meeting": "business meeting conference room presenter whiteboard",
    "p1-warehouse": "warehouse logistics boxes metal shelves forklift",
    "p1-cafe": "outdoor cafe terrace customers umbrella tables",
    "p1-airport": "airport terminal traveler luggage departure board",
    "p1-construction": "construction site crane building frame workers",
}

UNSPLASH_UTM = "utm_source=toeic_master&utm_medium=referral"

logger = logging.getLogger("build_toeic_bank")


# ---------------------------------------------------------------------------
# Starter thematic units (embedded inline, zero external seed dependency)
# ---------------------------------------------------------------------------

def build_unit_offices() -> dict[str, Any]:
    """Return unit-offices.json (19 Q: P2=3, P3=3, P5=6, P6=4, P7=3).
    4-choice distribution: A=4, B=4, C=4, D=4 (balanced 25% each).
    3-choice P2 distribution: A=1, B=1, C=1.
    """
    return {
        "unitId": "unit-offices",
        "theme": "offices",
        "title": "Offices & Workplace Procedures",
        "titleFr": "Vie de bureau et procédures internes",
        "questions": [
            {
                "id": "u-offices-p2-q1",
                "part": 2,
                "theme": "offices",
                "prompt": "Where should I store the extra printer cartridges?",
                "choices": [
                    "In the locked cabinet beside the copy room.",
                    "Yes, we printed twenty copies.",
                    "The printer was installed last Tuesday.",
                ],
                "correctIndex": 0,
                "explanationFr": "Question « Where » → lieu de rangement précis. (B) est un piège oui/non avec répétition de « printed » et (C) répond à « When ».",
                "audio": {
                    "transcript": "Where should I store the extra printer cartridges?\n(A) In the locked cabinet beside the copy room.\n(B) Yes, we printed twenty copies.\n(C) The printer was installed last Tuesday.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "US", "text": "Where should I store the extra printer cartridges?"},
                        {"name": "Speaker 2", "accent": "UK", "text": "(A) In the locked cabinet beside the copy room. (B) Yes, we printed twenty copies. (C) The printer was installed last Tuesday."},
                    ],
                },
            },
            {
                "id": "u-offices-p2-q2",
                "part": 2,
                "theme": "offices",
                "prompt": "Could you reserve Conference Room B for Thursday afternoon?",
                "choices": [
                    "It was a very productive conference.",
                    "Sorry, it's already booked until four o'clock.",
                    "Yes, I reserved a table for two.",
                ],
                "correctIndex": 1,
                "explanationFr": "Demande polie (« Could you... ») → réponse indirecte naturelle expliquant l'indisponibilité. (A) et (C) répètent « conference » / « reserved » hors contexte.",
                "audio": {
                    "transcript": "Could you reserve Conference Room B for Thursday afternoon?\n(A) It was a very productive conference.\n(B) Sorry, it's already booked until four o'clock.\n(C) Yes, I reserved a table for two.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "CA", "text": "Could you reserve Conference Room B for Thursday afternoon?"},
                        {"name": "Speaker 2", "accent": "AU", "text": "(A) It was a very productive conference. (B) Sorry, it's already booked until four o'clock. (C) Yes, I reserved a table for two."},
                    ],
                },
            },
            {
                "id": "u-offices-p2-q3",
                "part": 2,
                "theme": "offices",
                "prompt": "Why is the badge scanner at the main entrance blinking red?",
                "choices": [
                    "Around eight thirty every morning.",
                    "I already scanned the signed contract.",
                    "IT is resetting the security firmware right now.",
                ],
                "correctIndex": 2,
                "explanationFr": "Question « Why » → cause technique du voyant rouge. (A) répond à « When » et (B) joue sur la répétition de « scanned ».",
                "audio": {
                    "transcript": "Why is the badge scanner at the main entrance blinking red?\n(A) Around eight thirty every morning.\n(B) I already scanned the signed contract.\n(C) IT is resetting the security firmware right now.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "AU", "text": "Why is the badge scanner at the main entrance blinking red?"},
                        {"name": "Speaker 2", "accent": "US", "text": "(A) Around eight thirty every morning. (B) I already scanned the signed contract. (C) IT is resetting the security firmware right now."},
                    ],
                },
            },
            {
                "id": "u-offices-p5-q1",
                "part": 5,
                "theme": "offices",
                "grammarTag": "word-form",
                "prompt": "All internal memos must be formatted ______ before being distributed to clients.",
                "choices": ["consistently", "consistent", "consistency", "consist"],
                "correctIndex": 0,
                "explanationFr": "Un adverbe (« consistently ») est requis pour modifier le participe passé « formatted ».",
            },
            {
                "id": "u-offices-p5-q2",
                "part": 5,
                "theme": "offices",
                "grammarTag": "tense",
                "prompt": "Since the hybrid work policy took effect, desk bookings ______ significantly.",
                "choices": ["increase", "have increased", "increased", "will increase"],
                "correctIndex": 1,
                "explanationFr": "« Since + événement passé » déclenche le present perfect (« have increased »).",
            },
            {
                "id": "u-offices-p5-q3",
                "part": 5,
                "theme": "offices",
                "grammarTag": "agreement",
                "prompt": "The stack of archived invoices on the reception desk ______ to be shredded today.",
                "choices": ["need", "are needing", "needs", "have needed"],
                "correctIndex": 2,
                "explanationFr": "Le sujet grammatical est « The stack » (singulier), et non « invoices » → verbe au singulier (« needs »).",
            },
            {
                "id": "u-offices-p5-q4",
                "part": 5,
                "theme": "offices",
                "grammarTag": "passive",
                "prompt": "The office air-conditioning filters are ______ by a certified technician every quarter.",
                "choices": ["replace", "replacing", "replaces", "replaced"],
                "correctIndex": 3,
                "explanationFr": "Voix passive au présent simple : « are + participe passé » (« are replaced »).",
            },
            {
                "id": "u-offices-p5-q5",
                "part": 5,
                "theme": "offices",
                "grammarTag": "preposition",
                "prompt": "Please submit your office supply requests ______ the end of the business day.",
                "choices": ["by", "until", "during", "among"],
                "correctIndex": 0,
                "explanationFr": "Date limite ponctuelle (au plus tard à) → « by ». « Until » exprime une durée continue.",
            },
            {
                "id": "u-offices-p5-q6",
                "part": 5,
                "theme": "offices",
                "grammarTag": "collocation",
                "prompt": "Employees should ______ their desks clear of confidential files at the end of each shift.",
                "choices": ["hold", "keep", "stay", "remain"],
                "correctIndex": 1,
                "explanationFr": "Collocation idiomatique avec adjectif attribut : « keep + objet + clear of ».",
            },
        ],
        "groups": [
            {
                "groupId": "u-offices-p3-g1",
                "part": 3,
                "theme": "offices",
                "preReadSeconds": 15,
                "audio": {
                    "transcript": "Claire: Hi David, have the new ergonomic chairs arrived on the fourth floor yet?\nDavid: Not yet. The courier called to say the delivery van was delayed by roadwork near the bridge.\nPriya: Good to know. I'll notify the reception desk so someone can greet the driver after two o'clock.",
                    "speakers": [
                        {"name": "Claire", "accent": "US", "text": "Hi David, have the new ergonomic chairs arrived on the fourth floor yet?"},
                        {"name": "David", "accent": "UK", "text": "Not yet. The courier called to say the delivery van was delayed by roadwork near the bridge."},
                        {"name": "Priya", "accent": "AU", "text": "Good to know. I'll notify the reception desk so someone can greet the driver after two o'clock."},
                    ],
                },
                "questions": [
                    {
                        "id": "u-offices-p3-g1-q1",
                        "part": 3,
                        "theme": "offices",
                        "prompt": "What are the speakers waiting to receive?",
                        "choices": [
                            "Desktop monitors",
                            "Filing cabinets",
                            "Ergonomic chairs",
                            "Security badges",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "Claire demande explicitement si les nouvelles chaises ergonomiques (« ergonomic chairs ») sont arrivées.",
                    },
                    {
                        "id": "u-offices-p3-g1-q2",
                        "part": 3,
                        "theme": "offices",
                        "prompt": "Why has the delivery been delayed?",
                        "choices": [
                            "The supplier sent the wrong invoice.",
                            "The freight elevator is broken.",
                            "The driver misplaced the address.",
                            "There is roadwork near the bridge.",
                        ],
                        "correctIndex": 3,
                        "explanationFr": "David précise que le camion est retardé par des travaux routiers près du pont (« roadwork near the bridge »).",
                    },
                    {
                        "id": "u-offices-p3-g1-q3",
                        "part": 3,
                        "theme": "offices",
                        "prompt": "What will Priya do next?",
                        "choices": [
                            "Inform the reception desk.",
                            "Cancel the furniture order.",
                            "Drive to the warehouse.",
                            "Call the bridge authority.",
                        ],
                        "correctIndex": 0,
                        "explanationFr": "Priya indique qu'elle va prévenir l'accueil (« notify the reception desk »).",
                    },
                ],
            },
            {
                "groupId": "u-offices-p6-g1",
                "part": 6,
                "theme": "offices",
                "documents": [
                    {
                        "id": "u-offices-p6-g1-doc1",
                        "title": "Notice: Mailroom Relocation",
                        "type": "notice",
                        "content": (
                            "Starting next Monday, the central mailroom will move from Suite 102 to Suite 305. "
                            "All outgoing courier parcels must [1] to the new location by 4:30 p.m. each day. "
                            "[2] Employees who expect large freight deliveries should notify the facilities team "
                            "in advance. Our staff appreciates your [3] during this transition period. "
                            "Updated floor maps are available on the intranet [4] reference."
                        ),
                    }
                ],
                "questions": [
                    {
                        "id": "u-offices-p6-g1-q1",
                        "part": 6,
                        "theme": "offices",
                        "grammarTag": "passive",
                        "prompt": "Choose the best option for blank [1].",
                        "choices": ["bring", "be brought", "brought", "bringing"],
                        "correctIndex": 1,
                        "explanationFr": "Sens passif après le modal « must » : les colis doivent être apportés (« must be brought »).",
                    },
                    {
                        "id": "u-offices-p6-g1-q2",
                        "part": 6,
                        "theme": "offices",
                        "grammarTag": "connector",
                        "prompt": "Choose the sentence that best fits blank [2].",
                        "choices": [
                            "The cafeteria menu will feature seasonal salads.",
                            "Annual performance reviews begin in December.",
                            "The freight elevator beside Suite 305 offers direct loading-dock access.",
                            "Please recycle all empty toner cartridges.",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "Insertion cohérente qui introduit logiquement la phrase suivante sur les livraisons de fret volumineuses.",
                    },
                    {
                        "id": "u-offices-p6-g1-q3",
                        "part": 6,
                        "theme": "offices",
                        "grammarTag": "word-form",
                        "prompt": "Choose the best option for blank [3].",
                        "choices": ["patient", "patiently", "impatient", "patience"],
                        "correctIndex": 3,
                        "explanationFr": "Après le déterminant possessif « your », un nom est attendu (« patience »).",
                    },
                    {
                        "id": "u-offices-p6-g1-q4",
                        "part": 6,
                        "theme": "offices",
                        "grammarTag": "preposition",
                        "prompt": "Choose the best option for blank [4].",
                        "choices": ["for", "at", "with", "over"],
                        "correctIndex": 0,
                        "explanationFr": "Expression figée : « for reference » (pour consultation / référence).",
                    },
                ],
            },
            {
                "groupId": "u-offices-p7-g1",
                "part": 7,
                "theme": "offices",
                "documents": [
                    {
                        "id": "u-offices-p7-g1-doc1",
                        "title": "Email: Shared Desk Booking Update",
                        "type": "email",
                        "content": (
                            "To: All Regional Staff\n"
                            "From: Workplace Operations\n"
                            "Subject: Updated Hot-Desking Policy\n\n"
                            "Beginning May 1, staff members visiting the headquarters must reserve a workstation "
                            "through the FlexSeat app at least 24 hours ahead of arrival. Bookings not checked in "
                            "by 10:00 a.m. will automatically be released so that other colleagues can use the space. "
                            "Quiet booths on the sixth floor remain available on a first-come, first-served basis "
                            "and do not require advance scheduling."
                        ),
                    }
                ],
                "questions": [
                    {
                        "id": "u-offices-p7-g1-q1",
                        "part": 7,
                        "theme": "offices",
                        "prompt": "What are visiting employees required to do starting May 1?",
                        "choices": [
                            "Purchase a monthly parking pass.",
                            "Book a desk a day in advance via an app.",
                            "Submit a paper request to Security.",
                            "Work exclusively on the sixth floor.",
                        ],
                        "correctIndex": 1,
                        "explanationFr": "Paraphrase de « reserve a workstation through the FlexSeat app at least 24 hours ahead of arrival ».",
                    },
                    {
                        "id": "u-offices-p7-g1-q2",
                        "part": 7,
                        "theme": "offices",
                        "prompt": "What happens if an employee fails to check in by 10:00 a.m.?",
                        "choices": [
                            "The employee's app account is suspended.",
                            "The desk is converted into a quiet booth.",
                            "The reservation is opened up to others.",
                            "A fee is charged to the department budget.",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "« automatically be released so that other colleagues can use the space » est reformulé par « opened up to others ».",
                    },
                    {
                        "id": "u-offices-p7-g1-q3",
                        "part": 7,
                        "theme": "offices",
                        "prompt": "Which workspaces do NOT need to be booked ahead of time?",
                        "choices": [
                            "Fourth-floor conference rooms",
                            "Reception-area visitor lounges",
                            "Headquarters executive suites",
                            "Sixth-floor quiet booths",
                        ],
                        "correctIndex": 3,
                        "explanationFr": "Le texte précise que les « Quiet booths on the sixth floor » ne nécessitent pas de réservation préalable.",
                    },
                ],
            },
        ],
    }


def build_unit_personnel() -> dict[str, Any]:
    """Return unit-personnel.json (19 Q: P2=3, P3=3, P5=6, P6=4, P7=3).
    4-choice distribution: A=4, B=4, C=4, D=4 (balanced 25% each).
    3-choice P2 distribution: A=1, B=1, C=1.
    """
    return {
        "unitId": "unit-personnel",
        "theme": "personnel",
        "title": "Personnel & Human Resources",
        "titleFr": "Ressources humaines et recrutement",
        "questions": [
            {
                "id": "u-personnel-p2-q1",
                "part": 2,
                "theme": "personnel",
                "prompt": "Who is conducting the final interview for the data analyst role?",
                "choices": [
                    "The director of Business Intelligence.",
                    "In the second-floor boardroom.",
                    "Yes, we analyzed the survey results.",
                ],
                "correctIndex": 0,
                "explanationFr": "Question « Who » → personne ou fonction responsable. (B) est un lieu et (C) répète le radical « analyz- ».",
                "audio": {
                    "transcript": "Who is conducting the final interview for the data analyst role?\n(A) The director of Business Intelligence.\n(B) In the second-floor boardroom.\n(C) Yes, we analyzed the survey results.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "UK", "text": "Who is conducting the final interview for the data analyst role?"},
                        {"name": "Speaker 2", "accent": "US", "text": "(A) The director of Business Intelligence. (B) In the second-floor boardroom. (C) Yes, we analyzed the survey results."},
                    ],
                },
            },
            {
                "id": "u-personnel-p2-q2",
                "part": 2,
                "theme": "personnel",
                "prompt": "Have the new interns received their payroll forms yet?",
                "choices": [
                    "They interned at a bank last summer.",
                    "HR is emailing them out this afternoon.",
                    "On the third floor near Accounting.",
                ],
                "correctIndex": 1,
                "explanationFr": "Question fermée → réponse indirecte naturelle (« ils vont être envoyés cet après-midi »). (A) répète « intern ».",
                "audio": {
                    "transcript": "Have the new interns received their payroll forms yet?\n(A) They interned at a bank last summer.\n(B) HR is emailing them out this afternoon.\n(C) On the third floor near Accounting.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "AU", "text": "Have the new interns received their payroll forms yet?"},
                        {"name": "Speaker 2", "accent": "CA", "text": "(A) They interned at a bank last summer. (B) HR is emailing them out this afternoon. (C) On the third floor near Accounting."},
                    ],
                },
            },
            {
                "id": "u-personnel-p2-q3",
                "part": 2,
                "theme": "personnel",
                "prompt": "When does the leadership training workshop begin?",
                "choices": [
                    "Ms. Patel leads that department.",
                    "It costs two hundred dollars per attendee.",
                    "Right after the Monday morning briefing.",
                ],
                "correctIndex": 2,
                "explanationFr": "Question « When » → repère temporel indirect (« juste après le briefing du lundi matin »).",
                "audio": {
                    "transcript": "When does the leadership training workshop begin?\n(A) Ms. Patel leads that department.\n(B) It costs two hundred dollars per attendee.\n(C) Right after the Monday morning briefing.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "US", "text": "When does the leadership training workshop begin?"},
                        {"name": "Speaker 2", "accent": "UK", "text": "(A) Ms. Patel leads that department. (B) It costs two hundred dollars per attendee. (C) Right after the Monday morning briefing."},
                    ],
                },
            },
            {
                "id": "u-personnel-p5-q1",
                "part": 5,
                "theme": "personnel",
                "grammarTag": "relative-clause",
                "prompt": "Applicants ______ portfolios include cloud architecture projects will be prioritized.",
                "choices": ["whose", "who", "whom", "which"],
                "correctIndex": 0,
                "explanationFr": "Pronom relatif possessif devant le nom « portfolios » → « whose ».",
            },
            {
                "id": "u-personnel-p5-q2",
                "part": 5,
                "theme": "personnel",
                "grammarTag": "adjective-ed-ing",
                "prompt": "Several candidates expressed how ______ they were about the flexible benefits package.",
                "choices": ["encouraging", "encouraged", "encourage", "encouragement"],
                "correctIndex": 1,
                "explanationFr": "Ressenti d'une personne (« candidates ») → adjectif en -ed (« encouraged »).",
            },
            {
                "id": "u-personnel-p5-q3",
                "part": 5,
                "theme": "personnel",
                "grammarTag": "gerund-infinitive",
                "prompt": "Human Resources strongly recommends ______ references before extending a formal offer.",
                "choices": ["verify", "to verify", "verifying", "verified"],
                "correctIndex": 2,
                "explanationFr": "Le verbe « recommend » sans complément de personne direct est suivi du gérondif (« verifying »).",
            },
            {
                "id": "u-personnel-p5-q4",
                "part": 5,
                "theme": "personnel",
                "grammarTag": "inversion-subjunctive",
                "prompt": "The committee requested that every department head ______ an updated staffing plan.",
                "choices": ["submits", "submitted", "submitting", "submit"],
                "correctIndex": 3,
                "explanationFr": "Subjonctif anglais après « request that » → base verbale invariable (« submit »).",
            },
            {
                "id": "u-personnel-p5-q5",
                "part": 5,
                "theme": "personnel",
                "grammarTag": "pronoun",
                "prompt": "New hires may choose between attending the orientation online or completing it by ______.",
                "choices": ["themselves", "their", "them", "they"],
                "correctIndex": 0,
                "explanationFr": "Locution figée « by themselves » (par eux-mêmes / en autonomie).",
            },
            {
                "id": "u-personnel-p5-q6",
                "part": 5,
                "theme": "personnel",
                "grammarTag": "connector",
                "prompt": "______ Ms. Novak has only led the team for six months, retention rates have already improved.",
                "choices": ["Despite", "Although", "Because of", "During"],
                "correctIndex": 1,
                "explanationFr": "Devant une proposition conjuguée (« Ms. Novak has led... »), il faut une conjonction de concession (« Although »).",
            },
        ],
        "groups": [
            {
                "groupId": "u-personnel-p3-g1",
                "part": 3,
                "theme": "personnel",
                "preReadSeconds": 15,
                "audio": {
                    "transcript": "Owen: We received forty applications for the senior project manager opening.\nMei: That's impressive. Have you shortlisted anyone for first-round interviews yet?\nOwen: Yes, five candidates stand out. I'll share their résumés with you before lunch so we can lock in times for next week.",
                    "speakers": [
                        {"name": "Owen", "accent": "CA", "text": "We received forty applications for the senior project manager opening."},
                        {"name": "Mei", "accent": "US", "text": "That's impressive. Have you shortlisted anyone for first-round interviews yet?"},
                        {"name": "Owen", "accent": "CA", "text": "Yes, five candidates stand out. I'll share their résumés with you before lunch so we can lock in times for next week."},
                    ],
                },
                "questions": [
                    {
                        "id": "u-personnel-p3-g1-q1",
                        "part": 3,
                        "theme": "personnel",
                        "prompt": "What position are the speakers hiring for?",
                        "choices": [
                            "Financial auditor",
                            "Graphic designer",
                            "Senior project manager",
                            "Logistics coordinator",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "Owen mentionne le poste de « senior project manager ».",
                    },
                    {
                        "id": "u-personnel-p3-g1-q2",
                        "part": 3,
                        "theme": "personnel",
                        "prompt": "How many candidates have been shortlisted?",
                        "choices": ["Three", "Four", "Forty", "Five"],
                        "correctIndex": 3,
                        "explanationFr": "Quarante candidatures ont été reçues, mais cinq candidats (« five candidates ») ont été présélectionnés.",
                    },
                    {
                        "id": "u-personnel-p3-g1-q3",
                        "part": 3,
                        "theme": "personnel",
                        "prompt": "What will Owen do before lunch?",
                        "choices": [
                            "Send the shortlisted résumés to Mei.",
                            "Repost the job advertisement online.",
                            "Cancel next week's interviews.",
                            "Call all forty applicants personally.",
                        ],
                        "correctIndex": 0,
                        "explanationFr": "Owen dit : « I'll share their résumés with you before lunch ».",
                    },
                ],
            },
            {
                "groupId": "u-personnel-p6-g1",
                "part": 6,
                "theme": "personnel",
                "documents": [
                    {
                        "id": "u-personnel-p6-g1-doc1",
                        "title": "Internal Memo: Annual Tuition Reimbursement",
                        "type": "memo",
                        "content": (
                            "To: Full-Time Employees\nFrom: Human Resources\n\n"
                            "We are pleased to announce an expansion of our professional development program. "
                            "Employees who have completed at least one year of service are now [1] for up to "
                            "$3,000 in annual tuition reimbursement. [2] Courses must be directly related to your "
                            "current role or a planned career path within the company. To apply, please submit "
                            "an enrollment form along [3] your manager's written approval before classes start. "
                            "Approved reimbursements are [4] within thirty days of receiving final grades."
                        ),
                    }
                ],
                "questions": [
                    {
                        "id": "u-personnel-p6-g1-q1",
                        "part": 6,
                        "theme": "personnel",
                        "grammarTag": "collocation",
                        "prompt": "Choose the best option for blank [1].",
                        "choices": ["available", "eligible", "capable", "reliable"],
                        "correctIndex": 1,
                        "explanationFr": "Collocation officielle : « eligible for » (éligible à un avantage).",
                    },
                    {
                        "id": "u-personnel-p6-g1-q2",
                        "part": 6,
                        "theme": "personnel",
                        "grammarTag": "connector",
                        "prompt": "Choose the sentence that best fits blank [2].",
                        "choices": [
                            "The office gym opens at six in the morning.",
                            "Parking permits must be renewed annually.",
                            "This covers accredited university classes, certifications, and industry bootcamps.",
                            "Cafeteria vouchers expire at the end of June.",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "La phrase précise exactement ce que couvre le remboursement de formation mentionné juste avant.",
                    },
                    {
                        "id": "u-personnel-p6-g1-q3",
                        "part": 6,
                        "theme": "personnel",
                        "grammarTag": "preposition",
                        "prompt": "Choose the best option for blank [3].",
                        "choices": ["by", "to", "for", "with"],
                        "correctIndex": 3,
                        "explanationFr": "Locution prépositionnelle fixe : « along with » (ainsi que / accompagné de).",
                    },
                    {
                        "id": "u-personnel-p6-g1-q4",
                        "part": 6,
                        "theme": "personnel",
                        "grammarTag": "passive",
                        "prompt": "Choose the best option for blank [4].",
                        "choices": ["issued", "issuing", "issue", "issues"],
                        "correctIndex": 0,
                        "explanationFr": "Voix passive au présent simple : « are issued » (sont versés).",
                    },
                ],
            },
            {
                "groupId": "u-personnel-p7-g1",
                "part": 7,
                "theme": "personnel",
                "documents": [
                    {
                        "id": "u-personnel-p7-g1-doc1",
                        "title": "Job Posting: UX Research Lead",
                        "type": "article",
                        "content": (
                            "Northstar Software is seeking a UX Research Lead to join our Dublin office. "
                            "The ideal candidate brings five or more years of experience designing usability studies "
                            "for enterprise software and holds strong facilitation skills. This hybrid position "
                            "requires two days on-site per week and includes quarterly travel to our London hub. "
                            "Applicants should send a portfolio highlighting two completed case studies to "
                            "careers@northstar-soft.example no later than June 15."
                        ),
                    }
                ],
                "questions": [
                    {
                        "id": "u-personnel-p7-g1-q1",
                        "part": 7,
                        "theme": "personnel",
                        "prompt": "What is required of the UX Research Lead position?",
                        "choices": [
                            "Relocating permanently to London",
                            "Working from the Dublin office twice a week",
                            "Managing a team of fifteen engineers",
                            "Submitting references before June 1",
                        ],
                        "correctIndex": 1,
                        "explanationFr": "Reformulation de « two days on-site per week » au bureau de Dublin.",
                    },
                    {
                        "id": "u-personnel-p7-g1-q2",
                        "part": 7,
                        "theme": "personnel",
                        "prompt": "What must candidates include in their application?",
                        "choices": [
                            "A five-year salary history",
                            "A recorded video presentation",
                            "Examples of two finished research projects",
                            "A recommendation from a London manager",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "« two completed case studies » est paraphrasé par « two finished research projects ».",
                    },
                    {
                        "id": "u-personnel-p7-g1-q3",
                        "part": 7,
                        "theme": "personnel",
                        "prompt": "When is the application deadline?",
                        "choices": ["May 15", "June 1", "June 30", "June 15"],
                        "correctIndex": 3,
                        "explanationFr": "Date limite explicite : « no later than June 15 ».",
                    },
                ],
            },
        ],
    }


def build_unit_travel() -> dict[str, Any]:
    """Return unit-travel.json (19 Q: P2=3, P3=3, P5=6, P6=4, P7=3).
    4-choice distribution: A=4, B=4, C=4, D=4 (balanced 25% each).
    3-choice P2 distribution: A=1, B=1, C=1.
    """
    return {
        "unitId": "unit-travel",
        "theme": "travel",
        "title": "Business Travel & Logistics",
        "titleFr": "Voyages d'affaires et déplacements",
        "questions": [
            {
                "id": "u-travel-p2-q1",
                "part": 2,
                "theme": "travel",
                "prompt": "Did you confirm the hotel shuttle from the airport?",
                "choices": [
                    "Yes, it departs every thirty minutes from Terminal A.",
                    "I stayed at that hotel last November.",
                    "No, the airport is very crowded today.",
                ],
                "correctIndex": 0,
                "explanationFr": "Réponse affirmative suivie de l'horaire utile. (B) et (C) répètent « hotel » / « airport » sans répondre à la question.",
                "audio": {
                    "transcript": "Did you confirm the hotel shuttle from the airport?\n(A) Yes, it departs every thirty minutes from Terminal A.\n(B) I stayed at that hotel last November.\n(C) No, the airport is very crowded today.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "US", "text": "Did you confirm the hotel shuttle from the airport?"},
                        {"name": "Speaker 2", "accent": "AU", "text": "(A) Yes, it departs every thirty minutes from Terminal A. (B) I stayed at that hotel last November. (C) No, the airport is very crowded today."},
                    ],
                },
            },
            {
                "id": "u-travel-p2-q2",
                "part": 2,
                "theme": "travel",
                "prompt": "How long will the train ride to Brussels take?",
                "choices": [
                    "From Platform 7B.",
                    "Just under two hours if there are no delays.",
                    "I rode my bicycle to the station.",
                ],
                "correctIndex": 1,
                "explanationFr": "Question « How long » → durée du trajet. (A) répond à « Where » et (C) joue sur le verbe « rode / ride ».",
                "audio": {
                    "transcript": "How long will the train ride to Brussels take?\n(A) From Platform 7B.\n(B) Just under two hours if there are no delays.\n(C) I rode my bicycle to the station.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "UK", "text": "How long will the train ride to Brussels take?"},
                        {"name": "Speaker 2", "accent": "CA", "text": "(A) From Platform 7B. (B) Just under two hours if there are no delays. (C) I rode my bicycle to the station."},
                    ],
                },
            },
            {
                "id": "u-travel-p2-q3",
                "part": 2,
                "theme": "travel",
                "prompt": "Would you prefer a window seat or an aisle seat?",
                "choices": [
                    "Yes, please close the window.",
                    "The flight leaves at noon.",
                    "Either one is fine with me.",
                ],
                "correctIndex": 2,
                "explanationFr": "Question alternative (« A or B? ») → jamais de réponse oui/non ; « Either one is fine » est la réponse idiomatique.",
                "audio": {
                    "transcript": "Would you prefer a window seat or an aisle seat?\n(A) Yes, please close the window.\n(B) The flight leaves at noon.\n(C) Either one is fine with me.",
                    "speakers": [
                        {"name": "Speaker 1", "accent": "CA", "text": "Would you prefer a window seat or an aisle seat?"},
                        {"name": "Speaker 2", "accent": "UK", "text": "(A) Yes, please close the window. (B) The flight leaves at noon. (C) Either one is fine with me."},
                    ],
                },
            },
            {
                "id": "u-travel-p5-q1",
                "part": 5,
                "theme": "travel",
                "grammarTag": "tense",
                "prompt": "By the time our flight reaches Zurich, the evening train ______.",
                "choices": ["will have departed", "departs", "departed", "is departing"],
                "correctIndex": 0,
                "explanationFr": "« By the time + présent » annonce le futur antérieur (« will have departed »).",
            },
            {
                "id": "u-travel-p5-q2",
                "part": 5,
                "theme": "travel",
                "grammarTag": "preposition",
                "prompt": "Travelers are eligible for a full refund ______ case of flight cancellation.",
                "choices": ["at", "in", "on", "for"],
                "correctIndex": 1,
                "explanationFr": "Locution figée : « in case of » (en cas de).",
            },
            {
                "id": "u-travel-p5-q3",
                "part": 5,
                "theme": "travel",
                "grammarTag": "word-form",
                "prompt": "Please verify the ______ of your boarding pass before approaching the gate.",
                "choices": ["accurate", "accurately", "accuracy", "inaccurate"],
                "correctIndex": 2,
                "explanationFr": "Un nom est attendu entre « the » et « of » : « accuracy ».",
            },
            {
                "id": "u-travel-p5-q4",
                "part": 5,
                "theme": "travel",
                "grammarTag": "connector",
                "prompt": "______ heavy fog near the runway, all morning departures operated on schedule.",
                "choices": ["Although", "Even though", "Because", "Despite"],
                "correctIndex": 3,
                "explanationFr": "Devant un groupe nominal (« heavy fog »), on emploie la préposition « Despite ».",
            },
            {
                "id": "u-travel-p5-q5",
                "part": 5,
                "theme": "travel",
                "grammarTag": "gerund-infinitive",
                "prompt": "Don't forget ______ all hotel receipts for the monthly expense report.",
                "choices": ["to keep", "keeping", "kept", "keeps"],
                "correctIndex": 0,
                "explanationFr": "« forget + to + BV » signifie oublier d'accomplir une action future / à faire.",
            },
            {
                "id": "u-travel-p5-q6",
                "part": 5,
                "theme": "travel",
                "grammarTag": "adjective-ed-ing",
                "prompt": "The hotel staff offered a ______ upgrade after our luggage arrived late.",
                "choices": ["comforting", "complimentary", "complimented", "compliment"],
                "correctIndex": 1,
                "explanationFr": "Vocabulaire voyage TOEIC : « complimentary » = offert gratuitement (ne pas confondre avec « complementary »).",
            },
        ],
        "groups": [
            {
                "groupId": "u-travel-p3-g1",
                "part": 3,
                "theme": "travel",
                "preReadSeconds": 15,
                "audio": {
                    "transcript": "Hannah: My flight to Madrid was pushed back by two hours, so I'll miss the afternoon client briefing.\nLucas: Let me call our partner office right now and ask if they can move the session to Thursday morning.\nHannah: Thanks. Also, could you ask the hotel to hold my room past nine p.m.?",
                    "speakers": [
                        {"name": "Hannah", "accent": "AU", "text": "My flight to Madrid was pushed back by two hours, so I'll miss the afternoon client briefing."},
                        {"name": "Lucas", "accent": "US", "text": "Let me call our partner office right now and ask if they can move the session to Thursday morning."},
                        {"name": "Hannah", "accent": "AU", "text": "Thanks. Also, could you ask the hotel to hold my room past nine p.m.?"},
                    ],
                },
                "questions": [
                    {
                        "id": "u-travel-p3-g1-q1",
                        "part": 3,
                        "theme": "travel",
                        "prompt": "What problem does Hannah mention?",
                        "choices": [
                            "She lost her passport.",
                            "Her hotel reservation was canceled.",
                            "Her flight has been delayed.",
                            "Her laptop stopped working.",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "« My flight to Madrid was pushed back by two hours » signifie que son vol est retardé.",
                    },
                    {
                        "id": "u-travel-p3-g1-q2",
                        "part": 3,
                        "theme": "travel",
                        "prompt": "What does Lucas offer to do?",
                        "choices": [
                            "Drive Hannah to Madrid.",
                            "Book a direct train ticket.",
                            "Deliver the briefing himself.",
                            "Ask to reschedule the client meeting.",
                        ],
                        "correctIndex": 3,
                        "explanationFr": "Lucas propose d'appeler le bureau partenaire pour déplacer la session au jeudi matin.",
                    },
                    {
                        "id": "u-travel-p3-g1-q3",
                        "part": 3,
                        "theme": "travel",
                        "prompt": "What additional request does Hannah make?",
                        "choices": [
                            "To have her hotel room held late.",
                            "To upgrade her airplane seat.",
                            "To cancel her dinner reservation.",
                            "To print extra presentation handouts.",
                        ],
                        "correctIndex": 0,
                        "explanationFr": "Hannah demande à Lucas de prévenir l'hôtel de garder sa chambre après 21 h.",
                    },
                ],
            },
            {
                "groupId": "u-travel-p6-g1",
                "part": 6,
                "theme": "travel",
                "documents": [
                    {
                        "id": "u-travel-p6-g1-doc1",
                        "title": "Email: Car Rental Confirmation",
                        "type": "email",
                        "content": (
                            "Dear Mr. Moreau,\n\n"
                            "Your reservation for a midsize hybrid vehicle at Geneva Airport is confirmed. "
                            "Please present a valid driver's license and credit card when you [1] at the counter. "
                            "[2] Returning the car with a full tank will help you avoid refueling fees. "
                            "Should you need to extend your rental period, please contact our desk [3] "
                            "at least six hours' notice. We hope you have a [4] journey in Switzerland."
                        ),
                    }
                ],
                "questions": [
                    {
                        "id": "u-travel-p6-g1-q1",
                        "part": 6,
                        "theme": "travel",
                        "grammarTag": "tense",
                        "prompt": "Choose the best option for blank [1].",
                        "choices": ["will arrive", "arrive", "arrived", "arriving"],
                        "correctIndex": 1,
                        "explanationFr": "Après la conjonction temporelle « when », on utilise le présent simple (« arrive ») pour une action future.",
                    },
                    {
                        "id": "u-travel-p6-g1-q2",
                        "part": 6,
                        "theme": "travel",
                        "grammarTag": "connector",
                        "prompt": "Choose the sentence that best fits blank [2].",
                        "choices": [
                            "Our headquarters moved to Zurich last year.",
                            "Breakfast is served in the lobby until ten.",
                            "Our pickup office is located directly outside Arrivals Gate 3.",
                            "Please keep your boarding pass for customs.",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "Insertion pratique qui guide le client vers le comptoir de prise en charge mentionné juste avant.",
                    },
                    {
                        "id": "u-travel-p6-g1-q3",
                        "part": 6,
                        "theme": "travel",
                        "grammarTag": "preposition",
                        "prompt": "Choose the best option for blank [3].",
                        "choices": ["in", "on", "of", "with"],
                        "correctIndex": 3,
                        "explanationFr": "Collocation prépositionnelle : « with at least six hours' notice » (avec un préavis d'au moins six heures).",
                    },
                    {
                        "id": "u-travel-p6-g1-q4",
                        "part": 6,
                        "theme": "travel",
                        "grammarTag": "word-form",
                        "prompt": "Choose the best option for blank [4].",
                        "choices": ["pleasant", "pleasantly", "pleasure", "pleased"],
                        "correctIndex": 0,
                        "explanationFr": "Adjectif qualifiant le nom « journey » → « pleasant ».",
                    },
                ],
            },
            {
                "groupId": "u-travel-p7-g1",
                "part": 7,
                "theme": "travel",
                "documents": [
                    {
                        "id": "u-travel-p7-g1-doc1",
                        "title": "Notice: Corporate Rail Pass Update",
                        "type": "notice",
                        "content": (
                            "Effective July 1, employees traveling between our Paris, Brussels, and Amsterdam "
                            "offices should book rail tickets through the company travel portal instead of "
                            "purchasing fares directly at the station. Portal bookings automatically apply our "
                            "corporate discount and attach digital receipts to your expense account. Tickets "
                            "changed more than 24 hours before departure carry no modification fee."
                        ),
                    }
                ],
                "questions": [
                    {
                        "id": "u-travel-p7-g1-q1",
                        "part": 7,
                        "theme": "travel",
                        "prompt": "How should employees reserve train tickets starting July 1?",
                        "choices": [
                            "At the station ticket window",
                            "Through the internal travel portal",
                            "By calling the Paris hotel desk",
                            "Via a travel agency in Amsterdam",
                        ],
                        "correctIndex": 1,
                        "explanationFr": "Le texte indique d'utiliser « the company travel portal » plutôt que d'acheter à la gare.",
                    },
                    {
                        "id": "u-travel-p7-g1-q2",
                        "part": 7,
                        "theme": "travel",
                        "prompt": "What is one advantage of using the portal?",
                        "choices": [
                            "Free upgrades to private cabins",
                            "Complimentary airport shuttle vouchers",
                            "Automatic reduced rates and linked receipts",
                            "Same-day cash refunds at the station",
                        ],
                        "correctIndex": 2,
                        "explanationFr": "Paraphrase de « automatically apply our corporate discount and attach digital receipts ».",
                    },
                    {
                        "id": "u-travel-p7-g1-q3",
                        "part": 7,
                        "theme": "travel",
                        "prompt": "When can a rail ticket be modified without a fee?",
                        "choices": [
                            "On the day of departure",
                            "Within two hours of boarding",
                            "Only after the trip is completed",
                            "More than a day before departure",
                        ],
                        "correctIndex": 3,
                        "explanationFr": "Reformulation de « more than 24 hours before departure carry no modification fee ».",
                    },
                ],
            },
        ],
    }


def build_starter_units() -> list[dict[str, Any]]:
    return [
        build_unit_offices(),
        build_unit_personnel(),
        build_unit_travel(),
    ]


# ---------------------------------------------------------------------------
# JSON IO & Exam 1 seed loading / enrichment
# ---------------------------------------------------------------------------

def read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _extract_items(data: Any) -> tuple[list[dict[str, Any]], list[tuple[dict[str, Any], dict[str, Any] | None]]]:
    groups: list[dict[str, Any]] = []
    questions: list[tuple[dict[str, Any], dict[str, Any] | None]] = []
    if isinstance(data, list):
        for entry in data:
            if isinstance(entry, dict) and isinstance(entry.get("questions"), list):
                groups.append(entry)
                for q in entry["questions"]:
                    questions.append((q, entry))
            elif isinstance(entry, dict) and isinstance(entry.get("choices"), list):
                questions.append((entry, None))
    elif isinstance(data, dict):
        for g in data.get("groups", []) or []:
            if isinstance(g, dict) and isinstance(g.get("questions"), list):
                groups.append(g)
                for q in g["questions"]:
                    questions.append((q, g))
        for q in data.get("questions", []) or []:
            if isinstance(q, dict):
                questions.append((q, None))
    return groups, questions


def _enrich_listening_accents(listening_data: dict[str, Any]) -> None:
    """Ensure P1, P2, P3, and P4 audio speakers alternate cleanly across US/UK/CA/AU."""
    for idx, q in enumerate(listening_data.get("questions", [])):
        audio = q.get("audio")
        if not isinstance(audio, dict):
            continue
        speakers = audio.get("speakers")
        if isinstance(speakers, list) and speakers:
            for s_idx, sp in enumerate(speakers):
                if isinstance(sp, dict) and sp.get("accent") not in VOICE_ROSTER:
                    sp["accent"] = ACCENT_CYCLE[(idx + s_idx) % len(ACCENT_CYCLE)]

    for g_idx, g in enumerate(listening_data.get("groups", [])):
        audio = g.get("audio")
        if not isinstance(audio, dict):
            continue
        speakers = audio.get("speakers")
        if isinstance(speakers, list) and speakers:
            name_accent: dict[str, str] = {}
            for s_idx, sp in enumerate(speakers):
                if not isinstance(sp, dict):
                    continue
                name = str(sp.get("name", f"Speaker {s_idx + 1}"))
                if name not in name_accent:
                    accent = sp.get("accent")
                    if accent not in VOICE_ROSTER:
                        accent = ACCENT_CYCLE[(g_idx + len(name_accent)) % len(ACCENT_CYCLE)]
                    name_accent[name] = accent
                sp["accent"] = name_accent[name]


def _build_default_path_units(all_questions: list[dict[str, Any]]) -> dict[str, Any]:
    """Create a valid 13-theme path-units.json ONLY if none exists on disk."""
    by_theme: dict[str, list[str]] = {t: [] for t in ETS_THEMES}
    fallback_ids: list[str] = []
    for q in all_questions:
        qid = q.get("id")
        if not isinstance(qid, str):
            continue
        fallback_ids.append(qid)
        theme = q.get("theme")
        if theme in by_theme:
            by_theme[theme].append(qid)

    units: list[dict[str, Any]] = []
    palette = [
        ("#58CC02", "#46A302"),
        ("#1CB0F6", "#1899D6"),
        ("#FF9600", "#E07B00"),
        ("#CE82FF", "#A55EEA"),
        ("#00CD9C", "#00A881"),
    ]
    for idx, theme in enumerate(ETS_THEMES):
        color, shadow = palette[idx % len(palette)]
        qids = by_theme[theme] or fallback_ids[:4]
        units.append(
            {
                "theme": theme,
                "title": theme.replace("-", " ").title(),
                "titleFr": theme.replace("-", " ").title(),
                "color": color,
                "shadowColor": shadow,
                "descriptionFr": f"Entraînement TOEIC thématique : {theme}.",
                "nodes": [
                    {
                        "id": f"{theme}-n1",
                        "theme": theme,
                        "index": 0,
                        "title": "Drill",
                        "part": "mixed",
                        "kind": "drill",
                        "questionIds": qids[: min(6, len(qids))],
                    }
                ],
            }
        )
    return {"units": units}


def load_or_generate_bank(output_dir: Path, seed_dir: Path) -> bool:
    """Load Exam 1 JSONs from seed_dir (or output_dir), write starter thematic units,
    and preserve existing 13-theme path-units.json.
    Returns True if Exam 1 files were found and written.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    seed_listening = seed_dir / "exam-1-listening.json"
    seed_reading = seed_dir / "exam-1-reading.json"

    has_exam1 = seed_listening.exists() and seed_reading.exists()
    all_questions: list[dict[str, Any]] = []

    if has_exam1:
        listening_data = read_json(seed_listening)
        reading_data = read_json(seed_reading)
        _enrich_listening_accents(listening_data)
        write_json(output_dir / "exam-1-listening.json", listening_data)
        write_json(output_dir / "exam-1-reading.json", reading_data)
        _, l_qs = _extract_items(listening_data)
        _, r_qs = _extract_items(reading_data)
        all_questions.extend(q for q, _ in l_qs)
        all_questions.extend(q for q, _ in r_qs)
        logger.info(
            "Loaded & normalized Exam 1 from %s (listening=%d Q, reading=%d Q).",
            seed_dir,
            len(l_qs),
            len(r_qs),
        )
    else:
        logger.warning(
            "Exam 1 seed files not found in %s (expected exam-1-listening.json & exam-1-reading.json). "
            "Pass --seed-dir pointing to an existing TOEIC data directory.",
            seed_dir,
        )

    # Always write the 3 inline starter thematic units
    for unit in build_starter_units():
        unit_path = output_dir / f"{unit['unitId']}.json"
        write_json(unit_path, unit)
        _, u_qs = _extract_items(unit)
        all_questions.extend(q for q, _ in u_qs)
        logger.info("Wrote starter unit %s (%d Q).", unit_path.name, len(u_qs))

    # Preserve existing path-units.json (never overwrite 13 themes with only 3)
    path_units_file = output_dir / "path-units.json"
    seed_path_units = seed_dir / "path-units.json"
    if path_units_file.exists():
        logger.info("Preserving existing %s.", path_units_file)
    elif seed_path_units.exists():
        shutil.copy2(seed_path_units, path_units_file)
        logger.info("Copied %s to %s.", seed_path_units, path_units_file)
    elif all_questions:
        default_pu = _build_default_path_units(all_questions)
        write_json(path_units_file, default_pu)
        logger.info("Created default 13-theme %s.", path_units_file)

    return has_exam1


# ---------------------------------------------------------------------------
# Pillar 2: Strict JSON validation
# ---------------------------------------------------------------------------

def _check_distribution(
    label: str,
    counts: list[int],
    num_choices: int,
    errors: list[str],
    warnings: list[str],
) -> None:
    total = sum(counts[:num_choices])
    if total < 20:
        return

    min_pct = 20.0 if num_choices == 4 else 25.0
    max_pct = 30.0 if num_choices == 4 else 42.0

    for i in range(num_choices):
        pct = (counts[i] / total) * 100.0
        if pct < min_pct or pct > max_pct:
            errors.append(
                f"[Distribution] {label} ({total} Q): choice {LETTERS[i]} is "
                f"{counts[i]}/{total} ({pct:.1f}%), outside [{min_pct:.0f}%, {max_pct:.0f}%]."
            )

    if num_choices == 3:
        summary = ", ".join(
            f"{LETTERS[i]}={counts[i]} ({(counts[i] / total) * 100.0:.1f}%)" for i in range(3)
        )
        warnings.append(
            f"[Distribution] {label} ({total} Q, 3 choices): checked [25%, 42%] around 33.3%. Actual: {summary}."
        )


def _validate_single_question(
    q: Any,
    file_name: str,
    seen_ids: set[str],
    question_by_id: dict[str, dict[str, Any]],
    errors: list[str],
) -> bool:
    if not isinstance(q, dict):
        errors.append(f"[{file_name}] Question entry is not an object.")
        return False

    qid = q.get("id")
    if not isinstance(qid, str) or not qid.strip():
        errors.append(f"[{file_name}] Question missing valid string 'id'.")
        return False

    if qid in seen_ids:
        errors.append(f"[{file_name}] Duplicate question id '{qid}'.")
        return False
    seen_ids.add(qid)
    question_by_id[qid] = q

    valid = True
    part = q.get("part")
    if not isinstance(part, int) or isinstance(part, bool) or not (1 <= part <= 7):
        errors.append(f"[{file_name}] Question '{qid}': invalid part '{part}'.")
        valid = False

    theme = q.get("theme")
    if theme not in ETS_THEME_SET:
        errors.append(f"[{file_name}] Question '{qid}': invalid theme '{theme}'.")
        valid = False

    choices = q.get("choices")
    if not isinstance(choices, list):
        errors.append(f"[{file_name}] Question '{qid}': missing 'choices' array.")
        return False

    expected_choices = 3 if part == 2 else 4
    if len(choices) != expected_choices:
        errors.append(
            f"[{file_name}] Question '{qid}' (Part {part}): expected {expected_choices} choices, got {len(choices)}."
        )
        valid = False

    stripped_choices: list[str] = []
    for i, c in enumerate(choices):
        if not isinstance(c, str) or not c.strip():
            letter = LETTERS[i] if i < len(LETTERS) else str(i)
            errors.append(f"[{file_name}] Question '{qid}': choice {letter} is empty.")
            valid = False
        else:
            stripped_choices.append(c.strip())

    if len(stripped_choices) == len(choices) and len(set(stripped_choices)) != len(choices):
        errors.append(f"[{file_name}] Question '{qid}': duplicate choices detected.")
        valid = False

    correct_index = q.get("correctIndex")
    if (
        not isinstance(correct_index, int)
        or isinstance(correct_index, bool)
        or not (0 <= correct_index < len(choices))
    ):
        errors.append(
            f"[{file_name}] Question '{qid}': invalid correctIndex '{correct_index}' for {len(choices)} choices."
        )
        valid = False

    grammar_tag = q.get("grammarTag")
    if part in (5, 6):
        if not grammar_tag or grammar_tag not in GRAMMAR_TAG_SET:
            errors.append(
                f"[{file_name}] Question '{qid}' (Part {part}): missing or invalid grammarTag '{grammar_tag}'."
            )
            valid = False
    elif grammar_tag is not None and grammar_tag not in GRAMMAR_TAG_SET:
        errors.append(f"[{file_name}] Question '{qid}': invalid grammarTag '{grammar_tag}'.")
        valid = False

    explanation = q.get("explanationFr")
    if not isinstance(explanation, str) or not explanation.strip():
        errors.append(f"[{file_name}] Question '{qid}': missing or empty explanationFr.")
        valid = False

    return valid


def validate_bank(data_dir: Path) -> bool:
    """Strictly validate all JSON files in data_dir. Returns True if valid."""
    errors: list[str] = []
    warnings: list[str] = []

    if not data_dir.exists():
        logger.error("Data directory not found: %s", data_dir)
        return False

    json_files = sorted(p for p in data_dir.iterdir() if p.suffix == ".json" and p.is_file())
    if not json_files:
        logger.error("No JSON files found in %s", data_dir)
        return False

    seen_ids: set[str] = set()
    question_by_id: dict[str, dict[str, Any]] = {}
    path_units_data: Any = None
    exam1_questions: list[tuple[dict[str, Any], dict[str, Any] | None]] = []
    exam1_groups: list[dict[str, Any]] = []

    for file_path in json_files:
        file_name = file_path.name
        try:
            data = read_json(file_path)
        except Exception as exc:
            errors.append(f"[{file_name}] Invalid JSON: {exc}")
            continue

        if file_name == "path-units.json":
            path_units_data = data
            continue

        groups, items = _extract_items(data)
        if file_name in ("exam-1-listening.json", "exam-1-reading.json"):
            exam1_groups.extend(groups)
            exam1_questions.extend(items)

        file_dist4 = [0, 0, 0, 0]
        file_dist3 = [0, 0, 0]
        for q, _ in items:
            if _validate_single_question(q, file_name, seen_ids, question_by_id, errors):
                if len(q["choices"]) == 4:
                    file_dist4[q["correctIndex"]] += 1
                elif len(q["choices"]) == 3:
                    file_dist3[q["correctIndex"]] += 1

        _check_distribution(f"{file_name} (4-choice)", file_dist4, 4, errors, warnings)
        _check_distribution(f"{file_name} (3-choice P2)", file_dist3, 3, errors, warnings)

    # Exam 1 counts & per-part distributions
    exam1_counts: dict[int, int] = {p: 0 for p in range(1, 8)}
    dist_by_part: dict[int, list[int]] = {p: ([0, 0, 0] if p == 2 else [0, 0, 0, 0]) for p in range(1, 8)}
    p7_single = 0
    p7_multi = 0

    for q, grp in exam1_questions:
        p = q.get("part")
        if isinstance(p, int) and 1 <= p <= 7:
            exam1_counts[p] += 1
            ci = q.get("correctIndex")
            if isinstance(ci, int) and not isinstance(ci, bool) and 0 <= ci < len(dist_by_part[p]):
                dist_by_part[p][ci] += 1
            if p == 7:
                docs = grp.get("documents", []) if grp else []
                if isinstance(docs, list) and len(docs) >= 2:
                    p7_multi += 1
                else:
                    p7_single += 1

    for p in range(1, 8):
        _check_distribution(f"Exam 1 Part {p}", dist_by_part[p], 3 if p == 2 else 4, errors, warnings)

    expected_counts = {1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54}
    for p, expected in expected_counts.items():
        if exam1_counts[p] != expected:
            errors.append(f"[Exam 1 Count] Part {p}: expected {expected} questions, got {exam1_counts[p]}.")

    p3_groups = [g for g in exam1_groups if g.get("part") == 3]
    p4_groups = [g for g in exam1_groups if g.get("part") == 4]
    p6_groups = [g for g in exam1_groups if g.get("part") == 6]
    if len(p3_groups) != 13:
        errors.append(f"[Exam 1 Groups] Part 3: expected 13 groups (x3 Q), got {len(p3_groups)}.")
    if len(p4_groups) != 10:
        errors.append(f"[Exam 1 Groups] Part 4: expected 10 groups (x3 Q), got {len(p4_groups)}.")
    if len(p6_groups) != 4:
        errors.append(f"[Exam 1 Groups] Part 6: expected 4 groups (x4 Q), got {len(p6_groups)}.")
    if p7_single != 29:
        errors.append(f"[Exam 1 P7] Single-passage questions: expected 29, got {p7_single}.")
    if p7_multi != 25:
        errors.append(f"[Exam 1 P7] Double/triple-passage questions: expected 25, got {p7_multi}.")

    # Validate path-units.json (13 ETS themes & resolving questionIds)
    covered_themes: set[str] = set()
    node_count = 0
    if path_units_data is None:
        errors.append("[path-units.json] File is missing.")
    else:
        units = path_units_data if isinstance(path_units_data, list) else path_units_data.get("units")
        if not isinstance(units, list):
            errors.append("[path-units.json] Expected an array of PathUnit objects.")
        else:
            seen_node_ids: set[str] = set()
            for unit in units:
                if not isinstance(unit, dict):
                    errors.append("[path-units.json] Non-object unit entry.")
                    continue
                theme = unit.get("theme")
                if theme not in ETS_THEME_SET:
                    errors.append(f"[path-units.json] Unknown theme '{theme}'.")
                else:
                    covered_themes.add(theme)
                nodes = unit.get("nodes")
                if not isinstance(nodes, list) or not nodes:
                    errors.append(f"[path-units.json] Unit '{theme}' has no nodes.")
                    continue
                for node in nodes:
                    node_count += 1
                    if not isinstance(node, dict) or not isinstance(node.get("id"), str):
                        errors.append(f"[path-units.json] Unit '{theme}' has invalid node.")
                        continue
                    nid = node["id"]
                    if nid in seen_node_ids:
                        errors.append(f"[path-units.json] Duplicate node id '{nid}'.")
                    seen_node_ids.add(nid)
                    qids = node.get("questionIds")
                    if not isinstance(qids, list) or not qids:
                        errors.append(f"[path-units.json] Node '{nid}' has empty questionIds.")
                        continue
                    for qid in qids:
                        if qid not in question_by_id:
                            errors.append(f"[path-units.json] Node '{nid}' references missing question id '{qid}'.")
            for t in ETS_THEMES:
                if t not in covered_themes:
                    errors.append(f"[path-units.json] Missing ETS theme '{t}'.")

    # Summary
    print("=== TOEIC Python Content Validator ===")
    print(f"Files checked: {', '.join(p.name for p in json_files)}")
    print(f"Unique questions: {len(question_by_id)}")
    print(
        f"Exam 1 counts: P1={exam1_counts[1]}, P2={exam1_counts[2]}, "
        f"P3={exam1_counts[3]} ({len(p3_groups)} groups), P4={exam1_counts[4]} ({len(p4_groups)} groups), "
        f"P5={exam1_counts[5]}, P6={exam1_counts[6]} ({len(p6_groups)} groups), "
        f"P7={exam1_counts[7]} ({p7_single} single + {p7_multi} multi)"
    )
    print(f"Path units: {len(covered_themes)}/13 themes, {node_count} nodes")

    for w in warnings:
        print(f"  WARN: {w}")

    if errors:
        print(f"\nFAILED with {len(errors)} error(s):", file=sys.stderr)
        for e in errors:
            print(f"  ERROR: {e}", file=sys.stderr)
        return False

    print("\nPASS: All TOEIC content QA rules satisfied.")
    return True


# ---------------------------------------------------------------------------
# Pillar 3: edge-tts MP3 synthesis + multi-speaker ffmpeg assembly
# ---------------------------------------------------------------------------

def _pick_voice(accent: str, used_voices: set[str], counter: int) -> str:
    """Pick a voice matching accent, avoiding reusing a voice already used in the same item."""
    candidates = VOICE_ROSTER.get(accent, ALL_VOICES)
    for v in candidates:
        if v not in used_voices:
            return v
    # Fall back to any unused voice in ALL_VOICES if accent has only 1 voice (CA/AU)
    for v in ALL_VOICES:
        if v not in used_voices:
            return v
    return candidates[counter % len(candidates)]


def _generate_silence_mp3(ffmpeg_bin: str, out_path: Path, duration_ms: int) -> None:
    duration_sec = duration_ms / 1000.0
    cmd = [
        ffmpeg_bin,
        "-y",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=24000:cl=mono",
        "-t",
        f"{duration_sec:.3f}",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "96k",
        str(out_path),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def _concat_mp3_files(ffmpeg_bin: str, segment_paths: list[Path], out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as lst:
        for seg in segment_paths:
            escaped = seg.as_posix().replace("'", "'\\''")
            lst.write(f"file '{escaped}'\n")
        list_path = Path(lst.name)
    try:
        cmd = [
            ffmpeg_bin,
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(list_path),
            "-c:a",
            "libmp3lame",
            "-b:a",
            "96k",
            str(out_path),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        list_path.unlink(missing_ok=True)


async def _synthesize_segment(edge_tts_mod: Any, text: str, voice: str, out_path: Path) -> None:
    communicate = edge_tts_mod.Communicate(text, voice)
    await communicate.save(str(out_path))


async def _synthesize_item(
    edge_tts_mod: Any,
    ffmpeg_bin: str,
    semaphore: asyncio.Semaphore,
    out_mp3: Path,
    segments: list[tuple[str, str]],
    pause_ms: int,
    force: bool,
) -> bool:
    if out_mp3.exists() and not force:
        return True
    async with semaphore:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            seg_paths: list[Path] = []
            silence_path: Path | None = None
            if len(segments) > 1 and pause_ms > 0:
                silence_path = tmp_dir / "silence.mp3"
                await asyncio.to_thread(_generate_silence_mp3, ffmpeg_bin, silence_path, pause_ms)

            for idx, (text, voice) in enumerate(segments):
                seg_path = tmp_dir / f"seg_{idx:02d}.mp3"
                await _synthesize_segment(edge_tts_mod, text, voice, seg_path)
                seg_paths.append(seg_path)
                if silence_path is not None and idx < len(segments) - 1:
                    seg_paths.append(silence_path)

            if len(seg_paths) == 1:
                out_mp3.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(seg_paths[0], out_mp3)
            else:
                await asyncio.to_thread(_concat_mp3_files, ffmpeg_bin, seg_paths, out_mp3)
            return out_mp3.exists()


def _build_segments_for_item(item: dict[str, Any], is_group: bool, seed_idx: int) -> tuple[list[tuple[str, str]], int]:
    """Return ([(text, voice), ...], pause_ms) for a question or group."""
    part = item.get("part")
    audio = item.get("audio") or {}
    speakers = audio.get("speakers") or []

    if part == 1:
        # 600ms pauses between (A), (B), (C), (D)
        accent = speakers[0].get("accent", ACCENT_CYCLE[seed_idx % 4]) if speakers else ACCENT_CYCLE[seed_idx % 4]
        voice = _pick_voice(accent, set(), seed_idx)
        choices = item.get("choices", [])
        segments = [(f"{LETTERS[i]}. {c}", voice) for i, c in enumerate(choices) if i < 4]
        return segments, 600

    if part == 2:
        # 500ms pause between question and choices A/B/C, distinct voices
        used: set[str] = set()
        q_accent = speakers[0].get("accent", ACCENT_CYCLE[seed_idx % 4]) if speakers else ACCENT_CYCLE[seed_idx % 4]
        c_accent = (
            speakers[1].get("accent", ACCENT_CYCLE[(seed_idx + 1) % 4])
            if len(speakers) > 1
            else ACCENT_CYCLE[(seed_idx + 1) % 4]
        )
        q_voice = _pick_voice(q_accent, used, seed_idx)
        used.add(q_voice)
        c_voice = _pick_voice(c_accent, used, seed_idx + 1)
        prompt = item.get("prompt") or (speakers[0].get("text", "") if speakers else "")
        choices = item.get("choices", [])
        segments: list[tuple[str, str]] = [(prompt, q_voice)]
        for i, c in enumerate(choices[:3]):
            segments.append((f"{LETTERS[i]}. {c}", c_voice))
        return segments, 500

    # Part 3 / Part 4 groups (350ms pauses between turns, distinct voice per speaker name)
    if is_group and speakers:
        speaker_voices: dict[str, str] = {}
        used_voices: set[str] = set()
        segments = []
        for s_idx, sp in enumerate(speakers):
            name = str(sp.get("name", f"Speaker {s_idx + 1}"))
            text = str(sp.get("text", "")).strip()
            if not text:
                continue
            if name not in speaker_voices:
                accent = str(sp.get("accent", ACCENT_CYCLE[(seed_idx + len(speaker_voices)) % 4]))
                voice = _pick_voice(accent, used_voices, seed_idx + len(speaker_voices))
                speaker_voices[name] = voice
                used_voices.add(voice)
            segments.append((text, speaker_voices[name]))
        return segments, 350

    transcript = str(audio.get("transcript", "")).strip()
    if transcript:
        voice = _pick_voice(ACCENT_CYCLE[seed_idx % 4], set(), seed_idx)
        return [(transcript, voice)], 350
    return [], 0


async def synthesize_audio(
    data_dir: Path,
    audio_dir: Path,
    concurrency: int = 4,
    force: bool = False,
) -> None:
    """Synthesize MP3 files using edge-tts and ffmpeg, updating audio.mp3Url only when present."""
    try:
        import edge_tts  # type: ignore[import-not-found]
    except ImportError:
        logger.warning(
            "edge-tts is not installed (run: pip install -r scripts/requirements-toeic.txt). "
            "Skipping MP3 synthesis; JSON files remain untouched."
        )
        return

    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        logger.warning(
            "ffmpeg CLI not found in PATH. Skipping MP3 synthesis; JSON files remain untouched."
        )
        return

    target_files = [
        data_dir / "exam-1-listening.json",
        data_dir / "unit-offices.json",
        data_dir / "unit-personnel.json",
        data_dir / "unit-travel.json",
    ]
    semaphore = asyncio.Semaphore(max(1, concurrency))
    seed_counter = 0

    for json_path in target_files:
        if not json_path.exists():
            continue
        payload = read_json(json_path)
        bucket = "exam-1" if json_path.name.startswith("exam-1") else json_path.stem
        out_subdir = audio_dir / bucket
        tasks: list[tuple[dict[str, Any], Path, str, asyncio.Task[bool]]] = []

        for q in payload.get("questions", []) or []:
            if q.get("part") in (1, 2) and isinstance(q.get("id"), str):
                segments, pause_ms = _build_segments_for_item(q, is_group=False, seed_idx=seed_counter)
                seed_counter += 1
                if not segments:
                    continue
                mp3_path = out_subdir / f"{q['id']}.mp3"
                mp3_url = f"/audio/toeic/{bucket}/{q['id']}.mp3"
                task = asyncio.create_task(
                    _synthesize_item(edge_tts, ffmpeg_bin, semaphore, mp3_path, segments, pause_ms, force)
                )
                tasks.append((q, mp3_path, mp3_url, task))

        for g in payload.get("groups", []) or []:
            if g.get("part") in (3, 4) and isinstance(g.get("groupId"), str):
                segments, pause_ms = _build_segments_for_item(g, is_group=True, seed_idx=seed_counter)
                seed_counter += 1
                if not segments:
                    continue
                mp3_path = out_subdir / f"{g['groupId']}.mp3"
                mp3_url = f"/audio/toeic/{bucket}/{g['groupId']}.mp3"
                task = asyncio.create_task(
                    _synthesize_item(edge_tts, ffmpeg_bin, semaphore, mp3_path, segments, pause_ms, force)
                )
                tasks.append((g, mp3_path, mp3_url, task))

        if not tasks:
            continue

        updated = 0
        for item, mp3_path, mp3_url, task in tasks:
            try:
                ok = await task
            except Exception as exc:
                logger.warning("Failed to synthesize %s: %s", mp3_path.name, exc)
                ok = mp3_path.exists()
            audio_obj = item.setdefault("audio", {})
            if ok and mp3_path.exists():
                audio_obj["mp3Url"] = mp3_url
                updated += 1
            else:
                audio_obj.pop("mp3Url", None)

        write_json(json_path, payload)
        logger.info("Audio synthesis for %s: %d/%d MP3 file(s) ready.", json_path.name, updated, len(tasks))


# ---------------------------------------------------------------------------
# Pillar 4: Unsplash API for Part 1 photos
# ---------------------------------------------------------------------------

def _load_unsplash_key(cli_key: str | None) -> str | None:
    if cli_key and cli_key.strip():
        return cli_key.strip()
    env_key = os.environ.get("UNSPLASH_ACCESS_KEY", "").strip()
    if env_key:
        return env_key
    env_file = Path.cwd() / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "UNSPLASH_ACCESS_KEY":
                val = v.strip().strip('"').strip("'")
                if val:
                    return val
    return None


def _append_utm(url: str) -> str:
    if not url:
        return url
    sep = "&" if "?" in url else "?"
    return f"{url}{sep}{UNSPLASH_UTM}"


def _fetch_single_unsplash_photo(access_key: str, query: str) -> dict[str, Any] | None:
    params = urllib.parse.urlencode(
        {
            "query": query,
            "orientation": "landscape",
            "per_page": 1,
            "content_filter": "high",
        }
    )
    url = f"https://api.unsplash.com/search/photos?{params}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Client-ID {access_key}",
            "Accept-Version": "v1",
            "User-Agent": "toeic-master-builder/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        body = json.loads(resp.read().decode("utf-8"))
    results = body.get("results") or []
    if not results:
        return None

    item = results[0]
    raw_url = str((item.get("urls") or {}).get("regular", ""))
    parsed_qs = urllib.parse.parse_qs(urllib.parse.urlparse(raw_url).query)
    ixid_values = parsed_qs.get("ixid") or []
    ixid = ixid_values[0] if ixid_values else ""
    if not ixid:
        logger.warning("Unsplash urls.regular missing 'ixid' query parameter for query '%s'.", query)

    user = item.get("user") or {}
    user_links = user.get("links") or {}
    links = item.get("links") or {}

    return {
        "url": raw_url,
        "alt": item.get("alt_description") or item.get("description") or query,
        "photographer": user.get("name", ""),
        "photographerUrl": _append_utm(str(user_links.get("html", ""))),
        "unsplashUrl": _append_utm(str(links.get("html", ""))),
        "downloadLocation": str(links.get("download_location", "")),
        "ixid": ixid,
    }


def fetch_unsplash_photos(data_dir: Path, cli_key: str | None = None) -> None:
    """Enrich Part 1 questions in exam-1-listening.json with Unsplash photo metadata."""
    access_key = _load_unsplash_key(cli_key)
    if not access_key:
        logger.warning(
            "UNSPLASH_ACCESS_KEY not found (env, .env, or --unsplash-key). "
            "Keeping SVG visualId fallback for Part 1."
        )
        return

    listening_path = data_dir / "exam-1-listening.json"
    if not listening_path.exists():
        logger.warning("%s not found; skipping Unsplash fetch.", listening_path)
        return

    data = read_json(listening_path)
    updated = 0
    for q in data.get("questions", []) or []:
        if q.get("part") != 1:
            continue
        visual_id = q.get("visualId")
        if visual_id not in UNSPLASH_QUERIES:
            continue
        try:
            photo = _fetch_single_unsplash_photo(access_key, UNSPLASH_QUERIES[visual_id])
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            logger.warning("Unsplash fetch failed for '%s': %s", visual_id, exc)
            continue
        if photo:
            q["photo"] = photo
            updated += 1
            logger.info("Attached Unsplash photo for %s (%s).", visual_id, photo["photographer"])

    if updated > 0:
        write_json(listening_path, data)
    logger.info("Unsplash enrichment complete: %d Part 1 photo(s) updated.", updated)


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Build, validate, enrich (Unsplash P1), and synthesize audio (edge-tts + ffmpeg) for TOEIC L&R."
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("public/data/toeic"),
        help="Target directory for TOEIC JSON files (default: public/data/toeic).",
    )
    parser.add_argument(
        "--seed-dir",
        type=Path,
        default=None,
        help="Optional directory containing existing exam-1-*.json seed files (defaults to --output-dir).",
    )
    parser.add_argument(
        "--audio-dir",
        type=Path,
        default=Path("public/audio/toeic"),
        help="Target directory for synthesized MP3 files (default: public/audio/toeic).",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        help="Only generate/update JSON files and validate them (skip audio & Unsplash).",
    )
    parser.add_argument(
        "--validate-only",
        action="store_true",
        help="Only validate JSON files in --output-dir without modifying anything.",
    )
    parser.add_argument(
        "--skip-audio",
        action="store_true",
        help="Skip edge-tts MP3 synthesis.",
    )
    parser.add_argument(
        "--skip-unsplash",
        action="store_true",
        help="Skip Unsplash photo fetching for Part 1.",
    )
    parser.add_argument(
        "--force-audio",
        action="store_true",
        help="Re-synthesize MP3 files even if they already exist on disk.",
    )
    parser.add_argument(
        "--audio-concurrency",
        type=int,
        default=4,
        help="Maximum concurrent edge-tts synthesis tasks (default: 4).",
    )
    parser.add_argument(
        "--unsplash-key",
        type=str,
        default=None,
        help="Unsplash API access key (overrides UNSPLASH_ACCESS_KEY env / .env).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    args = parse_args(argv)
    output_dir: Path = args.output_dir
    seed_dir: Path = args.seed_dir or output_dir

    if args.validate_only:
        return 0 if validate_bank(output_dir) else 1

    load_or_generate_bank(output_dir, seed_dir)

    if not args.json_only:
        if not args.skip_unsplash:
            fetch_unsplash_photos(output_dir, args.unsplash_key)
        if not args.skip_audio:
            asyncio.run(
                synthesize_audio(
                    data_dir=output_dir,
                    audio_dir=args.audio_dir,
                    concurrency=args.audio_concurrency,
                    force=args.force_audio,
                )
            )

    return 0 if validate_bank(output_dir) else 1


if __name__ == "__main__":
    raise SystemExit(main())
