#!/usr/bin/env python3
"""Generate Unit 0 (Fondations TOEIC) + massive polymorphic exercise bank.

Guarantees:
  - 14 units (Unit 0 foundations + 13 official ETS themes)
  - >= 24 unique exercises per unit (>= 336 total, 0 duplicate IDs)
  - All 8 Duolingo-inspired ExerciseTypes represented in every single unit
  - Preserves existing handcrafted exercises and their already-generated audioUrl fields
"""

from __future__ import annotations

import json
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "data" / "interactive"
VOCAB_DIR = ROOT / "public" / "data" / "vocab"

REQUIRED_TYPES = (
    "tap-what-you-hear",
    "interactive-story",
    "complete-conversation",
    "spot-the-error",
    "match-pairs",
    "highlight-evidence",
    "reorder-blocks",
    "quick-true-false",
)

UNIT_0_DATA = {
    "theme": "foundations",
    "title": "TOEIC Foundations",
    "titleFr": "Fondations TOEIC",
    "cefrTier": "A2/B1",
    "color": "#CE82FF",
    "shadowColor": "#A560E8",
    "descriptionFr": "Démarre sans stress : temps essentiels, mots en Wh-, 50 faux amis FR/EN et 60 verbes irréguliers pros.",
    "nodes": [
        {
            "id": "foundations-n1",
            "theme": "foundations",
            "index": 0,
            "title": "0.1 Temps essentiels",
            "part": 5,
            "kind": "drill",
            "questionIds": ["p5-q2", "p5-q10", "p5-q14"],
        },
        {
            "id": "foundations-n2",
            "theme": "foundations",
            "index": 1,
            "title": "0.2 Mots Wh- (Part 2)",
            "part": 2,
            "kind": "drill",
            "questionIds": ["p2-q1", "p2-q8", "p2-q15"],
        },
        {
            "id": "foundations-n3",
            "theme": "foundations",
            "index": 2,
            "title": "0.3 50 Faux amis FR/EN",
            "part": 5,
            "kind": "drill",
            "questionIds": ["p5-q4", "p5-q12", "p5-q20"],
        },
        {
            "id": "foundations-n4",
            "theme": "foundations",
            "index": 3,
            "title": "0.4 60 Verbes irréguliers",
            "part": 5,
            "kind": "boss",
            "questionIds": ["p5-q5", "p5-q16", "p5-q25"],
        },
    ],
}

THEMES_META: list[tuple[str, str, str]] = [
    ("foundations", "A2/B1", "Fondations"),
    ("general-business", "A2/B1", "Affaires générales"),
    ("offices", "A2/B1", "Vie de bureau"),
    ("personnel", "A2/B1", "Ressources humaines"),
    ("purchasing", "A2/B1", "Achats & commandes"),
    ("travel", "B1/B2", "Voyages d'affaires"),
    ("dining-out", "B1/B2", "Restauration"),
    ("finance-budgeting", "B1/B2", "Finance & budget"),
    ("corporate-dev", "B1/B2", "Développement"),
    ("manufacturing", "B1/B2", "Production & industrie"),
    ("technical-areas", "B2/C1", "Technologies & IT"),
    ("housing-property", "B2/C1", "Immobilier & locaux"),
    ("health", "B2/C1", "Santé & bien-être"),
    ("entertainment", "B2/C1", "Événements & culture"),
]

# 3 rich topic sentences, 3 Part 2 Wh- Q/A pairs, 3 grammar error patterns per theme
THEME_BANK: dict[str, dict[str, Any]] = {
    "foundations": {
        "sentences": [
            ("Actually we attended the morning briefing together", "En fait nous avons assisté au briefing du matin ensemble."),
            ("The contract was written by our legal team", "Le contrat a été rédigé par notre équipe juridique."),
            ("Please send your updated résumé before noon", "Veuillez envoyer votre CV à jour avant midi."),
        ],
        "conv": [
            ("When did the annual audit begin?", "Yesterday at nine o'clock.", "No, I bought it online.", "In the conference room."),
            ("Where did you leave the reference book?", "On the desk near reception.", "Because it was raining.", "Yes, I read chapter two."),
            ("Who attended the Friday workshop?", "All the new interns.", "Next Tuesday afternoon.", "At the downtown station."),
        ],
    },
    "general-business": {
        "sentences": [
            ("Please finalize the annual contract before Friday", "Veuillez finaliser le contrat annuel avant vendredi."),
            ("Our client renewed the service agreement today", "Notre client a renouvelé l'accord de service aujourd'hui."),
            ("We will present the quarterly targets tomorrow", "Nous présenterons les objectifs trimestriels demain."),
        ],
        "conv": [
            ("When is the quarterly report due?", "By five o'clock Friday.", "Yes, I reviewed it last year.", "No, the printer is broken."),
            ("Who will chair the board meeting?", "Our operations director.", "In Room 204 downstairs.", "Because sales rose sharply."),
            ("Why did we postpone the product launch?", "To finish quality testing.", "Last Monday morning.", "At the main headquarters."),
        ],
    },
    "offices": {
        "sentences": [
            ("The morning meeting was rescheduled for Tuesday", "La réunion du matin a été reprogrammée à mardi."),
            ("Please recycle paper near the copy machine", "Veuillez recycler le papier près du photocopieur."),
            ("All visitors must sign in at reception", "Tous les visiteurs doivent s'inscrire à l'accueil."),
        ],
        "conv": [
            ("Where is the updated security memo?", "On your desk in a blue folder.", "Yes, I called him earlier.", "Tomorrow at ten thirty."),
            ("When will the technician fix the copier?", "Later this afternoon.", "Next to the elevator.", "Ms. Lee from Finance."),
            ("Did you order more printer toner?", "Yes, it arrives on Thursday.", "In the supply closet.", "No, the meeting started late."),
        ],
    },
    "personnel": {
        "sentences": [
            ("Each applicant must submit a signed résumé", "Chaque candidat doit soumettre un CV signé."),
            ("New hires attend orientation every Monday morning", "Les nouveaux employés suivent l'intégration chaque lundi matin."),
            ("Managers share constructive feedback every quarter", "Les managers donnent un retour constructif chaque trimestre."),
        ],
        "conv": [
            ("Who is leading the leadership training?", "Ms. Sato from Human Resources.", "At three o'clock sharp.", "Yes, I filled out the form."),
            ("How many candidates passed the interview?", "Four experienced engineers.", "Next Wednesday morning.", "On the fourth floor."),
            ("When do employee benefits take effect?", "After the first thirty days.", "In the training lounge.", "Mr. Patel approved it."),
        ],
    },
    "purchasing": {
        "sentences": [
            ("Orders over two hundred include free shipping", "Les commandes de plus de 200 $ ont la livraison gratuite."),
            ("Damaged goods may be returned within thirty days", "Les marchandises endommagées peuvent être retournées sous 30 jours."),
            ("The supplier confirmed our express parcel delivery", "Le fournisseur a confirmé notre livraison express."),
        ],
        "conv": [
            ("Why was the customer refund delayed?", "Because the receipt was missing.", "Tomorrow at eleven.", "At the downtown showroom."),
            ("Which vendor offered the best warranty?", "Summit Office Supplies.", "Yes, we shipped it yesterday.", "In loading dock three."),
            ("How much discount applies to bulk orders?", "Fifteen percent off.", "On Friday afternoon.", "In the shared folder."),
        ],
    },
    "travel": {
        "sentences": [
            ("Our flight departs from gate twelve tomorrow", "Notre vol part de la porte douze demain."),
            ("A complimentary hotel shuttle runs every hour", "Une navette d'hôtel gratuite passe toutes les heures."),
            ("Passengers should carry valid photo identification", "Les passagers doivent avoir une pièce d'identité valide."),
        ],
        "conv": [
            ("How will we reach the downtown hotel?", "By the free airport shuttle.", "Yes, my suitcase is packed.", "At nine o'clock tonight."),
            ("Where do I collect checked baggage?", "At carousel number four.", "Because of heavy fog.", "Next Tuesday morning."),
            ("Was the train to London delayed?", "Only by fifteen minutes.", "In Terminal 2.", "Ms. Kim booked it."),
        ],
    },
    "dining-out": {
        "sentences": [
            ("Complimentary beverages are served in the lounge", "Des boissons gratuites sont servies dans le salon."),
            ("The chef prepared a seasonal banquet menu", "Le chef a préparé un menu de banquet de saison."),
            ("We confirmed dinner reservations for six guests", "Nous avons confirmé une réservation pour six convives."),
        ],
        "conv": [
            ("Which restaurant did you reserve tonight?", "Bella Bistro downtown.", "Yes, the menu looks fresh.", "At noon tomorrow."),
            ("When does the staff cafeteria open?", "At eleven thirty daily.", "Near the main atrium.", "No, I ordered soup."),
            ("Do you offer vegetarian lunch options?", "Yes, three dishes are marked.", "On the second floor.", "Because we left early."),
        ],
    },
    "finance-budgeting": {
        "sentences": [
            ("Our accountant verified the overdue invoice total", "Notre comptable a vérifié le total de la facture échue."),
            ("Salaries are reviewed annually every January", "Les salaires sont révisés chaque année en janvier."),
            ("Keep original receipts for travel reimbursement", "Conservez les reçus originaux pour le remboursement."),
        ],
        "conv": [
            ("How much is the early bird discount?", "Twenty percent off the standard rate.", "Yes, I paid by card.", "At the regional bank."),
            ("When will the financial audit finish?", "Before the end of April.", "In Room 102.", "Mr. Chen submitted it."),
            ("Who authorizes expenses above one thousand?", "Only the finance director.", "Last Tuesday morning.", "Via online transfer."),
        ],
    },
    "corporate-dev": {
        "sentences": [
            ("The merger will boost our European expansion", "La fusion stimulera notre expansion européenne."),
            ("Our firm unveiled a modern logo yesterday", "Notre entreprise a dévoilé un logo moderne hier."),
            ("Analysts praised our steady market growth", "Les analystes ont salué notre croissance régulière."),
        ],
        "conv": [
            ("When will the Berlin branch open?", "Early next quarter.", "Yes, the merger closed.", "At the reception desk."),
            ("Why are we relocating the research lab?", "To stay closer to clients.", "Last December.", "In the north wing."),
            ("Who prepared the market forecast slides?", "Our strategy advisor.", "Two hundred dollars.", "At Gate 14."),
        ],
    },
    "manufacturing": {
        "sentences": [
            ("Boxes have been arranged on metal shelves", "Les cartons ont été rangés sur des étagères métalliques."),
            ("Every batch passes a strict quality inspection", "Chaque lot passe un contrôle qualité strict."),
            ("Workers must wear protective gloves indoors", "Les ouvriers doivent porter des gants de protection."),
        ],
        "conv": [
            ("Where are the spare conveyor parts?", "In loading dock three.", "Yes, I checked the stock.", "Before noon tomorrow."),
            ("Who inspects the assembly line daily?", "The senior safety engineer.", "At five P.M. sharp.", "Because orders doubled."),
            ("Why did production slow down today?", "A minor chip shortage occurred.", "On the top shelf.", "Yes, they wore helmets."),
        ],
    },
    "technical-areas": {
        "sentences": [
            ("Developers must update the security password monthly", "Les développeurs doivent changer le mot de passe chaque mois."),
            ("Automated backups run every evening at midnight", "Les sauvegardes automatiques tournent chaque soir à minuit."),
            ("Download the latest patch from our portal", "Téléchargez le dernier correctif depuis notre portail."),
        ],
        "conv": [
            ("Who resolved the checkout server bug?", "The system administrator.", "In the downtown lab.", "Tomorrow morning."),
            ("How long does software installation take?", "Roughly ten minutes.", "Yes, it works offline.", "Near the main router."),
            ("When should I reset my laptop password?", "Every ninety days.", "On page three.", "Mr. Sato emailed me."),
        ],
    },
    "housing-property": {
        "sentences": [
            ("Our downtown office lease expires in December", "Le bail de nos bureaux expire en décembre."),
            ("Maintenance repaired the water leak quickly", "La maintenance a réparé la fuite d'eau rapidement."),
            ("Please keep the emergency exit clear always", "Veuillez garder la sortie de secours dégagée."),
        ],
        "conv": [
            ("Why is the main lobby closed?", "For scheduled renovation work.", "Next Friday afternoon.", "No, the lease ended."),
            ("Where is the north parking garage?", "Just behind the atrium.", "Yes, I renewed my pass.", "Two hundred dollars."),
            ("Who inspected the conference room pipes?", "A licensed local plumber.", "At eight o'clock daily.", "Because rent increased."),
        ],
    },
    "health": {
        "sentences": [
            ("Full-time employees qualify for dental benefits", "Les employés à temps plein ont droit au dentaire."),
            ("The building gym opens at six thirty daily", "La salle de sport ouvre à 6h30 chaque jour."),
            ("Free flu shots are offered in the lobby", "Des vaccins gratuits sont proposés dans le hall."),
        ],
        "conv": [
            ("When does the wellness clinic open?", "At eight thirty every weekday.", "Yes, bring your badge.", "On the third floor."),
            ("Where can staff pick up health forms?", "At the HR reception desk.", "Tomorrow morning.", "Because it helps focus."),
            ("Who leads the ergonomics workshop?", "A certified specialist.", "Last Wednesday.", "Forty-five minutes."),
        ],
    },
    "entertainment": {
        "sentences": [
            ("Every attendee receives a printed event schedule", "Chaque participant reçoit un programme imprimé."),
            ("Flash photography is prohibited inside the gallery", "Les photos au flash sont interdites dans la galerie."),
            ("The awards banquet begins promptly at seven", "Le banquet de remise des prix commence à 19h précises."),
        ],
        "conv": [
            ("Where is the opening keynote hall?", "On the ground floor left.", "Yes, tickets sold out.", "At nine thirty A.M."),
            ("Who invited the local media reporters?", "The event organizer.", "Two hundred guests.", "Before Friday noon."),
            ("When does the robotics expo close?", "At six o'clock on Sunday.", "Next to the food court.", "No, admission is free."),
        ],
    },
}

ERROR_TEMPLATES: list[tuple[str, list[str], int, str, str]] = [
    ("agreement", ["Each of the", "team members", "are ready", "for the review."], 2, "is ready", "« Each of + pluriel » exige un verbe au singulier : « is ready »."),
    ("word-form", ["The manager", "spoke very", "clear", "about the plan."], 2, "clearly", "Après un verbe d'action, il faut un adverbe (-ly) : « clearly »."),
    ("connector", ["Despite", "it was raining,", "the event started", "on time."], 0, "Although", "Suivi de sujet + verbe, il faut la conjonction « Although »."),
    ("gerund-infinitive", ["We look forward", "to meet", "your whole team", "next Monday."], 1, "to meeting", "« look forward to » est suivi du gérondif (-ing) : « to meeting »."),
    ("tense", ["By next Friday,", "our department", "finalizes", "the annual budget."], 2, "will have finalized", "« By + date future » déclenche le future perfect."),
    ("passive", ["All overdue invoices", "must approve", "by the director", "before noon."], 1, "be approved", "Sans COD et avec « by », on utilise la voix passive."),
    ("preposition", ["The workshop begins", "in Monday", "at nine o'clock", "sharp."], 1, "on Monday", "Devant un jour de la semaine, la préposition est « on »."),
    ("pronoun", ["The director signed", "the updated lease", "him", "this morning."], 2, "himself", "Pronom réfléchi d'emphase : « himself »."),
    ("relative-clause", ["The colleague", "who laptop broke", "received a spare", "from IT."], 1, "whose laptop broke", "Nom sans article indiquant la possession → « whose »."),
    ("adjective-ed-ing", ["Our clients were", "very pleasing", "with the proposal", "we delivered."], 1, "very pleased", "Le ressenti d'une personne utilise le participe passé (-ed)."),
    ("collocation", ["We must", "catch the deadline", "for the client", "this Friday."], 1, "meet the deadline", "Collocation figée ETS : « meet a deadline »."),
    ("inversion-subjunctive", ["It is essential", "that he arrives", "at reception", "ten minutes early."], 1, "that he arrive", "Subjonctif mandatif : base verbale sans -s (« arrive »)."),
]


def load_vocab_pairs_by_theme() -> dict[str, list[tuple[str, str]]]:
    by_theme: dict[str, list[tuple[str, str]]] = defaultdict(list)

    ff_path = VOCAB_DIR / "false_friends.json"
    if ff_path.exists():
        for item in json.loads(ff_path.read_text(encoding="utf-8")).get("items", []):
            by_theme["foundations"].append((item["word"], item["translationFr"]))

    iv_path = VOCAB_DIR / "irregular_verbs.json"
    if iv_path.exists():
        for item in json.loads(iv_path.read_text(encoding="utf-8")).get("items", []):
            by_theme["foundations"].append((item["base"], f"{item['past']} / {item['pastParticiple']}"))

    tsl_path = VOCAB_DIR / "tsl_vocab.json"
    if tsl_path.exists():
        for item in json.loads(tsl_path.read_text(encoding="utf-8")).get("items", []):
            fr = str(item.get("translationFr") or "")
            if "(TSL #" in fr:
                continue
            by_theme[item["unitId"]].append((item["word"], fr))

    return by_theme


def build_exercises() -> list[dict[str, Any]]:
    base_path = OUT_DIR / "exercises.json"
    existing: list[dict[str, Any]] = []
    if base_path.exists():
        raw = json.loads(base_path.read_text(encoding="utf-8"))
        existing = list(raw.get("exercises", []))

    seen_ids: set[str] = set()
    kept: list[dict[str, Any]] = []
    for ex in existing:
        if ex.get("id") and ex["id"] not in seen_ids:
            seen_ids.add(ex["id"])
            kept.append(ex)

    by_theme_counts: dict[str, Counter[str]] = defaultdict(Counter)
    for ex in kept:
        by_theme_counts[ex["theme"]][ex["exerciseType"]] += 1

    vocab_pairs = load_vocab_pairs_by_theme()
    accents = ["US", "UK", "CA", "AU"]
    visuals = ["p1-office", "p1-meeting", "p1-warehouse", "p1-cafe", "p1-airport", "p1-construction"]
    speakers = [("Alex", "US"), ("Claire", "UK"), ("Liam", "CA"), ("Maya", "AU")]

    fallback_pairs = [
        ("postpone", "delay"), ("complimentary", "free"), ("submit", "send in"),
        ("notify", "inform"), ("verify", "check"), ("inquire", "ask about"),
        ("annual", "yearly"), ("purchase", "buy"), ("relocate", "move"),
        ("finalize", "complete"), ("assist", "help"), ("modify", "change"),
        ("sufficient", "enough"), ("obtain", "get"), ("depart", "leave"),
    ]

    for t_idx, (theme, cefr, label_fr) in enumerate(THEMES_META):
        bank = THEME_BANK[theme]
        theme_vocab = vocab_pairs.get(theme, [])
        # Build up to 3 exercises per format until this unit has >= 24 exercises and all 8 types
        for v_idx in range(3):
            sent, sent_fr = bank["sentences"][v_idx % 3]
            wh_q, wh_a, wh_d1, wh_d2 = bank["conv"][v_idx % 3]
            accent = accents[(t_idx + v_idx) % 4]
            sp_left, ac_left = speakers[(t_idx + v_idx) % 4]
            sp_right, ac_right = speakers[(t_idx + v_idx + 1) % 4]

            def add_if_needed(ex_id: str, ex_type: str, obj: dict[str, Any]) -> None:
                if ex_id in seen_ids:
                    return
                if by_theme_counts[theme][ex_type] >= 3 and sum(by_theme_counts[theme].values()) >= 24:
                    return
                seen_ids.add(ex_id)
                by_theme_counts[theme][ex_type] += 1
                kept.append(obj)

            # 1. tap-what-you-hear
            add_if_needed(
                f"g24-{theme}-twh-{v_idx+1}",
                "tap-what-you-hear",
                {
                    "id": f"g24-{theme}-twh-{v_idx+1}",
                    "exerciseType": "tap-what-you-hear",
                    "part": 2,
                    "theme": theme,
                    "cefrTier": cefr,
                    "promptFr": "Appuie sur les mots que tu entends",
                    "sentence": sent,
                    "words": sent.split(),
                    "distractors": ["cancelled", "yesterday", "receipt"],
                    "translationFr": sent_fr,
                    "accent": accent,
                    "explanationFr": f"Structure fréquente en {label_fr} ({cefr}).",
                },
            )

            # 2. complete-conversation
            choices = [wh_a, wh_d1, wh_d2]
            shift = (t_idx + v_idx) % 3
            rotated = choices[shift:] + choices[:shift]
            add_if_needed(
                f"g24-{theme}-conv-{v_idx+1}",
                "complete-conversation",
                {
                    "id": f"g24-{theme}-conv-{v_idx+1}",
                    "exerciseType": "complete-conversation",
                    "part": 2,
                    "theme": theme,
                    "cefrTier": cefr,
                    "speaker": sp_left,
                    "accent": ac_left,
                    "incomingText": wh_q,
                    "choices": rotated,
                    "correctIndex": rotated.index(wh_a),
                    "explanationFr": f"Réponse naturelle adaptée au mot interrogatif ({label_fr}).",
                },
            )

            # 3. spot-the-error
            g_tag, segs, err_idx, fix_seg, err_expl = ERROR_TEMPLATES[(t_idx * 3 + v_idx) % len(ERROR_TEMPLATES)]
            add_if_needed(
                f"g24-{theme}-err-{v_idx+1}",
                "spot-the-error",
                {
                    "id": f"g24-{theme}-err-{v_idx+1}",
                    "exerciseType": "spot-the-error",
                    "part": 5,
                    "theme": theme,
                    "cefrTier": cefr,
                    "grammarTag": g_tag,
                    "promptFr": "Touche le morceau qui contient une erreur :",
                    "segments": segs,
                    "errorIndex": err_idx,
                    "correctedSegment": fix_seg,
                    "explanationFr": err_expl,
                },
            )

            # 4. match-pairs
            pair_slice: list[tuple[str, str]] = []
            start = (v_idx * 5)
            if len(theme_vocab) >= start + 5:
                pair_slice = theme_vocab[start : start + 5]
            else:
                pair_slice = (theme_vocab + fallback_pairs)[start : start + 5]
                if len(pair_slice) < 5:
                    pair_slice = fallback_pairs[v_idx * 5 : v_idx * 5 + 5]
            add_if_needed(
                f"g24-{theme}-pair-{v_idx+1}",
                "match-pairs",
                {
                    "id": f"g24-{theme}-pair-{v_idx+1}",
                    "exerciseType": "match-pairs",
                    "part": 7,
                    "theme": theme,
                    "cefrTier": cefr,
                    "promptFr": f"Associe ces 5 paires clés ({label_fr}) :",
                    "pairs": [
                        {"id": f"p{i+1}", "left": left, "right": right}
                        for i, (left, right) in enumerate(pair_slice)
                    ],
                    "explanationFr": f"Vocabulaire haute fréquence du thème {label_fr} ({cefr}).",
                },
            )

            # 5. highlight-evidence
            add_if_needed(
                f"g24-{theme}-ev-{v_idx+1}",
                "highlight-evidence",
                {
                    "id": f"g24-{theme}-ev-{v_idx+1}",
                    "exerciseType": "highlight-evidence",
                    "part": 7,
                    "theme": theme,
                    "cefrTier": cefr,
                    "docTitle": f"{'E-mail' if v_idx % 2 == 0 else 'Mémo'} · {label_fr} #{v_idx+1}",
                    "docType": "email" if v_idx % 2 == 0 else "memo",
                    "questionFr": "Quelle phrase contient l'information principale demandée ?",
                    "sentences": [
                        f"Hello team, here is our weekly update about {label_fr.lower()}.",
                        f"{sent}.",
                        "Please inform your supervisor if you spot any discrepancy.",
                        "Reach out to the front desk for additional documentation.",
                    ],
                    "correctSentenceIndex": 1,
                    "explanationFr": f"La phrase 2 énonce exactement le fait clé : « {sent}. »",
                },
            )

            # 6. reorder-blocks
            words = sent.split()
            mid = max(2, len(words) // 2)
            q1 = " ".join(words[:2])
            q2 = " ".join(words[2:mid]) or "today"
            q3 = " ".join(words[mid:-1]) or "quickly"
            q4 = words[-1] + "."
            add_if_needed(
                f"g24-{theme}-ord-{v_idx+1}",
                "reorder-blocks",
                {
                    "id": f"g24-{theme}-ord-{v_idx+1}",
                    "exerciseType": "reorder-blocks",
                    "part": 5,
                    "theme": theme,
                    "cefrTier": cefr,
                    "promptFr": "Remets les fragments dans l'ordre exact :",
                    "blocks": [q3, q1, q4, q2],
                    "correctOrder": [1, 3, 0, 2],
                    "translationFr": sent_fr,
                    "explanationFr": "En anglais pro : Sujet + Verbe + Objet + Complément.",
                },
            )

            # 7. quick-true-false
            add_if_needed(
                f"g24-{theme}-tf-{v_idx+1}",
                "quick-true-false",
                {
                    "id": f"g24-{theme}-tf-{v_idx+1}",
                    "exerciseType": "quick-true-false",
                    "part": 1,
                    "theme": theme,
                    "cefrTier": cefr,
                    "visualId": visuals[(t_idx + v_idx) % len(visuals)],
                    "statement": sent,
                    "statementFr": sent_fr,
                    "isTrue": (t_idx + v_idx) % 2 == 0,
                    "explanationFr": "Vérifie l'action exacte et le vocabulaire avant de valider.",
                },
            )

            # 8. interactive-story
            add_if_needed(
                f"g24-{theme}-story-{v_idx+1}",
                "interactive-story",
                {
                    "id": f"g24-{theme}-story-{v_idx+1}",
                    "exerciseType": "interactive-story",
                    "part": 3,
                    "theme": theme,
                    "cefrTier": cefr,
                    "titleFr": f"{label_fr} · Scène {v_idx+1}",
                    "contextFr": f"{sp_left} ({ac_left}) et {sp_right} ({ac_right}) échangent sur un point {label_fr.lower()}.",
                    "glossary": {
                        "schedule": "planning",
                        "deadline": "échéance",
                        "confirm": "confirmer",
                        "update": "mise à jour",
                        "meeting": "réunion",
                        "morning": "matin",
                        "tomorrow": "demain",
                    },
                    "bubbles": [
                        {"speaker": sp_left, "accent": ac_left, "side": "left", "text": f"Hi {sp_right}, {wh_q}"},
                        {"speaker": sp_right, "accent": ac_right, "side": "right", "text": wh_a},
                        {"speaker": sp_left, "accent": ac_left, "side": "left", "text": f"Great! Just remember: {sent.lower()}."},
                        {"speaker": sp_right, "accent": ac_right, "side": "right", "text": "Understood, I will confirm the update right away."},
                    ],
                    "questions": [
                        {
                            "afterBubbleIndex": 3,
                            "promptFr": f"Que répond {sp_right} à la question initiale ?",
                            "choices": [wh_a, wh_d1, wh_d2],
                            "correctIndex": 0,
                            "explanationFr": f"{sp_right} répond directement : « {wh_a} ».",
                        }
                    ],
                    "explanationFr": "Dialogue court Part 3 entraînant la compréhension rapide multi-accents.",
                },
            )

    return kept


def validate_bank(exercises: list[dict[str, Any]]) -> None:
    ids = [ex["id"] for ex in exercises]
    assert len(ids) == len(set(ids)), "Duplicate exercise IDs detected!"

    by_theme: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for ex in exercises:
        by_theme[ex["theme"]].append(ex)

    expected_themes = [t for t, _, _ in THEMES_META]
    for theme in expected_themes:
        items = by_theme[theme]
        types = {ex["exerciseType"] for ex in items}
        assert len(items) >= 24, f"Theme '{theme}' only has {len(items)} exercises (< 24)"
        assert len(types) >= 5, f"Theme '{theme}' only has {len(types)} exercise types (< 5)"

    assert len(exercises) >= 336, f"Total exercises {len(exercises)} < 336"


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "unit-0-foundations.json").write_text(
        json.dumps(UNIT_0_DATA, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    exercises = build_exercises()
    validate_bank(exercises)
    (OUT_DIR / "exercises.json").write_text(
        json.dumps(
            {
                "version": "3.0",
                "description": "Banque polymorphe massive TOEIC (14 unités × 24+ exercices uniques, 8 types Duolingo, A2/B1 → C1)",
                "count": len(exercises),
                "exercises": exercises,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    by_theme: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for ex in exercises:
        by_theme[ex["theme"]].append(ex)
    print(f"Wrote & validated {len(exercises)} unique exercises across {len(by_theme)} units (0 duplicates).")
    for theme, _, _ in THEMES_META:
        items = by_theme[theme]
        types = len({x["exerciseType"] for x in items})
        print(f"  - {theme:18s}: {len(items):2d} exercises, {types} distinct types")


if __name__ == "__main__":
    main()
