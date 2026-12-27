#!/usr/bin/env python3
"""Add 1 idempotent `tap-to-speak` exercise per unit (14 units total) to exercises.json."""

from __future__ import annotations

import json
from pathlib import Path

CHARACTERS = [
    ("alex-us", "US", "en-US-AndrewNeural"),
    ("claire-uk", "UK", "en-GB-SoniaNeural"),
    ("liam-ca", "CA", "en-CA-LiamNeural"),
    ("maya-au", "AU", "en-AU-NatashaNeural"),
    ("kenji-us", "US", "en-US-ChristopherNeural"),
    ("sofia-uk", "UK", "en-GB-LibbyNeural"),
]

ITEMS = [
    (
        "foundations",
        "Could you please repeat that?",
        "Pourriez-vous répéter cela s'il vous plaît ?",
        "Formule de politesse essentielle en réunion ou au téléphone.",
        {"repeat": "répéter", "please": "s'il vous plaît"},
        ["send", "cancel", "meeting"],
    ),
    (
        "general-business",
        "We need to finalize the contract today.",
        "Nous devons finaliser le contrat aujourd'hui.",
        "« finalize the contract » est une collocation fréquente en Part 5 et 7.",
        {"finalize": "finaliser", "contract": "contrat", "today": "aujourd'hui"},
        ["delay", "invoice", "manager"],
    ),
    (
        "offices",
        "The printer on the second floor is out of paper.",
        "L'imprimante du deuxième étage n'a plus de papier.",
        "Phrase typique de la vie de bureau pour signaler un problème matériel.",
        {"printer": "imprimante", "floor": "étage", "paper": "papier"},
        ["elevator", "meeting", "closed"],
    ),
    (
        "personnel",
        "Please send your resume before Friday afternoon.",
        "Veuillez envoyer votre CV avant vendredi après-midi.",
        "En anglais américain, « resume » désigne le CV.",
        {"resume": "CV", "before": "avant", "afternoon": "après-midi"},
        ["office", "salary", "Monday"],
    ),
    (
        "purchasing",
        "Our order will arrive next Tuesday morning.",
        "Notre commande arrivera mardi matin prochain.",
        "Structure future simple très courante pour les délais de livraison.",
        {"order": "commande", "arrive": "arriver", "morning": "matin"},
        ["refund", "package", "delayed"],
    ),
    (
        "travel",
        "My flight has been delayed by two hours.",
        "Mon vol a été retardé de deux heures.",
        "Voix passive « has been delayed » indispensable en contexte voyage.",
        {"flight": "vol", "delayed": "retardé", "hours": "heures"},
        ["train", "canceled", "hotel"],
    ),
    (
        "dining-out",
        "I would like to book a table for four.",
        "Je voudrais réserver une table pour quatre personnes.",
        "Expression polie pour faire une réservation de déjeuner d'affaires.",
        {"book": "réserver", "table": "table"},
        ["menu", "invoice", "cancel"],
    ),
    (
        "finance-budgeting",
        "The quarterly report shows strong revenue growth.",
        "Le rapport trimestriel montre une forte croissance du chiffre d'affaires.",
        "Vocabulaire financier clé : quarterly report, revenue, growth.",
        {"quarterly": "trimestriel", "report": "rapport", "revenue": "chiffre d'affaires", "growth": "croissance"},
        ["loss", "salary", "budget"],
    ),
    (
        "corporate-dev",
        "We are expanding into three new markets.",
        "Nous nous développons sur trois nouveaux marchés.",
        "Le présent continu exprime ici une stratégie en cours.",
        {"expanding": "se développer", "markets": "marchés"},
        ["closing", "offices", "clients"],
    ),
    (
        "manufacturing",
        "Safety helmets are required on the factory floor.",
        "Les casques de sécurité sont obligatoires dans l'atelier.",
        "« are required » exprime une obligation en voix passive.",
        {"safety": "sécurité", "helmets": "casques", "required": "obligatoires", "factory": "usine"},
        ["optional", "office", "closed"],
    ),
    (
        "technical-areas",
        "Please update your password before logging in.",
        "Veuillez mettre à jour votre mot de passe avant de vous connecter.",
        "Après la préposition « before », on utilise la forme en -ing.",
        {"update": "mettre à jour", "password": "mot de passe", "logging": "se connecter"},
        ["delete", "screen", "network"],
    ),
    (
        "housing-property",
        "The office lease expires at the end of May.",
        "Le bail du bureau expire à la fin du mois de mai.",
        "« lease » (bail) et « expire » (expirer) reviennent très souvent en immobilier.",
        {"lease": "bail", "expires": "expire"},
        ["starts", "invoice", "building"],
    ),
    (
        "health",
        "Your dental appointment is confirmed for Monday.",
        "Votre rendez-vous chez le dentiste est confirmé pour lundi.",
        "« appointment » s'emploie pour un rendez-vous médical ou professionnel.",
        {"appointment": "rendez-vous", "confirmed": "confirmé"},
        ["canceled", "meeting", "clinic"],
    ),
    (
        "entertainment",
        "The annual conference starts at nine o'clock.",
        "La conférence annuelle commence à neuf heures.",
        "Le présent simple s'utilise pour les horaires officiels.",
        {"annual": "annuelle", "conference": "conférence", "starts": "commence"},
        ["ends", "dinner", "tomorrow"],
    ),
]


def main() -> int:
    path = Path("public/data/interactive/exercises.json")
    data = json.loads(path.read_text(encoding="utf-8"))
    exercises = data.get("exercises", [])
    existing_ids = {e.get("id") for e in exercises}

    added = 0
    for idx, (unit_id, sentence, trans_fr, expl_fr, glossary, distractors) in enumerate(ITEMS):
        ex_id = f"{unit_id}-speak-1"
        if ex_id in existing_ids:
            continue
        char_id, accent, voice = CHARACTERS[idx % len(CHARACTERS)]
        exercises.append(
            {
                "id": ex_id,
                "exerciseType": "tap-to-speak",
                "part": 3,
                "theme": unit_id,
                "unitId": unit_id,
                "characterId": char_id,
                "accent": accent,
                "voice": voice,
                "promptFr": "Répète ce que tu entends",
                "sentence": sentence,
                "translationFr": trans_fr,
                "explanationFr": expl_fr,
                "glossary": glossary,
                "distractors": distractors,
            }
        )
        added += 1

    data["exercises"] = exercises
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Added {added} tap-to-speak exercises. Total exercises: {len(exercises)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
