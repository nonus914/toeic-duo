#!/usr/bin/env python3
"""Add 28 unique `visual-match` exercises (2 per unit) and 14 TOEIC Business Stories (1 per unit).

Idempotent:
- Replaces any existing `vm-*` entries in public/data/interactive/exercises.json.
- Writes public/data/stories/toeic_stories.json cleanly.
- Strictly enforces canonical cast member <-> accent <-> neural voice mapping.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

EXERCISES_PATH = Path("public/data/interactive/exercises.json")
STORIES_PATH = Path("public/data/stories/toeic_stories.json")

CAST: dict[str, tuple[str, str]] = {
    "alex-us": ("US", "en-US-AndrewNeural"),
    "kenji-us": ("US", "en-US-ChristopherNeural"),
    "claire-uk": ("UK", "en-GB-SoniaNeural"),
    "sofia-uk": ("UK", "en-GB-LibbyNeural"),
    "liam-ca": ("CA", "en-CA-LiamNeural"),
    "maya-au": ("AU", "en-AU-NatashaNeural"),
}

VALID_ILLUSTRATIONS = {
    "laptop", "contract", "meeting", "calendar", "badge", "resume", "briefcase", "presentation",
    "airplane", "suitcase", "train", "hotel", "delivery-box", "warehouse", "map-pin", "passport",
    "invoice", "credit-card", "chart-up", "calculator", "receipt", "piggy-bank", "shopping-bag", "discount-tag",
    "coffee-cup", "restaurant-menu", "wrench", "server", "headphones-desk", "megaphone", "building", "safety-helmet",
}

# 28 unique visual-match exercises: (unitId, idx, charId, targetWord, translationFr, correctIndex, choices[(label, ill)], explanationFr, glossary)
VISUAL_MATCH_SPECS: list[tuple[Any, ...]] = [
    ("foundations", 1, "alex-us", "appointment calendar", "calendrier de rendez-vous", 0,
     [("Calendar", "calendar"), ("Laptop", "laptop"), ("Suitcase", "suitcase"), ("Receipt", "receipt")],
     "« Calendar » désigne le calendrier ou l’agenda professionnel.", {"appointment": "rendez-vous", "calendar": "calendrier"}),
    ("foundations", 2, "claire-uk", "job resume", "CV professionnel", 1,
     [("Passport", "passport"), ("Resume", "resume"), ("Menu", "restaurant-menu"), ("Wrench", "wrench")],
     "« Resume » (ou CV) correspond au document présentant votre parcours.", {"resume": "CV"}),

    ("general-business", 1, "liam-ca", "signed contract", "contrat signé", 2,
     [("Coffee cup", "coffee-cup"), ("Building", "building"), ("Contract", "contract"), ("Train", "train")],
     "« Contract » désigne l’accord écrit signé entre deux parties.", {"signed": "signé", "contract": "contrat"}),
    ("general-business", 2, "maya-au", "quarterly presentation", "présentation trimestrielle", 3,
     [("Helmet", "safety-helmet"), ("Delivery box", "delivery-box"), ("Credit card", "credit-card"), ("Presentation", "presentation")],
     "« Presentation » renvoie au support visuel de réunion.", {"quarterly": "trimestriel", "presentation": "présentation"}),

    ("offices", 1, "kenji-us", "office laptop", "ordinateur portable de bureau", 0,
     [("Laptop", "laptop"), ("Hotel", "hotel"), ("Warehouse", "warehouse"), ("Discount tag", "discount-tag")],
     "« Laptop » signifie ordinateur portable.", {"laptop": "ordinateur portable"}),
    ("offices", 2, "sofia-uk", "team meeting", "réunion d’équipe", 1,
     [("Map pin", "map-pin"), ("Meeting", "meeting"), ("Calculator", "calculator"), ("Airplane", "airplane")],
     "« Meeting » correspond à une réunion autour d’une table.", {"meeting": "réunion", "team": "équipe"}),

    ("personnel", 1, "claire-uk", "employee badge", "badge employé", 2,
     [("Shopping bag", "shopping-bag"), ("Server", "server"), ("ID Badge", "badge"), ("Piggy bank", "piggy-bank")],
     "« Badge » est le titre d’accès nominatif porté par le personnel.", {"employee": "employé", "badge": "badge"}),
    ("personnel", 2, "alex-us", "leather briefcase", "mallette professionnelle", 3,
     [("Invoice", "invoice"), ("Coffee cup", "coffee-cup"), ("Train", "train"), ("Briefcase", "briefcase")],
     "« Briefcase » est la mallette ou serviette de travail.", {"briefcase": "mallette"}),

    ("purchasing", 1, "liam-ca", "delivery box", "colis de livraison", 0,
     [("Delivery box", "delivery-box"), ("Headphones", "headphones-desk"), ("Passport", "passport"), ("Calendar", "calendar")],
     "« Delivery box » désigne le carton ou colis expédié.", {"delivery": "livraison", "box": "colis / carton"}),
    ("purchasing", 2, "maya-au", "discount tag", "étiquette de remise", 1,
     [("Building", "building"), ("Discount tag", "discount-tag"), ("Wrench", "wrench"), ("Meeting", "meeting")],
     "« Discount tag » indique une promotion ou réduction de prix.", {"discount": "remise"}),

    ("travel", 1, "sofia-uk", "direct flight", "vol direct", 2,
     [("Laptop", "laptop"), ("Chart up", "chart-up"), ("Airplane", "airplane"), ("Receipt", "receipt")],
     "« Flight » correspond au trajet en avion.", {"direct": "direct", "flight": "vol"}),
    ("travel", 2, "kenji-us", "rolling suitcase", "valise à roulettes", 3,
     [("Server", "server"), ("Contract", "contract"), ("Megaphone", "megaphone"), ("Suitcase", "suitcase")],
     "« Suitcase » signifie valise ou bagage de voyage.", {"suitcase": "valise"}),

    ("dining-out", 1, "maya-au", "morning coffee", "café du matin", 0,
     [("Coffee cup", "coffee-cup"), ("Invoice", "invoice"), ("Safety helmet", "safety-helmet"), ("Warehouse", "warehouse")],
     "« Coffee » correspond à la tasse de café de la pause.", {"morning": "matin", "coffee": "café"}),
    ("dining-out", 2, "alex-us", "restaurant menu", "carte du restaurant", 1,
     [("Passport", "passport"), ("Menu", "restaurant-menu"), ("Calculator", "calculator"), ("Briefcase", "briefcase")],
     "« Menu » présente les plats proposés au restaurant.", {"menu": "menu / carte"}),

    ("finance-budgeting", 1, "liam-ca", "monthly invoice", "facture mensuelle", 2,
     [("Suitcase", "suitcase"), ("Train", "train"), ("Invoice", "invoice"), ("Meeting", "meeting")],
     "« Invoice » est la facture envoyée au client pour paiement.", {"monthly": "mensuel", "invoice": "facture"}),
    ("finance-budgeting", 2, "claire-uk", "revenue chart", "graphique du chiffre d’affaires", 3,
     [("Wrench", "wrench"), ("Hotel", "hotel"), ("Badge", "badge"), ("Chart up", "chart-up")],
     "« Chart » représente visuellement la hausse du chiffre d’affaires.", {"revenue": "chiffre d’affaires", "chart": "graphique"}),

    ("corporate-dev", 1, "sofia-uk", "company headquarters", "siège social de l’entreprise", 0,
     [("Building", "building"), ("Receipt", "receipt"), ("Coffee cup", "coffee-cup"), ("Airplane", "airplane")],
     "« Headquarters » désigne le bâtiment principal de l’entreprise.", {"headquarters": "siège social"}),
    ("corporate-dev", 2, "alex-us", "product launch", "lancement de produit", 1,
     [("Piggy bank", "piggy-bank"), ("Megaphone", "megaphone"), ("Calendar", "calendar"), ("Suitcase", "suitcase")],
     "« Megaphone » symbolise l’annonce publique d’un lancement.", {"launch": "lancement"}),

    ("manufacturing", 1, "liam-ca", "safety helmet", "casque de sécurité", 2,
     [("Laptop", "laptop"), ("Menu", "restaurant-menu"), ("Safety helmet", "safety-helmet"), ("Credit card", "credit-card")],
     "« Safety helmet » est le casque de protection obligatoire sur chantier ou en usine.", {"safety": "sécurité", "helmet": "casque"}),
    ("manufacturing", 2, "kenji-us", "storage warehouse", "entrepôt de stockage", 3,
     [("Resume", "resume"), ("Map pin", "map-pin"), ("Discount tag", "discount-tag"), ("Warehouse", "warehouse")],
     "« Warehouse » désigne l’entrepôt où sont stockées les marchandises.", {"storage": "stockage", "warehouse": "entrepôt"}),

    ("technical-areas", 1, "kenji-us", "backup server", "serveur de sauvegarde", 0,
     [("Server", "server"), ("Shopping bag", "shopping-bag"), ("Hotel", "hotel"), ("Passport", "passport")],
     "« Server » représente l’unité informatique hébergeant les données.", {"backup": "sauvegarde", "server": "serveur"}),
    ("technical-areas", 2, "maya-au", "repair wrench", "clé de réparation", 1,
     [("Presentation", "presentation"), ("Wrench", "wrench"), ("Briefcase", "briefcase"), ("Invoice", "invoice")],
     "« Wrench » est l’outil de maintenance technique.", {"repair": "réparation", "wrench": "clé"}),

    ("housing-property", 1, "claire-uk", "hotel reservation", "réservation d’hôtel", 2,
     [("Calculator", "calculator"), ("Delivery box", "delivery-box"), ("Hotel", "hotel"), ("Laptop", "laptop")],
     "« Hotel » correspond à l’établissement réservé pour le séjour.", {"reservation": "réservation", "hotel": "hôtel"}),
    ("housing-property", 2, "sofia-uk", "office location", "emplacement du bureau", 3,
     [("Credit card", "credit-card"), ("Badge", "badge"), ("Piggy bank", "piggy-bank"), ("Map pin", "map-pin")],
     "« Location » désigne l’adresse ou le point exact sur la carte.", {"location": "emplacement"}),

    ("health", 1, "maya-au", "support desk", "centre d’assistance téléphonique", 0,
     [("Headphones", "headphones-desk"), ("Suitcase", "suitcase"), ("Warehouse", "warehouse"), ("Train", "train")],
     "« Support desk » évoque le casque d’écoute du service d’aide.", {"support": "assistance"}),
    ("health", 2, "liam-ca", "expense receipt", "reçu de dépenses", 1,
     [("Megaphone", "megaphone"), ("Receipt", "receipt"), ("Safety helmet", "safety-helmet"), ("Building", "building")],
     "« Receipt » est le justificatif nécessaire pour un remboursement.", {"expense": "dépense", "receipt": "reçu"}),

    ("entertainment", 1, "alex-us", "event shopping bag", "sac de commande événement", 2,
     [("Server", "server"), ("Wrench", "wrench"), ("Shopping bag", "shopping-bag"), ("Calendar", "calendar")],
     "« Shopping bag » symbolise les achats et goodies d’un événement.", {"event": "événement"}),
    ("entertainment", 2, "sofia-uk", "express train", "train express", 3,
     [("Coffee cup", "coffee-cup"), ("Contract", "contract"), ("Calculator", "calculator"), ("Train", "train")],
     "« Train » correspond au transport ferroviaire pour se rendre au lieu.", {"express": "rapide", "train": "train"}),
]


def build_visual_match_exercises() -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for unit_id, idx, char_id, target_word, trans_fr, correct_idx, choices, expl_fr, glossary in VISUAL_MATCH_SPECS:
        accent, voice = CAST[char_id]
        ex_id = f"vm-{unit_id}-{idx}"
        formatted_choices = []
        for label, ill in choices:
            assert ill in VALID_ILLUSTRATIONS, f"Invalid illustration: {ill}"
            formatted_choices.append({"label": label, "illustration": ill})
        items.append({
            "id": ex_id,
            "exerciseType": "visual-match",
            "part": 1 if idx == 1 else 2,
            "theme": unit_id,
            "unitId": unit_id,
            "characterId": char_id,
            "accent": accent,
            "voice": voice,
            "promptFr": "Choisis l’illustration correspondante",
            "targetWord": target_word,
            "audioUrl": f"/audio/interactive/{ex_id}.mp3",
            "choices": formatted_choices,
            "correctIndex": correct_idx,
            "translationFr": trans_fr,
            "explanationFr": expl_fr,
            "glossary": glossary,
        })
    return items


# 14 concise, realistic TOEIC Part 3/4 Stories (1 per unit, 2 characters, 6 lines, 3 interleaved questions)
STORY_SPECS: list[dict[str, Any]] = [
    {
        "id": "story-foundations",
        "unitId": "foundations",
        "titleFr": "Premier jour au bureau",
        "subtitleFr": "Accueil, badge et planning du matin",
        "illustration": "calendar",
        "cefrLevel": "A2/B1",
        "cast": ["alex-us", "claire-uk"],
        "glossary": {"badge": "badge", "schedule": "planning", "meeting": "réunion", "briefing": "point rapide"},
        "lines": [
            ("alex-us", "left", "Welcome to the team, Claire! Did you receive your badge at reception?", "Bienvenue dans l'équipe, Claire ! As-tu reçu ton badge à l'accueil ?"),
            ("claire-uk", "right", "Yes, thank you. Where is our morning briefing scheduled?", "Oui, merci. Où est prévu notre point rapide du matin ?"),
            ("alex-us", "left", "Room 302 on the third floor. It starts at nine thirty sharp.", "Salle 302 au troisième étage. Ça commence à 9h30 précises."),
            ("claire-uk", "right", "Great, I will bring my laptop and the onboarding schedule.", "Super, j'apporterai mon ordinateur portable et le planning d'intégration."),
            ("alex-us", "left", "Perfect. Afterward, we can grab a quick coffee together.", "Parfait. Ensuite, on pourra prendre un café rapide ensemble."),
            ("claire-uk", "right", "That sounds wonderful. See you in ten minutes!", "C'est une excellente idée. À tout de suite dans dix minutes !"),
        ],
        "questions": [
            (1, "mcq", "Où Claire a-t-elle récupéré son badge ?", ["À l'accueil", "Salle 302", "À la cafétéria", "Par courrier"], 0, "À l'accueil (reception).", "Alex mentionne « at reception » dès la première réplique."),
            (3, "missing-word", "Complète : It starts at nine ___ sharp.", ["fifteen", "thirty", "forty", "o'clock"], 1, "À 9h30 précises.", "Alex indique « nine thirty sharp »."),
            (5, "next-line", "Que vont-ils faire après le briefing ?", ["Rentrer chez eux", "Prendre un café", "Changer de salle", "Signer un contrat"], 1, "Prendre un café ensemble.", "Alex propose « grab a quick coffee together »."),
        ],
    },
    {
        "id": "story-general-business",
        "unitId": "general-business",
        "titleFr": "Renouvellement de contrat express",
        "subtitleFr": "Négociation client et échéance",
        "illustration": "contract",
        "cefrLevel": "A2/B1",
        "cast": ["liam-ca", "maya-au"],
        "glossary": {"contract": "contrat", "deadline": "échéance", "discount": "remise", "renew": "renouveler"},
        "lines": [
            ("liam-ca", "left", "Maya, the client wants to renew the annual contract this week.", "Maya, le client veut renouveler le contrat annuel cette semaine."),
            ("maya-au", "right", "That is great news! Did they ask about the five percent discount?", "Excellente nouvelle ! Ont-ils posé la question sur la remise de 5 % ?"),
            ("liam-ca", "left", "Yes, they accepted if we send the final version before Friday.", "Oui, ils ont accepté si nous envoyons la version finale avant vendredi."),
            ("maya-au", "right", "I can update the pricing table and email it this afternoon.", "Je peux mettre à jour le tableau de tarifs et l'envoyer cet après-midi."),
            ("liam-ca", "left", "Please copy the legal team so they can verify the deadline clause.", "Merci de mettre l'équipe juridique en copie pour vérifier la clause d'échéance."),
            ("maya-au", "right", "Will do. I will send you a message once it is out.", "C'est noté. Je t'envoie un message dès que c'est parti."),
        ],
        "questions": [
            (1, "mcq", "Quel est le pourcentage de remise évoqué ?", ["2 %", "5 %", "10 %", "15 %"], 1, "5 % de remise.", "Maya parle de « five percent discount »."),
            (3, "missing-word", "Quelle échéance le client fixe-t-il ?", ["Before Monday", "Before Friday", "Next month", "Tomorrow morning"], 1, "Avant vendredi.", "Liam dit « before Friday »."),
            (5, "next-line", "Qui doit être mis en copie de l'e-mail ?", ["Les RH", "Le support IT", "L'équipe juridique", "La logistique"], 2, "L'équipe juridique (legal team).", "Liam demande de mettre « the legal team » en copie."),
        ],
    },
    {
        "id": "story-offices",
        "unitId": "offices",
        "titleFr": "Imprimante en panne avant le comité",
        "subtitleFr": "Support technique et solution rapide",
        "illustration": "laptop",
        "cefrLevel": "A2/B1",
        "cast": ["kenji-us", "sofia-uk"],
        "glossary": {"printer": "imprimante", "copies": "exemplaires", "boardroom": "salle du conseil", "maintenance": "maintenance"},
        "lines": [
            ("sofia-uk", "left", "Kenji, the printer on the second floor stopped working again.", "Kenji, l'imprimante du deuxième étage est encore en panne."),
            ("kenji-us", "right", "Oh no, is there a paper jam or an error code on screen?", "Oh non, y a-t-il un bourrage papier ou un code d'erreur à l'écran ?"),
            ("sofia-uk", "left", "It shows a network error, and I need twenty copies for the meeting.", "Elle affiche une erreur réseau, et j'ai besoin de vingt exemplaires pour la réunion."),
            ("kenji-us", "right", "Use the backup printer in the east wing. I already connected your laptop.", "Utilise l'imprimante de secours dans l'aile est. J'ai déjà connecté ton PC."),
            ("sofia-uk", "left", "Thank you so much! Can you also call maintenance later today?", "Merci beaucoup ! Peux-tu aussi appeler la maintenance plus tard ?"),
            ("kenji-us", "right", "Sure, I just submitted a ticket and they will check it at two.", "Bien sûr, je viens d'ouvrir un ticket, ils passeront à 14h."),
        ],
        "questions": [
            (1, "mcq", "Quel problème Sofia rencontre-t-elle ?", ["Panne de PC", "Imprimante en panne", "Wi-Fi coupé", "Salle fermée"], 1, "L'imprimante du 2e étage ne fonctionne plus.", "Elle annonce « the printer on the second floor stopped working »."),
            (3, "missing-word", "Combien d'exemplaires Sofia doit-elle imprimer ?", ["Ten", "Fifteen", "Twenty", "Thirty"], 2, "Vingt exemplaires.", "Sofia a besoin de « twenty copies »."),
            (5, "next-line", "À quelle heure la maintenance doit-elle passer ?", ["À midi", "À 14h", "À 16h", "Demain"], 1, "À 14h.", "Kenji indique « check it at two »."),
        ],
    },
    {
        "id": "story-personnel",
        "unitId": "personnel",
        "titleFr": "Entretien surprise à Londres",
        "subtitleFr": "Recrutement et évaluation de candidat",
        "illustration": "resume",
        "cefrLevel": "A2/B1",
        "cast": ["claire-uk", "liam-ca"],
        "glossary": {"applicant": "candidat", "resume": "CV", "interview": "entretien", "position": "poste"},
        "lines": [
            ("claire-uk", "left", "Liam, our final applicant arrived ten minutes early in the lobby.", "Liam, notre dernier candidat est arrivé avec dix minutes d'avance dans le hall."),
            ("liam-ca", "right", "Impressive! Let me grab his resume from my desk right away.", "Impressionnant ! Laisse-moi récupérer son CV sur mon bureau tout de suite."),
            ("claire-uk", "left", "He has six years of experience managing supply chain teams.", "Il a six ans d'expérience dans la gestion d'équipes logistiques."),
            ("liam-ca", "right", "That matches the open position perfectly. Shall we start in Room B?", "Cela correspond parfaitement au poste ouvert. On commence en salle B ?"),
            ("claire-uk", "left", "Yes, and remember to ask about his availability next month.", "Oui, et pense à lui demander ses disponibilités le mois prochain."),
            ("liam-ca", "right", "Good reminder. Let's greet him together.", "Bon rappel. Allons l'accueillir ensemble."),
        ],
        "questions": [
            (1, "mcq", "Où attend le candidat ?", ["Dans le hall", "En salle B", "Au parking", "En visioconférence"], 0, "Dans le hall (lobby).", "Claire indique « in the lobby »."),
            (3, "missing-word", "Combien d'années d'expérience possède-t-il ?", ["Three", "Four", "Six", "Ten"], 2, "Six ans.", "Claire dit « six years of experience »."),
            (5, "next-line", "Que doivent-ils vérifier pendant l'entretien ?", ["Son passeport", "Ses disponibilités", "Son badge", "Son vol"], 1, "Ses disponibilités le mois prochain.", "Claire mentionne « his availability next month »."),
        ],
    },
    {
        "id": "story-purchasing",
        "unitId": "purchasing",
        "titleFr": "Retard de livraison à Lyon",
        "subtitleFr": "Suivi de colis et solution client",
        "illustration": "delivery-box",
        "cefrLevel": "B1/B2",
        "cast": ["alex-us", "maya-au"],
        "glossary": {"shipment": "expédition", "warehouse": "entrepôt", "delayed": "retardé", "courier": "coursier"},
        "lines": [
            ("maya-au", "left", "Alex, the shipment to our Lyon warehouse is delayed by one day.", "Alex, l'expédition vers notre entrepôt de Lyon a un jour de retard."),
            ("alex-us", "right", "Why did it get held up? Did the courier report a weather issue?", "Pourquoi a-t-elle été bloquée ? Le coursier a signalé un souci météo ?"),
            ("maya-au", "left", "No, the truck needed an unexpected brake inspection this morning.", "Non, le camion a dû passer une inspection de freins imprévue ce matin."),
            ("alex-us", "right", "Understood. Let's notify the Lyon manager before noon so they can adjust.", "Compris. Prévenons le responsable de Lyon avant midi pour qu'il s'adapte."),
            ("maya-au", "left", "I also offered a ten percent discount on their next order.", "J'ai aussi proposé une remise de dix pour cent sur leur prochaine commande."),
            ("alex-us", "right", "Smart move. That will keep the customer happy.", "Excellente initiative. Cela gardera le client satisfait."),
        ],
        "questions": [
            (1, "mcq", "Quel est le retard annoncé pour Lyon ?", ["2 heures", "1 jour", "3 jours", "1 semaine"], 1, "Un jour de retard.", "Maya dit « delayed by one day »."),
            (3, "missing-word", "Quelle est la cause du retard ?", ["Weather issue", "Lost invoice", "Brake inspection", "Strike"], 2, "Une inspection de freins.", "Maya explique « unexpected brake inspection »."),
            (5, "next-line", "Quel geste commercial a été proposé ?", ["Un remboursement total", "10 % sur la prochaine commande", "Un vol offert", "Deux cartons bonus"], 1, "10 % de remise sur la prochaine commande.", "Maya cite « ten percent discount on their next order »."),
        ],
    },
    {
        "id": "story-travel",
        "unitId": "travel",
        "titleFr": "Réservation d'hôtel inversée",
        "subtitleFr": "Déplacement pro et changement de date",
        "illustration": "hotel",
        "cefrLevel": "B1/B2",
        "cast": ["sofia-uk", "alex-us"],
        "glossary": {"reservation": "réservation", "departure": "départ", "boarding": "embarquement", "luggage": "bagages"},
        "lines": [
            ("sofia-uk", "left", "Alex, I noticed my hotel reservation starts on Tuesday instead of Monday.", "Alex, j'ai remarqué que ma réservation d'hôtel commence mardi au lieu de lundi."),
            ("alex-us", "right", "Good catch! Your flight departure is definitely Monday evening.", "Bien vu ! Ton vol part bien lundi soir."),
            ("sofia-uk", "left", "Exactly. Could you call the hotel lobby to add one extra night?", "Exactement. Peux-tu appeler la réception de l'hôtel pour ajouter une nuit ?"),
            ("alex-us", "right", "I am on it. Do you need a single room or a quiet corner suite?", "Je m'en occupe. Tu préfères une chambre simple ou une suite calme au coin ?"),
            ("sofia-uk", "left", "A standard single room near the elevator is completely fine.", "Une chambre simple standard près de l'ascenseur me convient parfaitement."),
            ("alex-us", "right", "Done! They confirmed the update and waived the change fee.", "C'est fait ! Ils ont confirmé la mise à jour et annulé les frais."),
        ],
        "questions": [
            (1, "mcq", "Quel soir part le vol de Sofia ?", ["Dimanche soir", "Lundi soir", "Mardi soir", "Mercredi soir"], 1, "Lundi soir.", "Alex confirme « Monday evening »."),
            (3, "missing-word", "Que faut-il ajouter à la réservation ?", ["One extra night", "Breakfast buffet", "Airport taxi", "Two guests"], 0, "Une nuit supplémentaire.", "Sofia demande « add one extra night »."),
            (5, "next-line", "Qu'a fait l'hôtel concernant les frais de modification ?", ["Il les a doublés", "Il les a supprimés", "Il les a facturés", "Il a refusé"], 1, "Il les a supprimés (waived).", "Alex indique « waived the change fee »."),
        ],
    },
    {
        "id": "story-dining-out",
        "unitId": "dining-out",
        "titleFr": "Dîner clients à Sydney",
        "subtitleFr": "Choix du menu et contraintes alimentaires",
        "illustration": "restaurant-menu",
        "cefrLevel": "B1/B2",
        "cast": ["maya-au", "kenji-us"],
        "glossary": {"menu": "menu", "catering": "traiteur", "reservation": "réservation", "receipt": "reçu"},
        "lines": [
            ("maya-au", "left", "Kenji, I booked a table for six guests at Harbor Bistro tonight.", "Kenji, j'ai réservé une table pour six invités au Harbor Bistro ce soir."),
            ("kenji-us", "right", "Thanks! Did you check whether they offer vegetarian options on the menu?", "Merci ! As-tu vérifié s'ils proposent des plats végétariens à la carte ?"),
            ("maya-au", "left", "Yes, they have three vegetarian dishes and a gluten-free starter.", "Oui, ils ont trois plats végétariens et une entrée sans gluten."),
            ("kenji-us", "right", "Awesome. Remember to keep the itemized receipt for expense reimbursement.", "Génial. Pense à garder le reçu détaillé pour le remboursement des frais."),
            ("maya-au", "left", "Of course. Shall we walk there or take a cab from the hotel?", "Bien sûr. On y va à pied ou on prend un taxi depuis l'hôtel ?"),
            ("kenji-us", "right", "Let's walk — it is only ten minutes along the waterfront.", "Allons-y à pied, c'est à seulement dix minutes le long du quai."),
        ],
        "questions": [
            (1, "mcq", "Pour combien d'invités la table est-elle réservée ?", ["4", "5", "6", "8"], 2, "Pour 6 invités.", "Maya dit « for six guests »."),
            (3, "missing-word", "Pourquoi garder le reçu détaillé ?", ["For a refund", "For reimbursement", "For customs", "For a discount"], 1, "Pour le remboursement des frais.", "Kenji parle de « expense reimbursement »."),
            (5, "next-line", "Comment vont-ils se rendre au restaurant ?", ["En métro", "En taxi", "À pied", "En bus"], 2, "À pied (10 minutes).", "Kenji propose « Let's walk »."),
        ],
    },
    {
        "id": "story-finance-budgeting",
        "unitId": "finance-budgeting",
        "titleFr": "Facture en double au trimestre",
        "subtitleFr": "Comptabilité et validation budgétaire",
        "illustration": "invoice",
        "cefrLevel": "B1/B2",
        "cast": ["liam-ca", "claire-uk"],
        "glossary": {"invoice": "facture", "budget": "budget", "refund": "remboursement", "quarterly": "trimestriel"},
        "lines": [
            ("claire-uk", "left", "Liam, I spotted a duplicate invoice while reviewing the quarterly budget.", "Liam, j'ai repéré une facture en double en vérifiant le budget trimestriel."),
            ("liam-ca", "right", "Really? Which supplier sent the duplicate charge?", "Vraiment ? Quel fournisseur a envoyé la facturation en double ?"),
            ("claire-uk", "left", "NorthTech IT. Both invoices show the exact same amount of four thousand dollars.", "NorthTech IT. Les deux factures indiquent exactement quatre mille dollars."),
            ("liam-ca", "right", "Have we already paid the second one, or is it still pending?", "Avons-nous déjà payé la seconde, ou est-elle encore en attente ?"),
            ("claire-uk", "left", "It is still pending. I already asked accounting to cancel it.", "Elle est encore en attente. J'ai déjà demandé à la comptabilité de l'annuler."),
            ("liam-ca", "right", "Great catch! That saves us from requesting a refund later.", "Bien joué ! Cela nous évite de demander un remboursement plus tard."),
        ],
        "questions": [
            (1, "mcq", "Quel est le montant affiché sur la facture en double ?", ["400 $", "1 400 $", "4 000 $", "40 000 $"], 2, "4 000 dollars.", "Claire mentionne « four thousand dollars »."),
            (3, "missing-word", "Quel est le statut de la deuxième facture ?", ["Already paid", "Still pending", "Refunded", "Lost"], 1, "Encore en attente.", "Claire dit « still pending »."),
            (5, "next-line", "Quelle équipe doit annuler la facture ?", ["Les ventes", "La comptabilité", "Le marketing", "Les RH"], 1, "La comptabilité (accounting).", "Claire a prévenu « accounting »."),
        ],
    },
    {
        "id": "story-corporate-dev",
        "unitId": "corporate-dev",
        "titleFr": "Ouverture de filiale à Toronto",
        "subtitleFr": "Stratégie d'expansion et calendrier",
        "illustration": "presentation",
        "cefrLevel": "B1/B2",
        "cast": ["alex-us", "liam-ca"],
        "glossary": {"branch": "filiale", "expansion": "expansion", "revenue": "chiffre d'affaires", "launch": "lancement"},
        "lines": [
            ("alex-us", "left", "Liam, the board approved our plan to open a branch in Toronto.", "Liam, le conseil a approuvé notre projet d'ouvrir une filiale à Toronto."),
            ("liam-ca", "right", "Fantastic news! When is the official launch scheduled?", "Excellente nouvelle ! Quand le lancement officiel est-il prévu ?"),
            ("alex-us", "left", "Early September, right after the summer trade show.", "Début septembre, juste après le salon professionnel d'été."),
            ("liam-ca", "right", "Do we expect this expansion to boost quarterly revenue?", "Attendons-nous de cette expansion une hausse du chiffre d'affaires trimestriel ?"),
            ("alex-us", "left", "Yes, our chart projects a twelve percent increase within a year.", "Oui, notre graphique prévoit une hausse de douze pour cent en un an."),
            ("liam-ca", "right", "Count me in for the launch presentation next Monday!", "Compte sur moi pour la présentation de lancement lundi prochain !"),
        ],
        "questions": [
            (1, "mcq", "Dans quelle ville la nouvelle filiale ouvre-t-elle ?", ["Londres", "Sydney", "Toronto", "Lyon"], 2, "À Toronto.", "Alex parle de « branch in Toronto »."),
            (3, "missing-word", "Quand a lieu le lancement officiel ?", ["Early June", "Early September", "Late November", "January"], 1, "Début septembre.", "Alex indique « Early September »."),
            (5, "next-line", "Quelle croissance est prévue en un an ?", ["5 %", "8 %", "12 %", "20 %"], 2, "12 %.", "Alex cite « twelve percent increase »."),
        ],
    },
    {
        "id": "story-manufacturing",
        "unitId": "manufacturing",
        "titleFr": "Audit sécurité sur la chaîne",
        "subtitleFr": "Contrôle qualité et équipement",
        "illustration": "safety-helmet",
        "cefrLevel": "B2/C1",
        "cast": ["kenji-us", "liam-ca"],
        "glossary": {"inspection": "inspection", "helmet": "casque", "equipment": "équipement", "compliant": "conforme"},
        "lines": [
            ("kenji-us", "left", "Liam, the safety inspection team arrives on the factory floor at eight.", "Liam, l'équipe d'inspection sécurité arrive dans l'atelier à 8h."),
            ("liam-ca", "right", "All visitors already have a yellow safety helmet and clear goggles.", "Tous les visiteurs ont déjà un casque jaune et des lunettes de protection."),
            ("kenji-us", "left", "Good. Did we replace the worn conveyor belt on line four?", "Bien. Avons-nous remplacé le tapis usé sur la ligne quatre ?"),
            ("liam-ca", "right", "Yes, maintenance finished the replacement yesterday evening.", "Oui, la maintenance a terminé le remplacement hier soir."),
            ("kenji-us", "left", "Then every piece of equipment should be fully compliant today.", "Alors chaque équipement devrait être pleinement conforme aujourd'hui."),
            ("liam-ca", "right", "Agreed. Let's meet them at the north loading dock.", "D'accord. Allons les retrouver au quai de chargement nord."),
        ],
        "questions": [
            (1, "mcq", "À quelle heure arrive l'équipe d'inspection ?", ["À 7h", "À 8h", "À 9h", "À 10h"], 1, "À 8h.", "Kenji dit « arrives on the factory floor at eight »."),
            (3, "missing-word", "Quelle ligne a été réparée hier soir ?", ["Line two", "Line three", "Line four", "Line six"], 2, "La ligne quatre.", "Kenji vérifie « line four »."),
            (5, "next-line", "Où vont-ils retrouver les inspecteurs ?", ["Au parking sud", "À la cafétéria", "Au quai nord", "Au bureau RH"], 2, "Au quai de chargement nord.", "Liam propose « north loading dock »."),
        ],
    },
    {
        "id": "story-technical-areas",
        "unitId": "technical-areas",
        "titleFr": "Panne serveur avant la démo",
        "subtitleFr": "Incident IT et bascule cloud",
        "illustration": "server",
        "cefrLevel": "B2/C1",
        "cast": ["kenji-us", "maya-au"],
        "glossary": {"server": "serveur", "backup": "sauvegarde", "outage": "panne", "restore": "restaurer"},
        "lines": [
            ("maya-au", "left", "Kenji, our main staging server went offline ten minutes before the demo.", "Kenji, notre serveur de démo principal est tombé dix minutes avant la présentation."),
            ("kenji-us", "right", "Stay calm — I am switching traffic to the backup server right now.", "Reste calme, je bascule le trafic vers le serveur de sauvegarde tout de suite."),
            ("maya-au", "left", "How long until the database is fully synced?", "Combien de temps avant que la base de données soit totalement synchronisée ?"),
            ("kenji-us", "right", "About three minutes. The automated backup ran at six this morning.", "Environ trois minutes. La sauvegarde automatique a tourné à 6h ce matin."),
            ("maya-au", "left", "That is a lifesaver. I will stall the client with the overview slides.", "Tu nous sauves la mise. Je fais patienter le client avec les slides d'aperçu."),
            ("kenji-us", "right", "Green light! Everything is back online and running smoothly.", "Feu vert ! Tout est de nouveau en ligne et fonctionne parfaitement."),
        ],
        "questions": [
            (1, "mcq", "Quel incident s'est produit avant la démo ?", ["Batterie vide", "Serveur hors ligne", "Micro cassé", "Client absent"], 1, "Le serveur principal est hors ligne.", "Maya signale « went offline »."),
            (3, "missing-word", "Combien de temps dure la synchronisation ?", ["Three minutes", "Ten minutes", "Half an hour", "One hour"], 0, "Environ trois minutes.", "Kenji estime « About three minutes »."),
            (5, "next-line", "Comment Maya occupe-t-elle le client ?", ["Elle annule la réunion", "Elle montre les slides d'aperçu", "Elle change de salle", "Elle appelle le directeur"], 1, "Avec les slides d'aperçu.", "Elle dit « with the overview slides »."),
        ],
    },
    {
        "id": "story-housing-property",
        "unitId": "housing-property",
        "titleFr": "Visite des nouveaux bureaux",
        "subtitleFr": "Bail commercial et aménagements",
        "illustration": "building",
        "cefrLevel": "B2/C1",
        "cast": ["sofia-uk", "claire-uk"],
        "glossary": {"lease": "bail", "facility": "locaux", "parking": "parking", "relocate": "déménager"},
        "lines": [
            ("sofia-uk", "left", "Claire, this building has natural light and space for forty desks.", "Claire, cet immeuble a de la lumière naturelle et de la place pour quarante bureaux."),
            ("claire-uk", "right", "Yes, and it is only a five-minute walk from the main train station.", "Oui, et il est à seulement cinq minutes à pied de la gare principale."),
            ("sofia-uk", "left", "Did the landlord confirm the length of the commercial lease?", "Le propriétaire a-t-il confirmé la durée du bail commercial ?"),
            ("claire-uk", "right", "It is a three-year lease with an option to renew early.", "C'est un bail de trois ans avec une option de renouvellement anticipé."),
            ("sofia-uk", "left", "And what about underground parking for visiting clients?", "Et qu'en est-il du parking souterrain pour les clients en visite ?"),
            ("claire-uk", "right", "Twelve reserved spaces are included in the monthly rent.", "Douze places réservées sont incluses dans le loyer mensuel."),
        ],
        "questions": [
            (1, "mcq", "Combien de bureaux peuvent tenir dans les locaux ?", ["20", "30", "40", "60"], 2, "40 bureaux.", "Sofia cite « forty desks »."),
            (3, "missing-word", "Quelle est la durée du bail commercial ?", ["One year", "Two years", "Three years", "Five years"], 2, "Trois ans.", "Claire répond « three-year lease »."),
            (5, "next-line", "Combien de places de parking sont incluses ?", ["Six", "Ten", "Twelve", "Twenty"], 2, "Douze places.", "Claire indique « Twelve reserved spaces »."),
        ],
    },
    {
        "id": "story-health",
        "unitId": "health",
        "titleFr": "Atelier bien-être & ergonomie",
        "subtitleFr": "Programme santé et matériel audio",
        "illustration": "headphones-desk",
        "cefrLevel": "B2/C1",
        "cast": ["maya-au", "alex-us"],
        "glossary": {"workshop": "atelier", "benefits": "avantages sociaux", "available": "disponible", "staff": "personnel"},
        "lines": [
            ("maya-au", "left", "Alex, are you joining the ergonomics workshop this Thursday?", "Alex, participes-tu à l'atelier d'ergonomie ce jeudi ?"),
            ("alex-us", "right", "Yes, I registered yesterday. Will they demonstrate noise-canceling headphones?", "Oui, je me suis inscrit hier. Vont-ils présenter des casques antibruit ?"),
            ("maya-au", "left", "Definitely! Every department can request ergonomic chairs and headsets.", "Tout à fait ! Chaque service peut demander des chaises et casques ergonomiques."),
            ("alex-us", "right", "That is a fantastic benefit for staff working in open spaces.", "C'est un avantage génial pour le personnel en open space."),
            ("maya-au", "left", "Also, a physiotherapist will be available for ten-minute desk checks.", "De plus, un kinésithérapeute sera disponible pour des bilans de dix minutes."),
            ("alex-us", "right", "I will reserve a slot right after lunch.", "Je vais réserver un créneau juste après le déjeuner."),
        ],
        "questions": [
            (1, "mcq", "Quel jour a lieu l'atelier d'ergonomie ?", ["Mardi", "Mercredi", "Jeudi", "Vendredi"], 2, "Jeudi.", "Maya dit « this Thursday »."),
            (3, "missing-word", "Qui sera disponible pour des bilans de dix minutes ?", ["A doctor", "A physiotherapist", "A recruiter", "A technician"], 1, "Un kinésithérapeute.", "Maya mentionne « a physiotherapist »."),
            (5, "next-line", "Quand Alex souhaite-t-il réserver son créneau ?", ["Le matin", "Après le déjeuner", "En soirée", "La semaine suivante"], 1, "Juste après le déjeuner.", "Alex dit « right after lunch »."),
        ],
    },
    {
        "id": "story-entertainment",
        "unitId": "entertainment",
        "titleFr": "Conférence annuelle à Manchester",
        "subtitleFr": "Organisation, trajets et accueil public",
        "illustration": "megaphone",
        "cefrLevel": "B2/C1",
        "cast": ["sofia-uk", "kenji-us"],
        "glossary": {"conference": "conférence", "attendees": "participants", "venue": "lieu", "schedule": "programme"},
        "lines": [
            ("sofia-uk", "left", "Kenji, over three hundred attendees registered for our Manchester conference.", "Kenji, plus de trois cents participants se sont inscrits à notre conférence de Manchester."),
            ("kenji-us", "right", "Wow, that is a record! Are the welcome shopping bags packed?", "Waouh, c'est un record ! Les sacs de bienvenue sont-ils prêts ?"),
            ("sofia-uk", "left", "Almost — we just need to insert the printed venue map.", "Presque, il faut juste insérer le plan imprimé du lieu."),
            ("kenji-us", "right", "Great. By the way, my express train arrives at eight forty.", "Super. Au fait, mon train express arrive à 8h40."),
            ("sofia-uk", "left", "Perfect timing. The opening megaphone announcement starts at nine fifteen.", "Timing parfait. L'annonce d'ouverture commence à 9h15."),
            ("kenji-us", "right", "Then I will have plenty of time to test the main projector!", "Alors j'aurai largement le temps de tester le projecteur principal !"),
        ],
        "questions": [
            (1, "mcq", "Combien de participants se sont inscrits ?", ["Plus de 100", "Plus de 200", "Plus de 300", "Plus de 500"], 2, "Plus de 300 participants.", "Sofia dit « over three hundred attendees »."),
            (3, "missing-word", "À quelle heure arrive le train de Kenji ?", ["8:15", "8:40", "9:00", "9:15"], 1, "À 8h40.", "Kenji indique « eight forty »."),
            (5, "next-line", "Que veut tester Kenji en arrivant ?", ["Le Wi-Fi", "La climatisation", "Le projecteur principal", "Le micro"], 2, "Le projecteur principal.", "Kenji veut « test the main projector »."),
        ],
    },
]


def build_stories() -> list[dict[str, Any]]:
    stories: list[dict[str, Any]] = []
    for spec in STORY_SPECS:
        s_id = spec["id"]
        lines_out = []
        for idx, (sp_id, side, text, trans_fr) in enumerate(spec["lines"]):
            accent, voice = CAST[sp_id]
            line_id = f"{s_id}-l{idx + 1}"
            lines_out.append({
                "id": line_id,
                "speakerId": sp_id,
                "side": side,
                "accent": accent,
                "voice": voice,
                "text": text,
                "translationFr": trans_fr,
                "audioUrl": f"/audio/stories/{line_id}.mp3",
            })
        questions_out = []
        for after_idx, kind, prompt_fr, choices, correct_idx, trans_fr, expl_fr in spec["questions"]:
            questions_out.append({
                "afterLineIndex": after_idx,
                "kind": kind,
                "promptFr": prompt_fr,
                "choices": choices,
                "correctIndex": correct_idx,
                "translationFr": trans_fr,
                "explanationFr": expl_fr,
            })
        stories.append({
            "id": s_id,
            "unitId": spec["unitId"],
            "titleFr": spec["titleFr"],
            "subtitleFr": spec["subtitleFr"],
            "illustration": spec["illustration"],
            "cefrLevel": spec["cefrLevel"],
            "cast": spec["cast"],
            "glossary": spec["glossary"],
            "lines": lines_out,
            "questions": questions_out,
        })
    return stories


def main() -> None:
    payload = json.loads(EXERCISES_PATH.read_text(encoding="utf-8"))
    existing = [ex for ex in payload["exercises"] if not str(ex.get("id", "")).startswith("vm-")]
    vm_items = build_visual_match_exercises()
    payload["exercises"] = existing + vm_items
    EXERCISES_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    STORIES_PATH.parent.mkdir(parents=True, exist_ok=True)
    stories = build_stories()
    STORIES_PATH.write_text(
        json.dumps({"version": 1, "stories": stories}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Added {len(vm_items)} visual-match exercises (total={len(payload['exercises'])})")
    print(f"Wrote {len(stories)} TOEIC stories ({sum(len(s['lines']) for s in stories)} lines) to {STORIES_PATH}")


if __name__ == "__main__":
    main()
