#!/usr/bin/env python3
"""Idempotently add the 4 new Duolingo-style interactive exercise types
(`translate-sentence`, `fill-gap-tiles`, `type-missing-word`, `synonym-sprint`)
across all 14 TOEIC units in `public/data/interactive/exercises.json`.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
EXERCISES_PATH = ROOT / "public" / "data" / "interactive" / "exercises.json"

CHAR_ACCENT: dict[str, tuple[str, str]] = {
    "alex-us": ("US", "en-US-AndrewNeural"),
    "kenji-us": ("US", "en-US-ChristopherNeural"),
    "claire-uk": ("UK", "en-GB-SoniaNeural"),
    "sofia-uk": ("UK", "en-GB-LibbyNeural"),
    "liam-ca": ("CA", "en-CA-LiamNeural"),
    "maya-au": ("AU", "en-AU-NatashaNeural"),
}

UNITS: list[str] = [
    "foundations",
    "general-business",
    "offices",
    "personnel",
    "purchasing",
    "travel",
    "dining-out",
    "finance-budgeting",
    "corporate-dev",
    "manufacturing",
    "technical-areas",
    "housing-property",
    "health",
    "entertainment",
]

TRANSLATE_BANK: list[tuple[str, str, str, list[str], list[str], str, str]] = [
    ("foundations", "en-to-fr", "Please review the attached invoice before Friday.",
     ["Veuillez", "examiner", "la", "facture", "jointe", "avant", "vendredi."], ["demain.", "rapport", "bureau"],
     "Veuillez examiner la facture jointe avant vendredi.", "claire-uk"),
    ("general-business", "en-to-fr", "We postponed the quarterly meeting until Monday.",
     ["Nous", "avons", "reporté", "la", "réunion", "trimestrielle", "à", "lundi."], ["annulé", "contrat", "vendredi."],
     "Nous avons reporté la réunion trimestrielle à lundi.", "alex-us"),
    ("offices", "en-to-fr", "The printer on the third floor is currently unavailable.",
     ["L’imprimante", "au", "troisième", "étage", "est", "actuellement", "indisponible."], ["nouvelle", "bureau", "rapide."],
     "L’imprimante au troisième étage est actuellement indisponible.", "sofia-uk"),
    ("personnel", "en-to-fr", "All new applicants must submit an updated resume.",
     ["Tous", "les", "nouveaux", "candidats", "doivent", "envoyer", "un", "CV", "à", "jour."], ["clients", "signer", "rapport."],
     "Tous les nouveaux candidats doivent envoyer un CV à jour.", "claire-uk"),
    ("purchasing", "en-to-fr", "Your order will arrive before the end of the week.",
     ["Votre", "commande", "arrivera", "avant", "la", "fin", "de", "la", "semaine."], ["facture", "mois.", "retard"],
     "Votre commande arrivera avant la fin de la semaine.", "liam-ca"),
    ("travel", "en-to-fr", "The flight to London has been delayed by two hours.",
     ["Le", "vol", "pour", "Londres", "est", "retardé", "de", "deux", "heures."], ["train", "annulé", "minutes."],
     "Le vol pour Londres est retardé de deux heures.", "maya-au"),
    ("dining-out", "en-to-fr", "I reserved a quiet table for six clients tonight.",
     ["J’ai", "réservé", "une", "table", "calme", "pour", "six", "clients", "ce", "soir."], ["chambre", "demain", "trois"],
     "J’ai réservé une table calme pour six clients ce soir.", "alex-us"),
    ("finance-budgeting", "en-to-fr", "Our annual revenue exceeded the original budget.",
     ["Notre", "chiffre", "d’affaires", "annuel", "a", "dépassé", "le", "budget", "initial."], ["perte", "mensuel", "réduit"],
     "Notre chiffre d’affaires annuel a dépassé le budget initial.", "maya-au"),
    ("corporate-dev", "en-to-fr", "The new branch will open in downtown Toronto.",
     ["La", "nouvelle", "filiale", "ouvrira", "au", "centre-ville", "de", "Toronto."], ["fermera", "usine", "Londres."],
     "La nouvelle filiale ouvrira au centre-ville de Toronto.", "liam-ca"),
    ("manufacturing", "en-to-fr", "Every shipment undergoes a strict quality inspection.",
     ["Chaque", "livraison", "subit", "une", "inspection", "qualité", "stricte."], ["commande", "rapide.", "facture"],
     "Chaque livraison subit une inspection qualité stricte.", "kenji-us"),
    ("technical-areas", "en-to-fr", "Employees should update their password immediately.",
     ["Les", "employés", "doivent", "mettre", "à", "jour", "leur", "mot", "de", "passe."], ["clients", "ordinateur", "demain."],
     "Les employés doivent mettre à jour leur mot de passe immédiatement.", "kenji-us"),
    ("housing-property", "en-to-fr", "The commercial lease expires at the end of May.",
     ["Le", "bail", "commercial", "expire", "à", "la", "fin", "de", "mai."], ["contrat", "commence", "juin."],
     "Le bail commercial expire à la fin de mai.", "sofia-uk"),
    ("health", "en-to-fr", "The workshop covers workplace safety and ergonomics.",
     ["L’atelier", "couvre", "la", "sécurité", "et", "l’ergonomie", "au", "travail."], ["réunion", "budget", "voyage."],
     "L’atelier couvre la sécurité et l’ergonomie au travail.", "claire-uk"),
    ("entertainment", "en-to-fr", "Tickets for the keynote conference are sold out.",
     ["Les", "billets", "pour", "la", "conférence", "sont", "épuisés."], ["badges", "gratuits.", "annulés."],
     "Les billets pour la conférence principale sont épuisés.", "sofia-uk"),
]

FILL_GAP_BANK: list[tuple[str, str, list[str], int, str, str, str]] = [
    ("foundations", "Please send the report _____ Friday afternoon.", ["by", "until", "during", "while"], 0, "word-form",
     "Veuillez envoyer le rapport avant vendredi après-midi.", "sofia-uk"),
    ("general-business", "The proposal was _____ approved by the board.", ["unanimous", "unanimously", "unanimity", "unite"], 1, "word-form",
     "La proposition a été approuvée à l’unanimité par le conseil.", "alex-us"),
    ("offices", "All staff members must _____ in the annual survey.", ["participate", "participation", "participant", "participating"], 0, "word-form",
     "Tous les membres du personnel doivent participer à l’enquête annuelle.", "kenji-us"),
    ("personnel", "Neither the manager _____ the assistants attended the briefing.", ["or", "nor", "and", "but"], 1, "connector",
     "Ni le responsable ni les assistants n’ont assisté au briefing.", "claire-uk"),
    ("purchasing", "We offer a full refund _____ items are defective.", ["although", "despite", "unless", "if"], 3, "connector",
     "Nous proposons un remboursement complet si les articles sont défectueux.", "liam-ca"),
    ("travel", "Passengers should arrive _____ the gate 30 minutes prior to boarding.", ["at", "in", "on", "to"], 0, "preposition",
     "Les passagers doivent arriver à la porte 30 minutes avant l’embarquement.", "maya-au"),
    ("dining-out", "The catering team delivered the lunch boxes _____ time.", ["in", "on", "at", "by"], 1, "preposition",
     "L’équipe traiteur a livré les plateaux-repas à l’heure.", "alex-us"),
    ("finance-budgeting", "Sales increased significantly _____ the product launch.", ["while", "following", "because", "although"], 1, "preposition",
     "Les ventes ont fortement augmenté à la suite du lancement du produit.", "maya-au"),
    ("corporate-dev", "The company plans _____ two new offices next year.", ["opening", "opened", "to open", "open"], 2, "gerund-infinitive",
     "L’entreprise prévoit d’ouvrir deux nouveaux bureaux l’année prochaine.", "sofia-uk"),
    ("manufacturing", "The assembly line _____ inspected every Monday morning.", ["is", "are", "be", "have"], 0, "passive",
     "La chaîne d’assemblage est inspectée chaque lundi matin.", "kenji-us"),
    ("technical-areas", "Remember _____ your files before restarting the laptop.", ["saving", "to save", "saved", "save"], 1, "gerund-infinitive",
     "Pense à enregistrer tes fichiers avant de redémarrer l’ordinateur.", "kenji-us"),
    ("housing-property", "The renovation was completed _____ schedule.", ["ahead of", "because of", "instead of", "except for"], 0, "preposition",
     "La rénovation a été terminée en avance sur le calendrier.", "claire-uk"),
    ("health", "Wearing protective gear in the lab is strictly _____.", ["mandate", "mandatory", "mandatorily", "mandated"], 1, "word-form",
     "Le port de l’équipement de protection en laboratoire est strictement obligatoire.", "liam-ca"),
    ("entertainment", "Visitors were _____ by the interactive exhibition.", ["impressing", "impressed", "impression", "impressive"], 1, "adjective-ed-ing",
     "Les visiteurs ont été impressionnés par l’exposition interactive.", "sofia-uk"),
]

TYPE_WORD_BANK: list[tuple[str, str, str, str, str, str]] = [
    ("foundations", "Please attach your _____ before submitting the form.", "invoice", "facture",
     "Veuillez joindre votre facture avant de soumettre le formulaire.", "alex-us"),
    ("general-business", "We decided to _____ the meeting until next Tuesday.", "postpone", "reporter",
     "Nous avons décidé de reporter la réunion à mardi prochain.", "sofia-uk"),
    ("offices", "Attendance at the safety briefing is _____ for everyone.", "mandatory", "obligatoire",
     "La présence au briefing sécurité est obligatoire pour tout le monde.", "claire-uk"),
    ("personnel", "Each _____ must bring two copies of their resume.", "applicant", "candidat",
     "Chaque candidat doit apporter deux copies de son CV.", "alex-us"),
    ("purchasing", "Please notify our _____ if the shipment is delayed.", "supplier", "fournisseur",
     "Veuillez prévenir notre fournisseur si la livraison est retardée.", "liam-ca"),
    ("travel", "Check your flight _____ before heading to the airport.", "itinerary", "itinéraire",
     "Vérifiez votre itinéraire de vol avant de partir à l’aéroport.", "maya-au"),
    ("dining-out", "Complimentary coffee is _____ in the lobby lounge.", "available", "disponible",
     "Du café offert est disponible dans le salon du hall.", "claire-uk"),
    ("finance-budgeting", "We must submit our expense _____ by Friday.", "report", "rapport",
     "Nous devons soumettre notre rapport de dépenses d’ici vendredi.", "maya-au"),
    ("corporate-dev", "The firm aims to expand into a new _____ market.", "global", "mondial",
     "L’entreprise vise à se développer sur un nouveau marché mondial.", "sofia-uk"),
    ("manufacturing", "The defective unit is covered under a two-year _____.", "warranty", "garantie",
     "L’unité défectueuse est couverte par une garantie de deux ans.", "kenji-us"),
    ("technical-areas", "All users must change their _____ every ninety days.", "password", "mot de passe",
     "Tous les utilisateurs doivent changer leur mot de passe tous les 90 jours.", "kenji-us"),
    ("housing-property", "The landlord agreed to renew our office _____.", "lease", "bail",
     "Le propriétaire a accepté de renouveler notre bail de bureau.", "liam-ca"),
    ("health", "Submit the medical _____ to request reimbursement.", "receipt", "reçu",
     "Envoyez le reçu médical pour demander le remboursement.", "alex-us"),
    ("entertainment", "The conference _____ is located near Central Station.", "venue", "lieu / salle",
     "Le lieu de la conférence se trouve près de la gare centrale.", "sofia-uk"),
]

SYNONYM_BANK: list[tuple[str, str, str, list[tuple[str, str, str]], int, str, str]] = [
    ("foundations", "synonym", "postpone", [("delay", "reporter", "clock"), ("confirm", "confirmer", "check"), ("cancel", "annuler", "cross"), ("attend", "assister", "flag")], 0,
     "« Postpone » signifie reporter, tout comme « delay » ou « put off ».", "alex-us"),
    ("general-business", "synonym", "mandatory", [("optional", "facultatif", "sparkles"), ("required", "obligatoire", "shield"), ("delayed", "retardé", "clock"), ("expired", "expiré", "cross")], 1,
     "« Mandatory » et « required » veulent tous deux dire obligatoire.", "sofia-uk"),
    ("offices", "synonym", "inquire", [("ask", "demander", "target"), ("print", "imprimer", "book"), ("ship", "expédier", "bolt"), ("close", "fermer", "lock")], 0,
     "« Inquire » signifie se renseigner / demander (to ask).", "claire-uk"),
    ("personnel", "synonym", "candidate", [("applicant", "candidat", "target"), ("invoice", "facture", "book"), ("branch", "filiale", "flag"), ("refund", "remboursement", "shield")], 0,
     "« Candidate » et « applicant » désignent la personne qui postule.", "liam-ca"),
    ("purchasing", "synonym", "enclosed", [("attached", "joint", "sparkles"), ("expired", "expiré", "clock"), ("urgent", "urgent", "bolt"), ("absent", "absent", "cross")], 0,
     "« Enclosed » (courrier) et « attached » (e-mail) signifient joint.", "kenji-us"),
    ("travel", "synonym", "itinerary", [("schedule", "programme", "clock"), ("luggage", "bagages", "shield"), ("receipt", "reçu", "book"), ("salary", "salaire", "trophy")], 0,
     "« Itinerary » est l’équivalent voyage de « schedule » / planning.", "maya-au"),
    ("dining-out", "synonym", "complimentary", [("free", "gratuit", "sparkles"), ("crowded", "bondé", "flame"), ("costly", "coûteux", "bolt"), ("broken", "cassé", "cross")], 0,
     "« Complimentary » au TOEIC veut toujours dire offert / gratuit (free).", "sofia-uk"),
    ("finance-budgeting", "synonym", "revenue", [("income", "revenu", "trophy"), ("debt", "dette", "cross"), ("delay", "retard", "clock"), ("ticket", "billet", "flag")], 0,
     "« Revenue » désigne le chiffre d’affaires / les revenus (income).", "maya-au"),
    ("corporate-dev", "synonym", "prior to", [("before", "avant", "clock"), ("after", "après", "flag"), ("during", "pendant", "bolt"), ("unless", "à moins que", "cross")], 0,
     "« Prior to » est la forme formelle de « before » (avant).", "alex-us"),
    ("manufacturing", "synonym", "defective", [("faulty", "défectueux", "cross"), ("reliable", "fiable", "shield"), ("timely", "ponctuel", "clock"), ("spacious", "spacieux", "target")], 0,
     "« Defective » et « faulty » qualifient un produit défectueux.", "kenji-us"),
    ("technical-areas", "synonym", "notify", [("inform", "informer", "speaker"), ("delete", "supprimer", "cross"), ("repair", "réparer", "bolt"), ("borrow", "emprunter", "book")], 0,
     "« Notify » signifie prévenir / informer officiellement (inform).", "kenji-us"),
    ("housing-property", "synonym", "relocate", [("move", "déménager", "flag"), ("cancel", "annuler", "cross"), ("charge", "facturer", "bolt"), ("hire", "embaucher", "target")], 0,
     "« Relocate » signifie transférer / déménager des locaux (move).", "claire-uk"),
    ("health", "synonym", "eligible", [("qualified", "éligible", "check"), ("injured", "blessé", "cross"), ("remote", "distant", "flag"), ("manual", "manuel", "book")], 0,
     "« Eligible » signifie remplissant les conditions (qualified).", "liam-ca"),
    ("entertainment", "synonym", "venue", [("location", "lieu", "flag"), ("menu", "menu", "book"), ("budget", "budget", "trophy"), ("refund", "remboursement", "shield")], 0,
     "« Venue » désigne le lieu d’un événement ou d’une conférence (location).", "sofia-uk"),
]


def main() -> None:
    data = json.loads(EXERCISES_PATH.read_text(encoding="utf-8"))
    exercises: list[dict[str, Any]] = data["exercises"]
    existing_ids = {ex["id"] for ex in exercises}
    added = 0

    for unit, direction, source, target_words, distractors, tr_fr, char_id in TRANSLATE_BANK:
        eid = f"duo-tr-{unit}"
        if eid in existing_ids:
            continue
        accent, voice = CHAR_ACCENT[char_id]
        exercises.append({
            "id": eid,
            "exerciseType": "translate-sentence",
            "part": 5,
            "theme": unit,
            "unitId": unit,
            "characterId": char_id,
            "direction": direction,
            "promptFr": "Traduis cette phrase",
            "sourceSentence": source,
            "targetWords": target_words,
            "distractors": distractors,
            "translationFr": tr_fr,
            "accent": accent,
            "voice": voice,
            "explanationFr": f"Traduction naturelle : « {tr_fr} ».",
        })
        added += 1

    for unit, sentence, choices, cidx, gtag, tr_fr, char_id in FILL_GAP_BANK:
        eid = f"duo-fg-{unit}"
        if eid in existing_ids:
            continue
        accent, voice = CHAR_ACCENT[char_id]
        exercises.append({
            "id": eid,
            "exerciseType": "fill-gap-tiles",
            "part": 5,
            "theme": unit,
            "unitId": unit,
            "characterId": char_id,
            "grammarTag": gtag,
            "promptFr": "Complète la phrase",
            "sentenceWithGap": sentence,
            "choices": choices,
            "correctIndex": cidx,
            "translationFr": tr_fr,
            "accent": accent,
            "voice": voice,
            "explanationFr": f"Bonne réponse : « {choices[cidx]} » ({gtag}). {tr_fr}",
        })
        added += 1

    for unit, sentence, missing, hint_fr, tr_fr, char_id in TYPE_WORD_BANK:
        eid = f"duo-tw-{unit}"
        if eid in existing_ids:
            continue
        accent, voice = CHAR_ACCENT[char_id]
        exercises.append({
            "id": eid,
            "exerciseType": "type-missing-word",
            "part": 5,
            "theme": unit,
            "unitId": unit,
            "characterId": char_id,
            "promptFr": "Écris le mot manquant",
            "sentenceWithGap": sentence,
            "missingWord": missing,
            "acceptedAnswers": [missing],
            "hintFr": hint_fr,
            "translationFr": tr_fr,
            "accent": accent,
            "voice": voice,
            "explanationFr": f"Mot clé TSL : « {missing} » ({hint_fr}). {tr_fr}",
        })
        added += 1

    for unit, mode, target, choices_raw, cidx, expl_fr, char_id in SYNONYM_BANK:
        eid = f"duo-sy-{unit}"
        if eid in existing_ids:
            continue
        accent, voice = CHAR_ACCENT[char_id]
        exercises.append({
            "id": eid,
            "exerciseType": "synonym-sprint",
            "part": 7,
            "theme": unit,
            "unitId": unit,
            "characterId": char_id,
            "mode": mode,
            "promptFr": "Trouve le synonyme",
            "targetWord": target,
            "choices": [
                {"word": w, "hintFr": h, "icon": ic} for (w, h, ic) in choices_raw
            ],
            "correctIndex": cidx,
            "translationFr": f"{target} = {choices_raw[cidx][0]} ({choices_raw[cidx][1]})",
            "accent": accent,
            "voice": voice,
            "explanationFr": expl_fr,
        })
        added += 1

    data["exercises"] = exercises
    data["count"] = len(exercises)
    EXERCISES_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"added={added}, total={len(exercises)}")


if __name__ == "__main__":
    main()
