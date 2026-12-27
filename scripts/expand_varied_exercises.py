#!/usr/bin/env python3
"""Idempotently expand `public/data/interactive/exercises.json` with +112 unique
curated Duolingo-style exercises (+8 per unit across all 14 TOEIC units:
2 `translate-sentence`, 2 `fill-gap-tiles`, 2 `type-missing-word`, 2 `synonym-sprint`),
raising the bank from 414 to 526 strictly disjoint exercises (>= 37 per unit).

Also assigns a consistent `characterId` across all existing exercises that lack one
(preserving speaker/accent/voice alignment for listening exercises).
"""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
EXERCISES_PATH = ROOT / "public" / "data" / "interactive" / "exercises.json"

CHAR_META: dict[str, tuple[str, str]] = {
    "alex-us": ("US", "en-US-AndrewNeural"),
    "kenji-us": ("US", "en-US-ChristopherNeural"),
    "claire-uk": ("UK", "en-GB-SoniaNeural"),
    "sofia-uk": ("UK", "en-GB-LibbyNeural"),
    "liam-ca": ("CA", "en-CA-LiamNeural"),
    "maya-au": ("AU", "en-AU-NatashaNeural"),
}

ALL_CHARS: list[str] = [
    "alex-us",
    "claire-uk",
    "liam-ca",
    "maya-au",
    "kenji-us",
    "sofia-uk",
]

SPEAKER_TO_CHAR: dict[str, str] = {
    "alex": "alex-us",
    "kenji": "kenji-us",
    "claire": "claire-uk",
    "sofia": "sofia-uk",
    "liam": "liam-ca",
    "maya": "maya-au",
}

ACCENT_TO_CHAR: dict[str, str] = {
    "US": "alex-us",
    "UK": "claire-uk",
    "CA": "liam-ca",
    "AU": "maya-au",
}

# 2 translate-sentence per unit (1 en-to-fr with audio, 1 fr-to-en)
EXTRA_TRANSLATE: list[tuple[str, str, str, list[str], list[str], str, str]] = [
    # foundations
    ("foundations", "en-to-fr", "Did you check your schedule for tomorrow morning?",
     ["Avez-vous", "vérifié", "votre", "planning", "pour", "demain", "matin ?"], ["hier", "contrat", "bureau"],
     "Avez-vous vérifié votre planning pour demain matin ?", "kenji-us"),
    ("foundations", "fr-to-en", "Nous avons envoyé la confirmation par e-mail.",
     ["We", "sent", "the", "confirmation", "by", "email."], ["received", "invoice", "tomorrow."],
     "Nous avons envoyé la confirmation par e-mail.", "maya-au"),
    # general-business
    ("general-business", "en-to-fr", "Both departments agreed to sign the revised contract.",
     ["Les", "deux", "services", "ont", "accepté", "de", "signer", "le", "contrat", "révisé."], ["refusé", "facture", "ancien."],
     "Les deux services ont accepté de signer le contrat révisé.", "liam-ca"),
    ("general-business", "fr-to-en", "La réunion aura lieu dans la salle B.",
     ["The", "meeting", "will", "take", "place", "in", "Room", "B."], ["flight", "yesterday", "hotel"],
     "La réunion aura lieu dans la salle B.", "sofia-uk"),
    # offices
    ("offices", "en-to-fr", "Please leave the signed copies at the reception desk.",
     ["Veuillez", "laisser", "les", "copies", "signées", "à", "l’accueil."], ["factures", "bureau", "demain."],
     "Veuillez laisser les copies signées à l’accueil.", "alex-us"),
    ("offices", "fr-to-en", "Les nouveaux badges sont prêts au rez-de-chaussée.",
     ["The", "new", "badges", "are", "ready", "on", "the", "ground", "floor."], ["old", "laptops", "closed"],
     "Les nouveaux badges sont prêts au rez-de-chaussée.", "claire-uk"),
    # personnel
    ("personnel", "en-to-fr", "The onboarding session starts promptly at nine o’clock.",
     ["La", "session", "d’intégration", "commence", "à", "neuf", "heures", "précises."], ["finit", "dix", "demain."],
     "La session d’intégration commence à neuf heures précises.", "kenji-us"),
    ("personnel", "fr-to-en", "Notre responsable approuvera vos congés demain.",
     ["Our", "manager", "will", "approve", "your", "leave", "tomorrow."], ["client", "cancel", "yesterday."],
     "Notre responsable approuvera vos congés demain.", "maya-au"),
    # purchasing
    ("purchasing", "en-to-fr", "We requested a revised quote from two local suppliers.",
     ["Nous", "avons", "demandé", "un", "devis", "révisé", "à", "deux", "fournisseurs", "locaux."], ["facture", "clients", "trois"],
     "Nous avons demandé un devis révisé à deux fournisseurs locaux.", "sofia-uk"),
    ("purchasing", "fr-to-en", "Une remise de dix pour cent est incluse.",
     ["A", "ten", "percent", "discount", "is", "included."], ["extra", "fee", "removed."],
     "Une remise de dix pour cent est incluse.", "alex-us"),
    # travel
    ("travel", "en-to-fr", "Shuttle buses depart from Terminal Two every twenty minutes.",
     ["Les", "navettes", "partent", "du", "terminal", "deux", "toutes", "les", "vingt", "minutes."], ["arrivent", "heures.", "gare"],
     "Les navettes partent du terminal deux toutes les vingt minutes.", "liam-ca"),
    ("travel", "fr-to-en", "Ma valise n’est pas arrivée avec le vol.",
     ["My", "suitcase", "did", "not", "arrive", "with", "the", "flight."], ["ticket", "delayed", "hotel"],
     "Ma valise n’est pas arrivée avec le vol.", "claire-uk"),
    # dining-out
    ("dining-out", "en-to-fr", "Vegetarian options are clearly marked on the dinner menu.",
     ["Les", "options", "végétariennes", "sont", "clairement", "indiquées", "sur", "la", "carte."], ["boissons", "facture", "midi."],
     "Les options végétariennes sont clairement indiquées sur la carte.", "maya-au"),
    ("dining-out", "fr-to-en", "Pourrions-nous recevoir l’addition séparément, s’il vous plaît ?",
     ["Could", "we", "receive", "separate", "checks,", "please?"], ["tables", "menus", "later?"],
     "Pourrions-nous recevoir l’addition séparément, s’il vous plaît ?", "kenji-us"),
    # finance-budgeting
    ("finance-budgeting", "en-to-fr", "Operating expenses declined steadily during the third quarter.",
     ["Les", "dépenses", "d’exploitation", "ont", "baissé", "régulièrement", "au", "troisième", "trimestre."], ["ventes", "augmenté", "premier"],
     "Les dépenses d’exploitation ont baissé régulièrement au troisième trimestre.", "alex-us"),
    ("finance-budgeting", "fr-to-en", "L’audit annuel sera terminé avant lundi.",
     ["The", "annual", "audit", "will", "be", "finished", "before", "Monday."], ["monthly", "invoice", "after"],
     "L’audit annuel sera terminé avant lundi.", "sofia-uk"),
    # corporate-dev
    ("corporate-dev", "en-to-fr", "Executives discussed entering three emerging markets this year.",
     ["Les", "dirigeants", "ont", "discuté", "d’entrer", "sur", "trois", "marchés", "émergents."], ["quitter", "deux", "anciens"],
     "Les dirigeants ont discuté d’entrer sur trois marchés émergents.", "claire-uk"),
    ("corporate-dev", "fr-to-en", "Le partenariat créera de nouveaux emplois locaux.",
     ["The", "partnership", "will", "create", "new", "local", "jobs."], ["merger", "close", "offices."],
     "Le partenariat créera de nouveaux emplois locaux.", "kenji-us"),
    # manufacturing
    ("manufacturing", "en-to-fr", "Protective helmets must be worn inside the assembly hall.",
     ["Les", "casques", "de", "protection", "doivent", "être", "portés", "dans", "l’atelier."], ["gants", "bureau.", "retirés"],
     "Les casques de protection doivent être portés dans l’atelier.", "liam-ca"),
    ("manufacturing", "fr-to-en", "La machine sera réparée cet après-midi.",
     ["The", "machine", "will", "be", "repaired", "this", "afternoon."], ["shipped", "morning.", "delayed"],
     "La machine sera réparée cet après-midi.", "maya-au"),
    # technical-areas
    ("technical-areas", "en-to-fr", "Scheduled server maintenance begins tonight at eleven o’clock.",
     ["La", "maintenance", "programmée", "du", "serveur", "commence", "ce", "soir", "à", "onze", "heures."], ["termine", "demain", "matin."],
     "La maintenance programmée du serveur commence ce soir à onze heures.", "sofia-uk"),
    ("technical-areas", "fr-to-en", "Veuillez redémarrer l’application après la mise à jour.",
     ["Please", "restart", "the", "application", "after", "the", "update."], ["delete", "before", "laptop."],
     "Veuillez redémarrer l’application après la mise à jour.", "alex-us"),
    # housing-property
    ("housing-property", "en-to-fr", "Parking spaces are reserved exclusively for building tenants.",
     ["Les", "places", "de", "parking", "sont", "réservées", "aux", "locataires", "de", "l’immeuble."], ["visiteurs", "clients", "bureau."],
     "Les places de parking sont réservées aux locataires de l’immeuble.", "maya-au"),
    ("housing-property", "fr-to-en", "La salle de conférence dispose d’une grande terrasse.",
     ["The", "conference", "room", "features", "a", "large", "terrace."], ["lobby", "small", "kitchen."],
     "La salle de conférence dispose d’une grande terrasse.", "liam-ca"),
    # health
    ("health", "en-to-fr", "Employees may book a free health screening this Friday.",
     ["Les", "employés", "peuvent", "réserver", "un", "bilan", "santé", "gratuit", "ce", "vendredi."], ["clients", "payant", "lundi."],
     "Les employés peuvent réserver un bilan santé gratuit ce vendredi.", "alex-us"),
    ("health", "fr-to-en", "Les nouvelles chaises améliorent le confort au bureau.",
     ["The", "new", "chairs", "improve", "office", "comfort."], ["old", "printers", "reduce"],
     "Les nouvelles chaises améliorent le confort au bureau.", "kenji-us"),
    # entertainment
    ("entertainment", "en-to-fr", "Guests can collect their event badges near the main entrance.",
     ["Les", "invités", "peuvent", "retirer", "leurs", "badges", "près", "de", "l’entrée", "principale."], ["billets", "sortie", "parking."],
     "Les invités peuvent retirer leurs badges près de l’entrée principale.", "claire-uk"),
    ("entertainment", "fr-to-en", "L’exposition restera ouverte jusqu’à dimanche soir.",
     ["The", "exhibition", "will", "remain", "open", "until", "Sunday", "evening."], ["closed", "Monday", "morning."],
     "L’exposition restera ouverte jusqu’à dimanche soir.", "liam-ca"),
]

# 2 fill-gap-tiles per unit
EXTRA_FILL_GAP: list[tuple[str, str, list[str], int, str, str, str]] = [
    # foundations
    ("foundations", "She _____ to the London branch twice a month.", ["travel", "travels", "traveling", "traveled"], 1, "agreement",
     "Elle se rend à l’agence de Londres deux fois par mois.", "alex-us"),
    ("foundations", "We haven’t received the payment _____.", ["already", "yet", "still", "since"], 1, "tense",
     "Nous n’avons pas encore reçu le paiement.", "liam-ca"),
    # general-business
    ("general-business", "_____ the heavy rain, the outdoor launch proceeded smoothly.", ["Although", "Despite", "Because", "Unless"], 1, "connector",
     "Malgré la forte pluie, le lancement en extérieur s’est bien déroulé.", "maya-au"),
    ("general-business", "Please read the contract _____ before signing it.", ["care", "careful", "carefully", "caring"], 2, "word-form",
     "Veuillez lire le contrat attentivement avant de le signer.", "kenji-us"),
    # offices
    ("offices", "The photocopier _____ repaired before noon tomorrow.", ["will be", "will", "being", "has"], 0, "passive",
     "Le photocopieur sera réparé avant midi demain.", "claire-uk"),
    ("offices", "Ms. Patel asked _____ to prepare the quarterly slides.", ["me", "I", "my", "mine"], 0, "pronoun",
     "Mme Patel m’a demandé de préparer les diapositives trimestrielles.", "liam-ca"),
    # personnel
    ("personnel", "Candidates _____ hold a valid certificate will be prioritized.", ["who", "which", "whose", "where"], 0, "relative-clause",
     "Les candidats qui possèdent un certificat valide seront prioritaires.", "sofia-uk"),
    ("personnel", "Mr. Garcia enjoys _____ new team members during onboarding.", ["train", "to train", "training", "trained"], 2, "gerund-infinitive",
     "M. Garcia apprécie de former les nouveaux membres pendant l’intégration.", "alex-us"),
    # purchasing
    ("purchasing", "All orders _____ over $500 qualify for express shipping.", ["place", "placing", "placed", "to place"], 2, "passive",
     "Toutes les commandes passées de plus de 500 $ bénéficient de l’expédition express.", "kenji-us"),
    ("purchasing", "Our warehouse stays stocked _____ peak holiday demand.", ["while", "during", "when", "since"], 1, "preposition",
     "Notre entrepôt reste approvisionné pendant la forte demande des fêtes.", "maya-au"),
    # travel
    ("travel", "If the flight is canceled, we _____ an earlier train.", ["take", "will take", "took", "taken"], 1, "tense",
     "Si le vol est annulé, nous prendrons un train plus tôt.", "claire-uk"),
    ("travel", "The hotel offers complimentary transfers _____ the airport.", ["from", "with", "over", "between"], 0, "preposition",
     "L’hôtel propose des transferts offerts depuis l’aéroport.", "sofia-uk"),
    # dining-out
    ("dining-out", "The chef recommended the _____ salmon with seasonal herbs.", ["grill", "grilled", "grilling", "grills"], 1, "adjective-ed-ing",
     "Le chef a recommandé le saumon grillé aux herbes de saison.", "alex-us"),
    ("dining-out", "Please let us know _____ any dietary restrictions in advance.", ["of", "at", "by", "on"], 0, "preposition",
     "Merci de nous informer de toute restriction alimentaire à l’avance.", "liam-ca"),
    # finance-budgeting
    ("finance-budgeting", "The CFO demanded that every invoice _____ audited carefully.", ["is", "be", "was", "are"], 1, "inversion-subjunctive",
     "Le directeur financier a exigé que chaque facture soit vérifiée avec soin.", "claire-uk"),
    ("finance-budgeting", "Profit margins grew _____ thanks to automated billing.", ["rapid", "rapidly", "rapidity", "most rapid"], 1, "word-form",
     "Les marges bénéficiaires ont augmenté rapidement grâce à la facturation automatisée.", "kenji-us"),
    # corporate-dev
    ("corporate-dev", "_____ the merger finalize early, bonuses will be paid in June.", ["Should", "Would", "Could", "Might"], 0, "inversion-subjunctive",
     "Si la fusion était finalisée tôt, les primes seraient versées en juin.", "maya-au"),
    ("corporate-dev", "The firm acquired a competitor _____ specializes in clean energy.", ["who", "which", "whom", "whose"], 1, "relative-clause",
     "L’entreprise a racheté un concurrent spécialisé dans l’énergie propre.", "alex-us"),
    # manufacturing
    ("manufacturing", "By Friday, technicians _____ installing the new conveyor belt.", ["finish", "finished", "will have finished", "finishing"], 2, "tense",
     "D’ici vendredi, les techniciens auront fini d’installer le nouveau convoyeur.", "sofia-uk"),
    ("manufacturing", "The batch was rejected due to _____ packaging.", ["damage", "damaging", "damaged", "damages"], 2, "adjective-ed-ing",
     "Le lot a été refusé en raison d’un emballage endommagé.", "liam-ca"),
    # technical-areas
    ("technical-areas", "Backup copies are stored automatically _____ the cloud.", ["at", "in", "by", "for"], 1, "preposition",
     "Les sauvegardes sont stockées automatiquement dans le cloud.", "maya-au"),
    ("technical-areas", "The system update is _____ simpler than the previous release.", ["much", "very", "so", "too"], 0, "word-form",
     "La mise à jour du système est bien plus simple que la version précédente.", "claire-uk"),
    # housing-property
    ("housing-property", "Tenants are responsible _____ keeping shared hallways clear.", ["for", "of", "with", "to"], 0, "preposition",
     "Les locataires sont responsables de garder les couloirs communs dégagés.", "kenji-us"),
    ("housing-property", "Either the electrician _____ the plumber will arrive at ten.", ["nor", "or", "and", "but"], 1, "connector",
     "Soit l’électricien soit le plombier arrivera à dix heures.", "sofia-uk"),
    # health
    ("health", "Regular breaks keep staff _____ throughout long shifts.", ["focus", "focusing", "focused", "focuses"], 2, "adjective-ed-ing",
     "Des pauses régulières permettent au personnel de rester concentré.", "liam-ca"),
    ("health", "The clinic will remain open _____ Saturday morning.", ["until", "through", "by", "on"], 3, "preposition",
     "La clinique restera ouverte samedi matin.", "maya-au"),
    # entertainment
    ("entertainment", "Attendees found the keynote speech remarkably _____.", ["inspire", "inspired", "inspiring", "inspiration"], 2, "adjective-ed-ing",
     "Les participants ont trouvé le discours d’ouverture remarquablement inspirant.", "alex-us"),
    ("entertainment", "The museum extended its hours _____ visitors could stay longer.", ["so that", "because of", "despite", "unless"], 0, "connector",
     "Le musée a prolongé ses horaires afin que les visiteurs puissent rester plus longtemps.", "kenji-us"),
]

# 2 type-missing-word per unit
EXTRA_TYPE_WORD: list[tuple[str, str, str, str, str, str]] = [
    ("foundations", "Please _____ my call as soon as you are free.", "return", "rappeler / retourner",
     "Veuillez me rappeler dès que vous êtes libre.", "maya-au"),
    ("foundations", "The training room is _____ on the second floor.", "located", "située",
     "La salle de formation est située au deuxième étage.", "sofia-uk"),
    ("general-business", "Please send us a brief _____ of the meeting notes.", "summary", "résumé",
     "Veuillez nous envoyer un bref résumé du compte-rendu de réunion.", "claire-uk"),
    ("general-business", "Both parties signed the final _____ yesterday.", "agreement", "accord / contrat",
     "Les deux parties ont signé l’accord final hier.", "liam-ca"),
    ("offices", "The main printer is currently out of _____.", "paper", "papier",
     "L’imprimante principale n’a actuellement plus de papier.", "alex-us"),
    ("offices", "Please place the confidential folder inside the locked _____.", "cabinet", "armoire / classeur",
     "Veuillez ranger le dossier confidentiel dans l’armoire verrouillée.", "kenji-us"),
    ("personnel", "Our HR department will _____ three engineers next month.", "hire", "embaucher",
     "Notre service RH embauchera trois ingénieurs le mois prochain.", "maya-au"),
    ("personnel", "New hires receive a comprehensive _____ package.", "benefits", "avantages sociaux",
     "Les nouvelles recrues bénéficient d’un ensemble complet d’avantages sociaux.", "sofia-uk"),
    ("purchasing", "Please keep your original _____ to claim a refund.", "receipt", "reçu / ticket",
     "Veuillez conserver votre reçu original pour demander un remboursement.", "claire-uk"),
    ("purchasing", "We placed a bulk _____ for fifty ergonomic keyboards.", "order", "commande",
     "Nous avons passé une commande groupée de cinquante claviers ergonomiques.", "alex-us"),
    ("travel", "All passengers must show a valid _____ pass at Gate 4.", "boarding", "embarquement",
     "Tous les passagers doivent présenter une carte d’embarquement valide à la porte 4.", "liam-ca"),
    ("travel", "Our hotel booking includes free breakfast and airport _____.", "shuttle", "navette",
     "Notre réservation d’hôtel inclut le petit-déjeuner et la navette aéroport gratuits.", "kenji-us"),
    ("dining-out", "We need to _____ a private room for the client dinner.", "reserve", "réserver",
     "Nous devons réserver une salle privée pour le dîner client.", "sofia-uk"),
    ("dining-out", "The café offers a twenty percent _____ for badge holders.", "discount", "remise / réduction",
     "Le café propose une remise de vingt pour cent aux porteurs de badge.", "liam-ca"),
    ("finance-budgeting", "Quarterly profits reached a record _____ this year.", "level", "niveau",
     "Les bénéfices trimestriels ont atteint un niveau record cette année.", "alex-us"),
    ("finance-budgeting", "Please review the projected _____ for the next fiscal year.", "budget", "budget",
     "Veuillez examiner le budget prévisionnel pour le prochain exercice fiscal.", "claire-uk"),
    ("corporate-dev", "The board approved our international _____ strategy.", "expansion", "expansion",
     "Le conseil a approuvé notre stratégie d’expansion internationale.", "kenji-us"),
    ("corporate-dev", "Our flagship store will open in a new _____ next spring.", "market", "marché",
     "Notre magasin phare ouvrira sur un nouveau marché au printemps prochain.", "maya-au"),
    ("manufacturing", "Please record any equipment malfunction in the _____ log.", "safety", "sécurité",
     "Veuillez consigner tout dysfonctionnement dans le registre de sécurité.", "claire-uk"),
    ("manufacturing", "The warehouse ran out of raw _____ on Tuesday morning.", "materials", "matériaux",
     "L’entrepôt s’est retrouvé à court de matières premières mardi matin.", "alex-us"),
    ("technical-areas", "Install the latest security patch to protect your _____.", "network", "réseau",
     "Installez le dernier correctif de sécurité pour protéger votre réseau.", "liam-ca"),
    ("technical-areas", "Please submit a support _____ if the error persists.", "ticket", "ticket / demande",
     "Veuillez créer un ticket de support si l’erreur persiste.", "maya-au"),
    ("housing-property", "The building lobby will undergo minor _____ next week.", "repairs", "réparations",
     "Le hall de l’immeuble subira de petites réparations la semaine prochaine.", "sofia-uk"),
    ("housing-property", "Monthly rent is due on the first day of each _____.", "month", "mois",
     "Le loyer mensuel est dû le premier jour de chaque mois.", "claire-uk"),
    ("health", "All lab visitors must follow strict _____ guidelines.", "hygiene", "hygiène",
     "Tous les visiteurs du laboratoire doivent suivre des règles d’hygiène strictes.", "kenji-us"),
    ("health", "Staff members can schedule a free dental _____ in April.", "checkup", "bilan / contrôle",
     "Le personnel peut planifier un contrôle dentaire gratuit en avril.", "sofia-uk"),
    ("entertainment", "Tickets can be purchased online or at the box _____.", "office", "guichet / billetterie",
     "Les billets peuvent être achetés en ligne ou à la billetterie.", "maya-au"),
    ("entertainment", "The evening concert features a guest _____ from Sydney.", "speaker", "intervenant / orateur",
     "Le concert du soir accueille un intervenant invité venu de Sydney.", "alex-us"),
]

# 2 synonym-sprint per unit (1 synonym, 1 odd-one-out)
EXTRA_SYNONYM: list[tuple[str, str, str, str, list[tuple[str, str, str]], int, str, str]] = [
    # foundations
    ("foundations", "synonym", "confirm", "Trouve le synonyme",
     [("verify", "vérifier", "check"), ("delay", "retarder", "clock"), ("refuse", "refuser", "cross"), ("forget", "oublier", "lock")], 0,
     "« Confirm » signifie vérifier / confirmer (verify).", "liam-ca"),
    ("foundations", "odd-one-out", "Documents pro", "Chasse l’intrus",
     [("invoice", "facture", "book"), ("receipt", "reçu", "shield"), ("contract", "contrat", "flag"), ("luggage", "bagages", "target")], 3,
     "« Luggage » (bagages) est l’intrus parmi les documents professionnels.", "claire-uk"),
    # general-business
    ("general-business", "synonym", "submit", "Trouve le synonyme",
     [("send in", "soumettre", "upload"), ("cancel", "annuler", "cross"), ("borrow", "emprunter", "book"), ("ignore", "ignorer", "mute")], 0,
     "« Submit » équivaut à « send in » / « hand in » (soumettre un dossier).", "maya-au"),
    ("general-business", "odd-one-out", "Réunions", "Chasse l’intrus",
     [("agenda", "ordre du jour", "book"), ("attendees", "participants", "sparkles"), ("minutes", "compte-rendu", "flag"), ("warranty", "garantie", "shield")], 3,
     "« Warranty » (garantie produit) ne concerne pas les réunions.", "kenji-us"),
    # offices
    ("offices", "synonym", "assist", "Trouve le synonyme",
     [("help", "aider", "heart"), ("print", "imprimer", "book"), ("charge", "facturer", "bolt"), ("wait", "attendre", "clock")], 0,
     "« Assist » est la forme formelle de « help » (aider).", "sofia-uk"),
    ("offices", "odd-one-out", "Bureau", "Chasse l’intrus",
     [("printer", "imprimante", "bolt"), ("scanner", "scanner", "target"), ("stapler", "agrafeuse", "shield"), ("boarding", "embarquement", "flag")], 3,
     "« Boarding » (embarquement) appartient au thème Voyage.", "alex-us"),
    # personnel
    ("personnel", "synonym", "resume", "Trouve le synonyme",
     [("CV", "curriculum", "book"), ("badge", "badge", "shield"), ("shift", "quart", "clock"), ("bonus", "prime", "trophy")], 0,
     "« Résumé » signifie toujours CV en anglais américain.", "claire-uk"),
    ("personnel", "odd-one-out", "Recrutement", "Chasse l’intrus",
     [("interview", "entretien", "speaker"), ("applicant", "candidat", "target"), ("hiring", "embauche", "check"), ("invoice", "facture", "book")], 3,
     "« Invoice » (facture) relève des achats / finance, pas des RH.", "liam-ca"),
    # purchasing
    ("purchasing", "synonym", "shipment", "Trouve le synonyme",
     [("delivery", "livraison", "bolt"), ("salary", "salaire", "trophy"), ("flight", "vol", "flag"), ("menu", "menu", "book")], 0,
     "« Shipment » et « delivery » désignent une livraison / expédition.", "maya-au"),
    ("purchasing", "odd-one-out", "Achats", "Chasse l’intrus",
     [("quote", "devis", "book"), ("supplier", "fournisseur", "shield"), ("refund", "remboursement", "check"), ("overtime", "heures sup", "clock")], 3,
     "« Overtime » (heures supplémentaires) appartient au thème RH.", "sofia-uk"),
    # travel
    ("travel", "synonym", "depart", "Trouve le synonyme",
     [("leave", "partir", "flag"), ("arrive", "arriver", "check"), ("cancel", "annuler", "cross"), ("pack", "emballer", "book")], 0,
     "« Depart » est l’équivalent formel de « leave » (partir).", "kenji-us"),
    ("travel", "odd-one-out", "Aéroport", "Chasse l’intrus",
     [("gate", "porte", "flag"), ("luggage", "bagages", "shield"), ("boarding", "embarquement", "clock"), ("spreadsheet", "tableur", "book")], 3,
     "« Spreadsheet » (tableur) est un outil de bureau, pas de voyage.", "alex-us"),
    # dining-out
    ("dining-out", "synonym", "beverages", "Trouve le synonyme",
     [("drinks", "boissons", "sparkles"), ("plates", "assiettes", "shield"), ("bills", "factures", "book"), ("chairs", "chaises", "flag")], 0,
     "« Beverages » est le terme formel pour « drinks » (boissons).", "liam-ca"),
    ("dining-out", "odd-one-out", "Restaurant", "Chasse l’intrus",
     [("appetizer", "entrée", "sparkles"), ("waiter", "serveur", "speaker"), ("menu", "carte", "book"), ("conveyor", "convoyeur", "bolt")], 3,
     "« Conveyor » (convoyeur) appartient à l’industrie / production.", "claire-uk"),
    # finance-budgeting
    ("finance-budgeting", "synonym", "reimburse", "Trouve le synonyme",
     [("repay", "rembourser", "check"), ("charge", "facturer", "bolt"), ("save", "économiser", "shield"), ("spend", "dépenser", "cross")], 0,
     "« Reimburse » signifie rembourser des frais avancés (repay).", "sofia-uk"),
    ("finance-budgeting", "odd-one-out", "Finance", "Chasse l’intrus",
     [("audit", "audit", "shield"), ("budget", "budget", "book"), ("profit", "bénéfice", "trophy"), ("helmet", "casque", "target")], 3,
     "« Helmet » (casque de sécurité) appartient à la production.", "maya-au"),
    # corporate-dev
    ("corporate-dev", "synonym", "merger", "Trouve le synonyme",
     [("combination", "fusion", "sparkles"), ("delay", "retard", "clock"), ("complaint", "plainte", "cross"), ("refund", "remboursement", "shield")], 0,
     "« Merger » désigne une fusion entre deux entreprises.", "alex-us"),
    ("corporate-dev", "odd-one-out", "Stratégie", "Chasse l’intrus",
     [("growth", "croissance", "trophy"), ("acquisition", "acquisition", "target"), ("alliance", "alliance", "heart"), ("cutlery", "couverts", "book")], 3,
     "« Cutlery » (couverts) appartient à la restauration.", "liam-ca"),
    # manufacturing
    ("manufacturing", "synonym", "inspect", "Trouve le synonyme",
     [("examine", "examiner", "target"), ("ignore", "ignorer", "mute"), ("deliver", "livrer", "bolt"), ("hire", "embaucher", "flag")], 0,
     "« Inspect » signifie vérifier / examiner en détail (examine).", "kenji-us"),
    ("manufacturing", "odd-one-out", "Usine", "Chasse l’intrus",
     [("assembly", "assemblage", "bolt"), ("warehouse", "entrepôt", "shield"), ("machinery", "machines", "target"), ("dessert", "dessert", "sparkles")], 3,
     "« Dessert » n’a aucun lien avec la production industrielle.", "sofia-uk"),
    # technical-areas
    ("technical-areas", "synonym", "outage", "Trouve le synonyme",
     [("disruption", "panne", "cross"), ("upgrade", "mise à niveau", "upload"), ("backup", "sauvegarde", "download"), ("login", "connexion", "lock")], 0,
     "« Outage » désigne une panne / interruption de service.", "claire-uk"),
    ("technical-areas", "odd-one-out", "Informatique", "Chasse l’intrus",
     [("firewall", "pare-feu", "shield"), ("server", "serveur", "bolt"), ("software", "logiciel", "target"), ("banquet", "banquet", "sparkles")], 3,
     "« Banquet » appartient au thème Restauration / Événements.", "alex-us"),
    # housing-property
    ("housing-property", "synonym", "tenant", "Trouve le synonyme",
     [("renter", "locataire", "heart"), ("landlord", "propriétaire", "shield"), ("broker", "courtier", "flag"), ("plumber", "plombier", "bolt")], 0,
     "« Tenant » signifie locataire (renter), à ne pas confondre avec « landlord ».", "maya-au"),
    ("housing-property", "odd-one-out", "Immobilier", "Chasse l’intrus",
     [("lease", "bail", "book"), ("lobby", "hall", "flag"), ("renovation", "rénovation", "sparkles"), ("pharmacy", "pharmacie", "cross")], 3,
     "« Pharmacy » relève de la santé, pas de l’immobilier.", "kenji-us"),
    # health
    ("health", "synonym", "prescription", "Trouve le synonyme",
     [("doctor’s order", "ordonnance", "book"), ("refund", "remboursement", "shield"), ("ticket", "billet", "flag"), ("bonus", "prime", "trophy")], 0,
     "« Prescription » désigne l’ordonnance médicale.", "sofia-uk"),
    ("health", "odd-one-out", "Santé", "Chasse l’intrus",
     [("clinic", "clinique", "shield"), ("ergonomics", "ergonomie", "heart"), ("wellness", "bien-être", "sparkles"), ("shipment", "expédition", "bolt")], 3,
     "« Shipment » (expédition) relève des achats / logistique.", "claire-uk"),
    # entertainment
    ("entertainment", "synonym", "sold out", "Trouve le synonyme",
     [("no tickets left", "complet", "lock"), ("discounted", "en promo", "sparkles"), ("postponed", "reporté", "clock"), ("confirmed", "confirmé", "check")], 0,
     "« Sold out » signifie complet / épuisé (plus de billets disponibles).", "liam-ca"),
    ("entertainment", "odd-one-out", "Événement", "Chasse l’intrus",
     [("audience", "public", "speaker"), ("exhibition", "exposition", "sparkles"), ("keynote", "discours clé", "flag"), ("invoice", "facture", "book")], 3,
     "« Invoice » (facture) ne décrit pas un événement culturel.", "kenji-us"),
]


def assign_missing_character_ids(exercises: list[dict[str, Any]]) -> int:
    updated = 0
    for idx, ex in enumerate(exercises):
        if ex.get("characterId") in CHAR_META:
            continue
        speaker = str(ex.get("speaker") or "").strip().lower()
        accent = str(ex.get("accent") or "").upper()
        if speaker in SPEAKER_TO_CHAR:
            char_id = SPEAKER_TO_CHAR[speaker]
        elif accent in ACCENT_TO_CHAR:
            # Keep exact voice mapping for existing audio items
            if ex.get("voice") == "en-US-ChristopherNeural":
                char_id = "kenji-us"
            elif ex.get("voice") == "en-GB-LibbyNeural":
                char_id = "sofia-uk"
            else:
                char_id = ACCENT_TO_CHAR[accent]
        else:
            char_id = ALL_CHARS[idx % len(ALL_CHARS)]
        ex["characterId"] = char_id
        updated += 1
    return updated


def main() -> None:
    data = json.loads(EXERCISES_PATH.read_text(encoding="utf-8"))
    exercises: list[dict[str, Any]] = data["exercises"]
    existing_ids = {ex["id"] for ex in exercises}
    added = 0

    for unit, direction, source, target_words, distractors, tr_fr, char_id in EXTRA_TRANSLATE:
        suffix = "enfr" if direction == "en-to-fr" else "fren"
        eid = f"duo-tr2-{unit}-{suffix}"
        if eid in existing_ids:
            continue
        accent, voice = CHAR_META[char_id]
        exercises.append({
            "id": eid,
            "exerciseType": "translate-sentence",
            "part": 5,
            "theme": unit,
            "unitId": unit,
            "characterId": char_id,
            "direction": direction,
            "promptFr": "Traduis en français" if direction == "en-to-fr" else "Traduis en anglais",
            "sourceSentence": source,
            "targetWords": target_words,
            "distractors": distractors,
            "translationFr": tr_fr,
            "accent": accent,
            "voice": voice,
            "explanationFr": f"Traduction attendue : « {' '.join(target_words)} ».",
        })
        added += 1

    for unit, sentence, choices, cidx, gtag, tr_fr, char_id in EXTRA_FILL_GAP:
        eid = f"duo-fg2-{unit}-{gtag}-{cidx}"
        if eid in existing_ids:
            eid = f"duo-fg2-{unit}-{len(existing_ids)}"
        if eid in existing_ids:
            continue
        existing_ids.add(eid)
        accent, voice = CHAR_META[char_id]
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

    for unit, sentence, missing, hint_fr, tr_fr, char_id in EXTRA_TYPE_WORD:
        eid = f"duo-tw2-{unit}-{missing}"
        if eid in existing_ids:
            continue
        existing_ids.add(eid)
        accent, voice = CHAR_META[char_id]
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

    for unit, mode, target, prompt_fr, choices_raw, cidx, expl_fr, char_id in EXTRA_SYNONYM:
        slug = "syn" if mode == "synonym" else "odd"
        eid = f"duo-sy2-{unit}-{slug}"
        if eid in existing_ids:
            continue
        existing_ids.add(eid)
        accent, voice = CHAR_META[char_id]
        exercises.append({
            "id": eid,
            "exerciseType": "synonym-sprint",
            "part": 7,
            "theme": unit,
            "unitId": unit,
            "characterId": char_id,
            "mode": mode,
            "promptFr": prompt_fr,
            "targetWord": target,
            "choices": [
                {"word": w, "hintFr": h, "icon": ic} for (w, h, ic) in choices_raw
            ],
            "correctIndex": cidx,
            "translationFr": f"{target} → {choices_raw[cidx][0]} ({choices_raw[cidx][1]})",
            "accent": accent,
            "voice": voice,
            "explanationFr": expl_fr,
        })
        added += 1

    assigned = assign_missing_character_ids(exercises)
    data["exercises"] = exercises
    data["count"] = len(exercises)
    EXERCISES_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    by_unit = Counter(e.get("unitId") or e["theme"] for e in exercises)
    by_type = Counter(e["exerciseType"] for e in exercises)
    by_char = Counter(e.get("characterId") for e in exercises)
    print(f"added={added}, assigned_char={assigned}, total={len(exercises)}")
    print(f"min_per_unit={min(by_unit.values())}, max_per_unit={max(by_unit.values())}")
    print("by_type:", dict(sorted(by_type.items())))
    print("by_char:", dict(sorted(by_char.items())))


if __name__ == "__main__":
    main()
