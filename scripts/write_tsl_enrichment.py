#!/usr/bin/env python3
"""Generate scripts/data/tsl_top400_enrichment.json with accurate French translations."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_tsl_enrichment as base

OUT = Path(__file__).resolve().parent / "data" / "tsl_top400_enrichment.json"

FR_MAP: dict[str, str] = {
    # 1–40
    "mister": "monsieur", "vacation": "vacances / congés", "client": "client", "e-book": "livre numérique",
    "airport": "aéroport", "memo": "note interne / mémo", "reservation": "réservation", "logical": "logique",
    "fax": "fax / télécopie", "o'clock": "heure pile", "sincerely": "cordialement", "sometime": "un jour / prochainement",
    "supervisor": "superviseur", "refund": "remboursement", "goods": "marchandises", "workshop": "atelier / séminaire",
    "downtown": "en centre-ville", "deadline": "échéance / date limite", "invoice": "facture", "brochure": "brochure",
    "noon": "midi", "accountant": "comptable", "clerk": "employé de bureau / accueil", "lobby": "hall d'entrée",
    "publish": "publier", "résumé": "CV", "enclose": "joindre (dans un courrier)", "applicant": "candidat",
    "seminar": "séminaire", "technician": "technicien", "cloth": "chiffon / tissu", "fare": "tarif / prix du billet",
    "receipt": "reçu / ticket", "traveler": "voyageur", "caller": "appelant", "subway": "métro",
    "luggage": "bagages", "shipment": "expédition / livraison", "infer": "déduire / inférer", "waiter": "serveur",
    # 41–80
    "rental": "location", "warranty": "garantie", "cafeteria": "cantine / cafétéria", "chef": "chef cuisinier",
    "elevator": "ascenseur", "reception": "accueil / réception", "correctly": "correctement", "lease": "bail",
    "bicycle": "vélo", "notify": "informer / notifier", "preview": "aperçu / avant-première", "attendant": "agent / hôtesse",
    "subscription": "abonnement", "convenient": "pratique / commode", "manual": "manuel / guide", "clue": "indice",
    "garage": "garage / parking", "obtain": "obtenir", "oval": "ovale", "inventory": "inventaire / stock",
    "outdoor": "en extérieur", "suitcase": "valise", "destination": "destination", "occupation": "profession / métier",
    "postpone": "reporter", "contradict": "contredire", "umbrella": "parapluie", "inference": "déduction / inférence",
    "cellphone": "téléphone portable", "compact": "compact", "merchandise": "marchandise", "receptionist": "réceptionniste",
    "dentist": "dentiste", "identification": "pièce d'identité", "coupon": "bon de réduction", "depart": "partir",
    "reschedule": "reprogrammer", "tactic": "tactique / stratégie", "renovation": "rénovation", "upgrade": "mettre à niveau / surclasser",
    # 81–120
    "precede": "précéder", "replacement": "remplacement / rechange", "dine": "dîner", "passport": "passeport",
    "coworker": "collègue", "upcoming": "à venir / prochain", "cabinet": "armoire / placard", "appliance": "appareil ménager",
    "explanatory": "explicatif", "instructor": "formateur / instructeur", "keyboard": "clavier", "media": "médias",
    "supermarket": "supermarché", "valid": "valide / valable", "admission": "entrée / admission", "laptop": "ordinateur portable",
    "underline": "souligner", "electrical": "électrique", "airplane": "avion", "assignment": "mission / tâche",
    "exit": "sortie", "attendee": "participant", "cruise": "croisière", "birthday": "anniversaire",
    "café": "café", "comprehension": "compréhension", "mall": "centre commercial", "medication": "médicament",
    "recycle": "recycler", "renew": "renouveler", "tenant": "locataire", "sandwich": "sandwich",
    "departure": "départ", "mini": "mini / petit", "fitness": "forme physique / sport", "inconvenience": "désagrément / gêne",
    "banquet": "banquet", "closet": "placard", "unreal": "irréel", "distractor": "distracteur / piège",
    # 121–160
    "expire": "expirer", "folder": "dossier", "photocopy": "photocopier", "renovate": "rénover",
    "sunny": "ensoleillé", "calendar": "calendrier", "donation": "don", "feedback": "retour / avis",
    "shortly": "bientôt / sous peu", "snack": "collation / encas", "warehouse": "entrepôt", "copier": "photocopieur",
    "provider": "fournisseur / prestataire", "beverage": "boisson", "hungry": "affamé", "inspection": "inspection / contrôle",
    "recipient": "destinataire", "aisle": "allée / couloir", "inspect": "inspecter", "mechanic": "mécanicien",
    "merger": "fusion (d'entreprises)", "soccer": "football", "sweater": "pull", "ingredient": "ingrédient",
    "rewrite": "réécrire", "itinerary": "itinéraire", "workplace": "lieu de travail", "architect": "architecte",
    "convenience": "commodité / praticité", "eligible": "éligible", "indoor": "en intérieur", "baggage": "bagages",
    "dial": "composer (un numéro)", "container": "conteneur / récipient", "drawer": "tiroir", "lab": "laboratoire",
    "submission": "soumission / dépôt", "bulletin": "bulletin / tableau d'affichage", "certificate": "certificat", "gym": "salle de sport",
    # 161–200
    "highway": "autoroute", "respondent": "répondant", "jewelry": "bijoux", "overtime": "heures supplémentaires",
    "battery": "batterie / pile", "donate": "donner / faire un don", "outstanding": "impayé / remarquable", "skim": "parcourir rapidement",
    "briefcase": "mallette / porte-documents", "dessert": "dessert", "impact": "impact", "innovative": "innovant",
    "inquire": "se renseigner", "overnight": "du jour au lendemain / de nuit", "venue": "lieu (d'événement)", "commuter": "navetteur",
    "logo": "logo", "newsletter": "bulletin d'information", "advisor": "conseiller", "cartridge": "cartouche",
    "cloudy": "nuageux", "photographer": "photographe", "shopper": "acheteur / client", "tag": "étiquette",
    "announcer": "animateur / présentateur", "aspect": "aspect", "audit": "audit / vérification", "contractor": "entrepreneur / prestataire",
    "download": "télécharger", "password": "mot de passe", "prohibit": "interdire", "stadium": "stade",
    "terminal": "terminal", "weekday": "jour de semaine", "bonus": "prime / bonus", "cart": "chariot / panier",
    "delicious": "délicieux", "ink": "encre", "supervise": "superviser", "waitress": "serveuse",
    # 201–240
    "cleaner": "agent d'entretien", "developer": "développeur", "headquarter": "siège social", "shuttle": "navette",
    "stationery": "papeterie / fournitures", "subscribe": "s'abonner", "alike": "semblable / pareil", "flavor": "parfum / saveur",
    "picnic": "pique-nique", "recipe": "recette", "refreshment": "rafraîchissement", "administrative": "administratif",
    "authorize": "autoriser", "commonly": "couramment", "distribution": "distribution", "sofa": "canapé",
    "accommodate": "accueillir / loger", "affordable": "abordable", "annoy": "agacer / déranger", "commute": "faire le trajet domicile-travail",
    "coordinate": "coordonner", "paperwork": "paperasse / démarches", "quit": "démissionner / quitter", "authority": "autorité",
    "flu": "grippe", "captain": "commandant de bord", "installation": "installation", "trainer": "formateur",
    "availability": "disponibilité", "bargain": "bonne affaire", "complimentary": "offert / gratuit", "hike": "hausse (de prix)",
    "midnight": "minuit", "productivity": "productivité", "rainy": "pluvieux", "relocate": "déménager / délocaliser",
    "trainee": "stagiaire", "transaction": "transaction", "unhappy": "mécontent", "verify": "vérifier",
    # 241–280
    "automobile": "automobile", "courier": "coursier", "incomplete": "incomplet", "questionnaire": "questionnaire",
    "baseball": "baseball", "dock": "quai de chargement", "lamp": "lampe", "lately": "ces derniers temps",
    "machinery": "machines / équipement", "presenter": "présentateur", "seldom": "rarement", "signature": "signature",
    "worldwide": "dans le monde entier", "carrier": "transporteur", "designate": "désigner", "exclusive": "exclusif",
    "grocery": "épicerie", "homework": "préparation / recherche", "memorandum": "mémorandum", "photocopier": "photocopieur",
    "suite": "suite (d'hôtel)", "thorough": "approfondi / minutieux", "bookstore": "librairie", "cater": "assurer le traiteur",
    "dental": "dentaire", "duration": "durée", "lounge": "salon d'attente", "painter": "peintre",
    "patron": "client / visiteur", "prescription": "ordonnance", "productive": "productif", "salad": "salade",
    "stack": "empiler", "delegate": "déléguer", "salesperson": "vendeur / commercial", "calculator": "calculatrice",
    "completion": "achèvement / fin", "defect": "défaut", "garbage": "ordures / déchets", "omit": "omettre",
    # 281–320
    "spite": "malgré (in spite of)", "bathroom": "toilettes / salle de bain", "cab": "taxi", "correspondence": "correspondance",
    "ladder": "échelle", "photography": "photographie", "sculpture": "sculpture", "anniversary": "anniversaire (d'entreprise)",
    "buffet": "buffet", "defective": "défectueux", "ice cream": "glace", "leak": "fuite",
    "occupancy": "taux d'occupation", "proficiency": "maîtrise / compétence", "renewal": "renouvellement", "urgent": "urgent",
    "annually": "annuellement", "basketball": "basket-ball", "delete": "supprimer", "illogical": "illogique",
    "pet": "animal de compagnie", "textbook": "manuel", "accurately": "avec précision", "cabin": "cabine",
    "conductor": "contrôleur (train)", "inspector": "inspecteur", "intern": "stagiaire", "semester": "semestre",
    "confirmation": "confirmation", "congratulation": "félicitation", "expertise": "expertise", "graph": "graphique",
    "taker": "candidat (test taker)", "utility": "service public / charges", "voucher": "bon d'achat / avoir", "banker": "banquier",
    "behalf": "au nom de (on behalf of)", "minimize": "réduire au minimum", "optional": "facultatif", "paycheck": "fiche de paie / salaire",
    # 321–360
    "polite": "poli", "protective": "de protection", "seller": "vendeur", "sidewalk": "trottoir",
    "sightsee": "faire du tourisme", "soup": "soupe", "transit": "transport en commun", "wallet": "portefeuille",
    "cashier": "caissier", "casual": "décontracté", "drill": "exercice (incendie)", "fountain": "fontaine",
    "juice": "jus", "lane": "voie (de circulation)", "popularity": "popularité", "poster": "affiche",
    "promptly": "ponctuellement / aussitôt", "retailer": "détaillant / magasin", "vacancy": "poste vacant", "bench": "banc",
    "cumulative": "cumulé", "directory": "annuaire / répertoire", "disposal": "élimination / mise au rebut", "housekeeper": "femme/valet de chambre",
    "internship": "stage", "knowledgeable": "compétent / calé", "organizer": "organisateur", "overdue": "en retard (échu)",
    "prediction": "prévision", "subscriber": "abonné", "booklet": "livret", "conditioner": "climatiseur",
    "enroll": "s'inscrire", "frustrate": "frustrer", "garment": "vêtement", "orientation": "intégration / accueil",
    "outlet": "prise électrique / magasin", "packet": "dossier / pochette", "plumber": "plombier", "specification": "spécification technique",
    # 361–400
    "auto": "automobile", "decorate": "décorer", "deduction": "déduction", "definite": "définitif / certain",
    "economical": "économique", "efficiently": "efficacement", "flyer": "prospectus / tract", "franchise": "franchise",
    "generous": "généreux", "interrupt": "interrompre", "oven": "four", "pant": "pantalon",
    "profitable": "rentable", "refrigerator": "réfrigérateur", "reimburse": "rembourser", "showroom": "salle d'exposition",
    "vegetarian": "végétarien", "administrator": "administrateur", "broker": "courtier", "cancellation": "annulation",
    "confidential": "confidentiel", "jet": "jet / avion privé", "realistic": "réaliste", "thoroughly": "minutieusement",
    "trash": "poubelle / déchets", "usage": "utilisation / consommation", "windy": "venteux", "automate": "automatiser",
    "ferry": "ferry / traversier", "finalize": "finaliser", "incur": "encourir / subir", "instruct": "former / instruire",
    "loyal": "fidèle", "luncheon": "déjeuner officiel", "microphone": "microphone", "overview": "aperçu général",
    "projector": "projecteur", "shortage": "pénurie", "spacious": "spacieux", "accomplishment": "réussite / accomplissement",
}

def main() -> None:
    result: dict[str, dict[str, str]] = {}
    missing = []
    for word, pos, unit_id, ex_en, ex_fr in base.RAW:
        key = word.lower()
        fr = FR_MAP.get(key)
        if not fr:
            missing.append(word)
            fr = word
        result[key] = {
            "partOfSpeech": pos,
            "translationFr": fr,
            "unitId": unit_id,
            "exampleEn": ex_en,
            "exampleFr": ex_fr,
            "tipFr": f"Mot TSL haute fréquence ({unit_id}). Repère son usage dans l'exemple.",
        }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {len(result)} enrichment entries to {OUT} (missing FR: {len(missing)})")
    if missing:
        print("Missing:", missing)

if __name__ == "__main__":
    main()
