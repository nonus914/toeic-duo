#!/usr/bin/env python3
"""Generate public/data/vocab/false_friends.json (50 entries) and irregular_verbs.json (60 entries)."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "data" / "vocab"

# (word, trapFr, realFr, exampleEn, exampleFr)
FALSE_FRIENDS: list[tuple[str, str, str, str, str]] = [
    ("actually", "actuellement", "en fait / réellement", "Actually, the meeting was moved to Friday.", "En fait, la réunion a été déplacée à vendredi."),
    ("attend", "attendre", "assister à", "All engineers must attend the safety briefing.", "Tous les ingénieurs doivent assister au briefing sécurité."),
    ("eventually", "éventuellement", "finalement / à la fin", "The parcel eventually arrived on Thursday.", "Le colis est finalement arrivé jeudi."),
    ("library", "librairie", "bibliothèque", "Borrow the reference manual from the library.", "Empruntez le manuel à la bibliothèque."),
    ("sensible", "sensible", "raisonnable / censé", "Setting a realistic deadline is sensible.", "Fixer une échéance réaliste est raisonnable."),
    ("résumé", "résumé", "CV (curriculum vitae)", "Please attach your updated résumé.", "Veuillez joindre votre CV à jour."),
    ("delay", "délai", "retard / retarder", "Severe weather may delay our departure.", "La météo peut retarder notre départ."),
    ("demand", "demande polie", "exigence / forte demande", "Strong demand boosted Q4 revenue.", "Une forte demande a dopé le CA du T4."),
    ("issue", "issue (sortie)", "problème / numéro (revue)", "IT resolved the login issue quickly.", "L'IT a résolu le problème de connexion."),
    ("location", "location (loyer)", "lieu / emplacement", "The downtown location is easy to reach.", "L'emplacement en centre-ville est accessible."),
    ("notice", "notice (manuel)", "avis / remarquer", "Post the notice near the elevator.", "Affichez l'avis près de l'ascenseur."),
    ("pretend", "prétendre (affirmer)", "faire semblant", "Do not pretend to know the password.", "Ne faites pas semblant de connaître le mot de passe."),
    ("realize", "réaliser (fabriquer)", "se rendre compte", "We realized the invoice had a typo.", "Nous nous sommes rendu compte d'une erreur sur la facture."),
    ("record", "record sportif", "enregistrement / dossier", "Keep a record of every expense.", "Conservez une trace de chaque dépense."),
    ("report", "report (délai)", "rapport / signaler", "Submit the financial report by noon.", "Soumettez le rapport financier avant midi."),
    ("salary", "salarié", "salaire annuel", "The position offers a competitive salary.", "Le poste offre un salaire compétitif."),
    ("support", "supporter (tolérer)", "soutenir / support", "Our team provides 24/7 technical support.", "Notre équipe assure un support technique 24h/24."),
    ("sympathetic", "sympathique", "compatissant", "HR was sympathetic to her schedule request.", "Les RH ont été compréhensifs pour son horaire."),
    ("comprehensive", "compréhensif", "complet / exhaustif", "Read the comprehensive warranty guide.", "Lisez le guide complet de garantie."),
    ("consistent", "consistant (épais)", "cohérent / régulier", "Keep the branding consistent worldwide.", "Gardez une image de marque cohérente."),
    ("convenient", "convenable", "pratique / commode", "Choose the most convenient time slot.", "Choisissez le créneau le plus pratique."),
    ("current", "courant (normal)", "actuel / en cours", "Verify your current billing address.", "Vérifiez votre adresse de facturation actuelle."),
    ("deceive", "décevoir", "tromper / duper", "Misleading ads deceive customers.", "Les pubs trompeuses dupent les clients."),
    ("deliver", "délivrer (libérer)", "livrer", "The courier will deliver the boxes today.", "Le coursier livrera les cartons aujourd'hui."),
    ("evidence", "évidence", "preuve", "Audit findings provide clear evidence.", "L'audit fournit des preuves claires."),
    ("fabric", "fabrique (usine)", "tissu / textile", "This chair uses durable woven fabric.", "Cette chaise utilise un tissu résistant."),
    ("figure", "figure (visage)", "chiffre / calculer", "Review the Q3 sales figures.", "Examinez les chiffres de ventes du T3."),
    ("furniture", "fourniture", "mobilier / meubles", "New office furniture arrives Monday.", "Le nouveau mobilier arrive lundi."),
    ("gentle", "gentil", "doux / léger", "Wipe the screen with gentle pressure.", "Essuyez l'écran en appuyant doucement."),
    ("hazard", "hasard", "danger / risque", "Report any safety hazard immediately.", "Signalez tout danger immédiatement."),
    ("ignore", "ignorer (ne pas savoir)", "ne pas tenir compte de", "Do not ignore overdue invoices.", "N'ignorez pas les factures en retard."),
    ("injured", "injurié", "blessé", "The injured worker received first aid.", "L'employé blessé a reçu les premiers soins."),
    ("introduce", "introduire (insérer)", "présenter (quelqu'un)", "Let me introduce our new director.", "Permettez-moi de présenter notre directeur."),
    ("lecture", "lecture (livre)", "conférence / cours magistral", "The keynote lecture starts at 9:30.", "La conférence d'ouverture commence à 9h30."),
    ("magazine", "magasin", "magazine / revue", "Our firm appeared in a trade magazine.", "Notre entreprise est parue dans une revue."),
    ("pass", "passer (du temps)", "réussir / laisser-passer", "Bring your visitor pass to reception.", "Apportez votre badge visiteur à l'accueil."),
    ("phrase", "phrase entière", "expression / locution", "Learn this common business phrase.", "Apprenez cette expression pro courante."),
    ("prejudice", "préjudice (dégât)", "préjugé", "Hiring must be free of prejudice.", "Le recrutement doit être sans préjugé."),
    ("preservative", "préservatif", "conservateur alimentaire", "The juice contains no preservatives.", "Le jus ne contient aucun conservateur."),
    ("rest", "rester", "se reposer / le reste", "Take a short rest between sessions.", "Reposez-vous brièvement entre les sessions."),
    ("schedule", "cédule", "planning / horaire", "The workshop is ahead of schedule.", "L'atelier est en avance sur le planning."),
    ("stage", "stage (formation)", "scène / étape", "The speaker walked onto the stage.", "L'orateur est monté sur scène."),
    ("store", "store (volet)", "magasin / stocker", "Store contracts in the locked cabinet.", "Stockez les contrats dans l'armoire fermée."),
    ("supply", "supplier", "fournir / stock", "Order extra office supplies online.", "Commandez des fournitures en ligne."),
    ("survey", "surveiller", "enquête / sondage", "Complete the post-event survey.", "Remplissez l'enquête après l'événement."),
    ("tape", "taper", "ruban adhésif / enregistrer", "Seal the box with packing tape.", "Scellez le carton avec du ruban adhésif."),
    ("tentative", "tentative (essai)", "provisoire", "Here is the tentative agenda for May.", "Voici l'ordre du jour provisoire pour mai."),
    ("unique", "seul / unique en nombre", "exceptionnel / singulier", "The app offers a unique learning flow.", "L'app offre un parcours unique."),
    ("valuable", "valable", "précieux / de grande valeur", "Thanks for your valuable feedback.", "Merci pour vos précieux retours."),
    ("assist", "assister à", "aider / assister quelqu'un", "The clerk will assist you shortly.", "L'employé va vous aider sous peu."),
]

# (base, past, pastParticiple, fr, exampleEn, exampleFr)
IRREGULAR_VERBS: list[tuple[str, str, str, str, str, str]] = [
    ("be", "was/were", "been", "être", "The report has been approved.", "Le rapport a été approuvé."),
    ("become", "became", "become", "devenir", "She became regional director in 2024.", "Elle est devenue directrice régionale en 2024."),
    ("begin", "began", "begun", "commencer", "The audit began last Monday.", "L'audit a commencé lundi dernier."),
    ("break", "broke", "broken", "casser / enfreindre", "The photocopier broke yesterday.", "Le photocopieur est tombé en panne hier."),
    ("bring", "brought", "brought", "apporter", "Please bring your badge tomorrow.", "Apportez votre badge demain."),
    ("build", "built", "built", "construire", "They built a new warehouse near Lyon.", "Ils ont construit un entrepôt près de Lyon."),
    ("buy", "bought", "bought", "acheter", "We bought ten ergonomic chairs.", "Nous avons acheté dix chaises ergonomiques."),
    ("catch", "caught", "caught", "attraper / prendre", "He caught the 7:15 train.", "Il a pris le train de 7h15."),
    ("choose", "chose", "chosen", "choisir", "The board chose the lowest bid.", "Le conseil a choisi l'offre la moins chère."),
    ("come", "came", "come", "venir", "Three clients came from Berlin.", "Trois clients sont venus de Berlin."),
    ("cost", "cost", "cost", "coûter", "The upgrade cost $4,500.", "La mise à niveau a coûté 4 500 $."),
    ("cut", "cut", "cut", "réduire / couper", "We cut travel expenses by 12%.", "Nous avons réduit les frais de voyage de 12 %."),
    ("deal", "dealt", "dealt", "traiter / gérer", "She dealt with the refund promptly.", "Elle a géré le remboursement rapidement."),
    ("do", "did", "done", "faire", "Everything was done before noon.", "Tout a été fait avant midi."),
    ("draw", "drew", "drawn", "dessiner / tirer", "He drew a chart on the whiteboard.", "Il a tracé un graphique au tableau blanc."),
    ("drive", "drove", "driven", "conduire", "Our courier drove across town.", "Notre coursier a traversé la ville."),
    ("fall", "fell", "fallen", "baisser / tomber", "Prices fell slightly in Q3.", "Les prix ont légèrement baissé au T3."),
    ("feel", "felt", "felt", "ressentir", "Guests felt welcomed at reception.", "Les invités se sont sentis bien accueillis."),
    ("find", "found", "found", "trouver", "We found a faster supplier.", "Nous avons trouvé un fournisseur plus rapide."),
    ("fly", "flew", "flown", "voler / prendre l'avion", "Ms. Kim flew to Tokyo for the expo.", "Mme Kim s'est envolée pour Tokyo."),
    ("forget", "forgot", "forgotten", "oublier", "He forgot to attach the invoice.", "Il a oublié de joindre la facture."),
    ("get", "got", "got/gotten", "obtenir / recevoir", "I got your confirmation email.", "J'ai reçu votre e-mail de confirmation."),
    ("give", "gave", "given", "donner", "The CEO gave a brief overview.", "Le PDG a donné un bref aperçu."),
    ("go", "went", "gone", "aller", "Sales went up twenty percent.", "Les ventes ont augmenté de 20 %."),
    ("grow", "grew", "grown", "croître / grandir", "Our subscriber base grew rapidly.", "Notre base d'abonnés a crû rapidement."),
    ("have", "had", "had", "avoir", "We had a productive meeting.", "Nous avons eu une réunion productive."),
    ("hear", "heard", "heard", "entendre", "I heard about the office move.", "J'ai entendu parler du déménagement."),
    ("hold", "held", "held", "tenir / organiser", "The summit is held every spring.", "Le sommet a lieu chaque printemps."),
    ("keep", "kept", "kept", "garder / conserver", "Keep all receipts for reimbursement.", "Gardez tous les reçus pour le remboursement."),
    ("know", "knew", "known", "savoir / connaître", "Everyone knew the deadline.", "Tout le monde connaissait l'échéance."),
    ("lead", "led", "led", "mener / diriger", "Alex led the IT security audit.", "Alex a dirigé l'audit sécurité IT."),
    ("leave", "left", "left", "quitter / laisser", "The shuttle left five minutes ago.", "La navette est partie il y a cinq minutes."),
    ("lend", "lent", "lent", "prêter", "IT lent me a spare laptop.", "L'IT m'a prêté un ordinateur de secours."),
    ("let", "let", "let", "laisser / permettre", "Let me know if you need help.", "Faites-moi savoir si vous avez besoin d'aide."),
    ("lose", "lost", "lost", "perdre", "The firm lost no time responding.", "L'entreprise n'a pas perdu de temps."),
    ("make", "made", "made", "faire / fabriquer", "They made a final decision today.", "Ils ont pris une décision finale aujourd'hui."),
    ("mean", "meant", "meant", "signifier", "The delay meant extra overtime.", "Le retard a entraîné des heures sup."),
    ("meet", "met", "met", "rencontrer / respecter", "We met the Friday deadline.", "Nous avons respecté l'échéance de vendredi."),
    ("pay", "paid", "paid", "payer", "Invoice #4082 has been paid.", "La facture #4082 a été payée."),
    ("put", "put", "put", "mettre / poser", "Put the brochures on the desk.", "Posez les brochures sur le bureau."),
    ("read", "read", "read", "lire", "Please read the memo carefully.", "Veuillez lire le mémo attentivement."),
    ("rise", "rose", "risen", "augmenter / monter", "Occupancy rose to ninety percent.", "L'occupation est montée à 90 %."),
    ("run", "ran", "run", "gérer / fonctionner", "She ran the regional branch well.", "Elle a bien géré l'agence régionale."),
    ("say", "said", "said", "dire", "The memo said doors close at 6.", "Le mémo indiquait une fermeture à 18h."),
    ("see", "saw", "seen", "voir", "We saw strong demand online.", "Nous avons constaté une forte demande."),
    ("sell", "sold", "sold", "vendre", "Tickets sold out within an hour.", "Les billets se sont vendus en une heure."),
    ("send", "sent", "sent", "envoyer", "HR sent the onboarding packet.", "Les RH ont envoyé le dossier d'intégration."),
    ("set", "set", "set", "fixer / définir", "We set realistic targets for Q1.", "Nous avons fixé des objectifs réalistes."),
    ("show", "showed", "shown", "montrer", "The graph showed steady growth.", "Le graphique a montré une croissance stable."),
    ("speak", "spoke", "spoken", "parler", "She spoke at the annual forum.", "Elle est intervenue au forum annuel."),
    ("spend", "spent", "spent", "dépenser / passer", "We spent $2,000 on catering.", "Nous avons dépensé 2 000 $ en traiteur."),
    ("stand", "stood", "stood", "être debout", "Travelers stood near the board.", "Des voyageurs se tenaient près du panneau."),
    ("take", "took", "taken", "prendre", "Installation took ten minutes.", "L'installation a pris dix minutes."),
    ("teach", "taught", "taught", "enseigner / former", "The trainer taught Excel shortcuts.", "Le formateur a enseigné les raccourcis Excel."),
    ("tell", "told", "told", "dire / informer", "He told us about the discount.", "Il nous a parlé de la remise."),
    ("think", "thought", "thought", "penser", "I thought the pitch went well.", "J'ai trouvé que le pitch s'est bien passé."),
    ("understand", "understood", "understood", "comprendre", "Staff understood the new policy.", "Le personnel a compris la nouvelle règle."),
    ("wear", "wore", "worn", "porter (vêtement)", "Workers wore protective helmets.", "Les ouvriers portaient des casques."),
    ("win", "won", "won", "gagner / remporter", "Our lab won the innovation award.", "Notre labo a remporté le prix d'innovation."),
    ("write", "wrote", "written", "écrire / rédiger", "Legal wrote the updated contract.", "Le service juridique a rédigé le contrat."),
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ff_items = [
        {
            "id": f"ff-{i+1:02d}",
            "word": word,
            "partOfSpeech": "faux-ami",
            "trapFr": trap_fr,
            "translationFr": real_fr,
            "exampleEn": ex_en,
            "exampleFr": ex_fr,
            "tipFr": f"Piège FR : ne pas confondre avec « {trap_fr} » !",
            "unitId": "foundations",
            "sectionId": "sec-0",
            "frequencyRank": i + 1,
            "cefrLevel": "A2/B1",
        }
        for i, (word, trap_fr, real_fr, ex_en, ex_fr) in enumerate(FALSE_FRIENDS)
    ]
    iv_items = [
        {
            "id": f"iv-{i+1:02d}",
            "word": f"{base} → {past} → {pp}",
            "base": base,
            "past": past,
            "pastParticiple": pp,
            "partOfSpeech": "v. irrég.",
            "translationFr": fr,
            "exampleEn": ex_en,
            "exampleFr": ex_fr,
            "tipFr": f"3 formes clés : {base} / {past} / {pp}",
            "unitId": "foundations",
            "sectionId": "sec-0",
            "frequencyRank": i + 1,
            "cefrLevel": "A2/B1",
        }
        for i, (base, past, pp, fr, ex_en, ex_fr) in enumerate(IRREGULAR_VERBS)
    ]

    (OUT_DIR / "false_friends.json").write_text(
        json.dumps(
            {
                "deck": "false-friends",
                "titleFr": "50 Faux amis FR/EN",
                "count": len(ff_items),
                "items": ff_items,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    (OUT_DIR / "irregular_verbs.json").write_text(
        json.dumps(
            {
                "deck": "irregular-verbs",
                "titleFr": "60 Verbes irréguliers pros",
                "count": len(iv_items),
                "items": iv_items,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"Wrote {len(ff_items)} false friends and {len(iv_items)} irregular verbs.")


if __name__ == "__main__":
    main()
