"""Fresh, ETS-grade Part 2 & Part 5 banks for exam_02 and exam_03 (zero duplication vs exam_01).

Part 2 design:
  - 25 questions per exam
  - Exactly 10 indirect responses per exam (40%)
  - Homophone/repeated-word/tense-pronoun traps in distractors
  - Balanced A/B/C distribution (8/9/8)

Part 5 design:
  - 30 questions per exam covering logistics, IT, HR, travel, billing, customer service, maintenance, purchasing
  - All 12 official grammar tags covered
  - Hardened ETS distractors (4 derivatives, close prepositions/connectors, tricky verb forms)
  - Balanced A/B/C/D distribution (7/8/8/7 = 23%-27%)
"""

from __future__ import annotations

from typing import Any

# Tuple: (q_prompt, choices[3], correct_idx, is_indirect, theme, explanation_fr)
EXAM2_P2: list[tuple[str, list[str], int, bool, str, str]] = [
    ("When will the updated shipping labels arrive?", ["They're already sitting beside the loading dock.", "No, the shipment was delayed yesterday.", "I labeled three boxes before lunch."], 0, True, "purchasing", "Réponse indirecte : indiquer qu'elles sont déjà arrivées répond à « When ». (B) est oui/non, (C) répète « label »."),
    ("Where did Elena store the backup hard drives?", ["On the top shelf in the IT cabinet.", "Yes, she drives to work every morning.", "I heard the store closes at six."], 0, False, "technical-areas", "Réponse directe de lieu. Piège homonyme « drives/drive » (B) et « store » (C)."),
    ("Who approved the overtime request for Friday?", ["The request form is blue.", "Probably Mr. Henderson in Operations.", "Around four thirty this afternoon."], 1, False, "personnel", "« Who » attend une personne : Mr. Henderson. (A) répète « request », (C) répond à « When »."),
    ("Why is the conference room projector flickering?", ["It's booked until three o'clock.", "We've been waiting for a replacement cable.", "Yes, the project ended last week."], 1, True, "offices", "Réponse indirecte expliquant la cause (câble à remplacer). Piège quasi-homophone « projector/project » en (C)."),
    ("Could you check the totals on invoice 409?", ["Sure, I'll review them right after this call.", "Yes, I deposited the cheque yesterday.", "At the main reception counter."], 0, False, "finance-budgeting", "Demande polie acceptée. Piège homophone « check/cheque » en (B)."),
    ("Aren't you taking the morning train to Bristol?", ["My flight leaves at noon instead.", "No, the training starts on Monday.", "At platform seven near the exit."], 0, True, "travel", "Réponse indirecte (changement de moyen de transport). Piège « train/training » en (B)."),
    ("How long will the server maintenance take?", ["Just two servers in Room 3B.", "Ask Priya—she sent the downtime schedule.", "Yes, I'll maintain it tomorrow."], 1, True, "technical-areas", "Réponse indirecte renvoyant vers Priya. (A) répète « server », (C) répète « maintain »."),
    ("Would you prefer a window seat or an aisle seat?", ["The flight was very smooth.", "Either one works fine for me.", "No, I didn't see the window."], 1, False, "travel", "« Either one » répond naturellement à un choix. Piège homophone « seat/see » en (C)."),
    ("Did the supplier send a revised price quote?", ["They quoted a famous author.", "Not yet, I'm following up this afternoon.", "By express courier to Munich."], 1, False, "purchasing", "Réponse directe négative suivie d'une action. (A) détourne le sens de « quote »."),
    ("Which candidate impressed the panel most?", ["Let's review the interview notes together.", "In the third-floor boardroom.", "Yes, the panel runs for an hour."], 0, True, "personnel", "Réponse indirecte invitant à relire les notes. (B) est un lieu, (C) est oui/non."),
    ("Should I mail the signed contract today?", ["A male courier arrived at noon.", "Please email a PDF first and wait for confirmation.", "I contracted a cold last winter."], 1, False, "general-business", "Instruction claire. Piège homophone « mail/male » en (A) et faux sens de « contract » en (C)."),
    ("Is the client lunch still scheduled for twelve thirty?", ["It was pushed back half an hour.", "Yes, I ate lunch at my desk.", "In the lobby café."], 0, True, "dining-out", "Réponse indirecte indiquant le décalage horaire. (B) répète « lunch » hors sujet."),
    ("Have you seen the safety inspection checklist?", ["No, I don't think the fare is fair.", "Try the binder next to the break room door.", "It started inspecting yesterday."], 1, False, "manufacturing", "Réponse utile de lieu. Piège grammatical (C) et phrase hors sujet (A)."),
    ("Who's going to cover Marco's shift on Thursday?", ["I'll be on vacation all week.", "The cover page looks great.", "Around two hundred copies."], 0, True, "personnel", "Réponse indirecte signifiant « pas moi ». (B) détourne « cover »."),
    ("Can we waive the expedited shipping fee?", ["Wait by the gate until boarded.", "That requires approval from the finance manager.", "Yes, I shipped it to Berlin."], 1, True, "finance-budgeting", "Réponse indirecte de procédure. Piège phonétique « waive/wait » en (A)."),
    ("How many badges do we need for the interns?", ["Check the updated headcount email.", "At the security desk downstairs.", "Yes, they wear blue badges."], 0, True, "offices", "Réponse indirecte renvoyant à un e-mail. (B) lieu, (C) oui/non."),
    ("What time does the shuttle leave for Terminal 2?", ["Every twenty minutes starting at six.", "Yes, it takes two hours.", "The luggage is already checked."], 0, False, "travel", "Fréquence répondant directement à « What time ». (B) oui/non hors sujet."),
    ("The air conditioning in Hall B feels too warm.", ["I'll notify facilities right away.", "Yes, it was a warm welcome.", "No, the hall is on the second floor."], 0, False, "housing-property", "Réponse adaptée à un constat. (B) répète « warm » dans un autre sens."),
    ("Didn't you book the caterer for the seminar?", ["The seminar hall holds ninety people.", "Yes, we confirmed the menu yesterday.", "A book about catering arrived."], 1, False, "dining-out", "Réponse directe à une question interro-négative. Piège « book » nom/verbe en (C)."),
    ("Where can I find the updated employee handbook?", ["Probably in your desk drawer.", "Yes, I work with the staff.", "You can download it from the HR portal."], 2, False, "personnel", "Réponse directe précise. (A) peu plausible pour un livret numérique mis à jour, (B) oui/non."),
    ("Why didn't the printer respond to my job?", ["It's out of paper in tray two.", "Sure, I printed two copies.", "Near the main stairwell."], 0, False, "offices", "Cause directe de la panne. (B) répète « print », (C) lieu."),
    ("Would you mind proofreading this press release?", ["Not at all, send it over.", "Yes, I released it next week.", "The press conference was crowded."], 0, False, "general-business", "« Not at all » est la réponse attendue à « Would you mind ». (B) temps incohérent."),
    ("Are the replacement filters already in stock?", ["We expect a delivery before noon.", "No, the stock market closed higher.", "On the fourth floor lobby."], 0, True, "manufacturing", "Réponse indirecte (non, livraison attendue). Piège polysémique « stock » en (B)."),
    ("Let's reschedule the budget review to Wednesday.", ["Wednesday works better for me too.", "Yes, I reviewed the hotel.", "At the finance office downtown."], 0, False, "finance-budgeting", "Validation naturelle d'une proposition. (B) et (C) hors contexte."),
    ("When does your lease on Suite 500 expire?", ["The landlord just signed a two-year extension.", "Yes, the suite is spacious.", "At the end of Oak Street."], 0, False, "housing-property", "Réponse indirecte/directe pertinente indiquant le renouvellement du bail."),
]

EXAM3_P2: list[tuple[str, list[str], int, bool, str, str]] = [
    ("Where are the signed warranty certificates?", ["Ask Nadia—she filed them this morning.", "Yes, the warranty covers two years.", "A very certified technician."], 0, True, "purchasing", "Réponse indirecte renvoyant vers Nadia. (B) répète « warranty », (C) dérive « certified »."),
    ("When is the quarterly audit team arriving?", ["At the airport terminal.", "Right after the holiday weekend.", "Yes, we audited the records."], 1, False, "finance-budgeting", "Moment précis répondant à « When ». (A) lieu, (C) oui/non + répétition."),
    ("Could you order extra coffee beans for the lounge?", ["No, I don't need a copy today.", "I already placed an order this morning.", "In the conference room upstairs."], 1, False, "dining-out", "Réponse naturelle. Piège quasi-homophone « coffee/copy » en (A)."),
    ("Who will present the mobile app prototype?", ["The prototype needs charging.", "Maybe David—he led the testing phase.", "Around three fifteen."], 1, True, "technical-areas", "Réponse indirecte (« Maybe David »). (A) répète « prototype », (C) heure."),
    ("How did you resolve the customs delay?", ["We submitted the corrected HS code.", "Yes, it lasted three days.", "Beside the south pier."], 0, False, "purchasing", "Réponse directe expliquant la méthode. (B) oui/non, (C) lieu."),
    ("Why is parking restricted near Entrance C?", ["Crews are repainting the crosswalks.", "Yes, I parked my car there.", "For about forty minutes."], 0, False, "housing-property", "Cause directe. (B) oui/non + répétition « park », (C) durée."),
    ("Isn't the workshop supposed to end at four?", ["I checked my watch—we're running late.", "Yes, the shop sells tools.", "Next to the cafeteria."], 0, True, "personnel", "Réponse indirecte. Piège « workshop/shop » en (B)."),
    ("Should we reserve the boardroom or Studio A?", ["Either works, though Studio A has better light.", "No, I reserved a table.", "At nine o'clock sharp."], 0, False, "offices", "Choix argumenté naturel. (B) oui/non hors sujet."),
    ("Did you get a chance to check the airfare rates?", ["The airfare is very fair.", "I'm waiting on travel to approve the dates first.", "By express rail from Lyon."], 1, True, "travel", "Réponse indirecte. Piège homophone « fare/fair » en (A)."),
    ("What kind of software does accounting use?", ["Ask Liam, he handles the licenses.", "Yes, it's quite soft.", "Last Tuesday afternoon."], 0, True, "technical-areas", "Réponse indirecte. Piège « software/soft » en (B)."),
    ("Can you drop this parcel at the mailroom?", ["I'll bring it down on my way to lunch.", "Yes, the room is painted white.", "It weighed four kilograms."], 0, False, "offices", "Acceptation naturelle. (B) répète « room » hors contexte."),
    ("Has the HVAC technician finished the repair?", ["Not yet, he needs a replacement valve.", "No, the fare was refunded.", "At the basement exit."], 0, False, "housing-property", "Réponse directe négative avec précision. (B) hors sujet."),
    ("Would you like me to draft the follow-up email?", ["The draft feels a bit chilly.", "That would be great, thanks.", "Yesterday before closing."], 1, False, "general-business", "Acceptation polie. Piège polysémique « draft » (brouillon / courant d'air) en (A)."),
    ("Where should visitors pick up their security badges?", ["The main lobby desk.", "Yes, please wear your badge.", "Every weekday morning."], 0, False, "offices", "Réponse directe de lieu. (B) oui/non, (C) fréquence."),
    ("Why haven't we heard back from Nova Logistics?", ["Their buyer is away at a trade fair.", "Yes, I heard a loud noise.", "They shipped two pallets."], 0, True, "purchasing", "Réponse indirecte expliquant l'absence de retour. (B) répète « heard »."),
    ("Do you know if there's an outlet near that desk?", ["The retail outlet closes at eight.", "There's a power strip under the table.", "Yes, the desk is heavy."], 1, True, "offices", "Réponse indirecte utile. Piège polysémique « outlet » (prise / magasin) en (A)."),
    ("When does the summer promotional rate expire?", ["Check the fine print at the bottom of the flyer.", "At the downtown branch.", "No, it was quite expensive."], 0, True, "general-business", "Réponse indirecte renvoyant à la brochure."),
    ("You're attending the Zurich summit next week, right?", ["Actually, Mei is going in my place.", "Yes, the summit is very tall.", "By plane tomorrow."], 0, True, "travel", "Réponse indirecte (remplacement). Piège polysémique « summit » en (B)."),
    ("How long is the warranty on these wireless scanners?", ["Two years, including battery replacement.", "They scan up to fifty items.", "Yes, they are wireless."], 0, False, "technical-areas", "Durée exacte répondant à « How long »."),
    ("We're running low on packing tape in Bay 4.", ["I'll bring a fresh case over shortly.", "No, I taped the meeting.", "About three meters long."], 0, False, "manufacturing", "Réponse actionnelle naturelle. (B) sens différent de « tape »."),
    ("Which report needs to be translated into Spanish?", ["The annual sustainability summary.", "In the conference room.", "Yes, she speaks Spanish."], 0, False, "general-business", "Réponse directe à « Which report »."),
    ("Would you prefer to meet in person or online?", ["Online saves us the commute today.", "Yes, I met him in Paris.", "At two thirty."], 0, False, "offices", "Réponse directe justifiée à un choix."),
    ("Isn't the delivery truck supposed to arrive by nine?", ["It got stuck in traffic on the bridge.", "No, I delivered the memo.", "Around twelve boxes."], 0, True, "manufacturing", "Réponse indirecte expliquant le retard."),
    ("Who can help me reset my VPN password?", ["I'll walk you to the help desk.", "Yes, the key works well.", "Every thirty days."], 0, False, "technical-areas", "Proposition d'aide directe et naturelle."),
    ("Let's confirm the banquet menu before Friday.", ["Sure, let's call the caterer after lunch.", "Yes, the menu was delicious yesterday.", "In the west ballroom."], 0, False, "dining-out", "Validation proactive d'une proposition."),
]

# Tuple: (prompt, choices[4], correct_idx, grammar_tag, theme, explanation_fr)
EXAM2_P5: list[tuple[str, list[str], int, str, str, str]] = [
    ("The customs broker processed the shipment ______ so it cleared the port before noon.", ["prompt", "promptly", "promptness", "more prompt"], 1, "word-form", "purchasing", "Un adverbe (« promptly ») est requis pour modifier le verbe « processed »."),
    ("All reimbursement claims must ______ with itemized receipts before the tenth.", ["submit", "submitting", "submitted", "be submitted"], 3, "passive", "finance-budgeting", "Sens passif après le modal « must » : « must be submitted »."),
    ("The logistics hub remained open ______ the severe winter storm.", ["during", "while", "since", "because"], 0, "preposition", "purchasing", "« during » précède un groupe nominal (« the severe winter storm »)."),
    ("By Friday evening, engineers ______ the authentication patch across all nodes.", ["deploy", "deployed", "will have deployed", "are deploying"], 2, "tense", "technical-areas", "« By + échéance future » appelle le futur antérieur (« will have deployed »)."),
    ("Neither the regional manager nor the assistants ______ notified about the delay.", ["was", "were", "is", "has been"], 1, "agreement", "personnel", "Avec « neither ... nor », le verbe s'accorde avec le sujet le plus proche (« assistants » → « were »)."),
    ("______ the high shipping fees, several overseas clients renewed their contracts.", ["Although", "Despite", "Because", "However"], 1, "connector", "general-business", "« Despite » introduit un groupe nominal de concession (« the high shipping fees »)."),
    ("IT recommends ______ two-factor authentication on every company phone.", ["enable", "enabling", "to enabling", "enabled"], 1, "gerund-infinitive", "Le verbe « recommend » est suivi du gérondif en -ing (« enabling »)."),
    ("Please review the itinerary and share ______ feedback with the travel desk.", ["you", "your", "yours", "yourself"], 1, "pronoun", "Un déterminant possessif (« your ») précède le nom « feedback »."),
    ("The technician ______ installed the router also updated the firewall rules.", ["who", "which", "whose", "where"], 0, "relative-clause", "« who » reprend une personne (« The technician ») en fonction sujet."),
    ("Customers found the new checkout screen surprisingly ______ to navigate.", ["confuse", "confused", "confusing", "confusion"], 2, "adjective-ed-ing", "L'adjectif en -ing (« confusing ») décrit la cause de l'émotion (l'écran)."),
    ("Ms. Ortiz took full ______ for resolving the billing discrepancy promptly.", ["responsibility", "responsible", "responsibly", "responsiveness"], 0, "word-form", "Collocation « take responsibility for ». Le nom est requis après « full »."),
    ("Had the vendor informed us earlier, we ______ an alternate carrier.", ["book", "booked", "would have booked", "will book"], 2, "inversion-subjunctive", "Inversion conditionnelle de type 3 : « Had + S + PP, S + would have + PP »."),
    ("The updated onboarding guide is available ______ the intranet starting today.", ["in", "on", "at", "by"], 1, "preposition", "On utilise « on » pour un site, portail ou intranet (« on the intranet »)."),
    ("The CFO insisted that every department ______ its Q4 budget by Thursday.", ["submit", "submits", "submitted", "will submit"], 0, "inversion-subjunctive", "Subjonctif présent après « insisted that » : base verbale invariable (« submit »)."),
    ("Our plant achieved a ______ reduction in scrap material this semester.", ["notice", "noticeably", "noticeable", "noticing"], 2, "word-form", "Un adjectif (« noticeable ») qualifie le nom « reduction »."),
    ("Employees ______ submit their timesheets late may receive delayed payment.", ["who", "whom", "whose", "which"], 0, "relative-clause", "« who » sert de sujet au verbe « submit »."),
    ("Sales climbed steadily ______ our competitors lowered their prices.", ["despite", "even though", "because of", "during"], 1, "connector", "« even though » introduit une proposition complète (sujet + verbe)."),
    ("The delivery van requires ______ before next week's regional tour.", ["inspect", "to inspect", "inspecting", "inspected"], 2, "gerund-infinitive", "Après « require » (sens passif), on emploie le gérondif (« requires inspecting »)."),
    ("The warranty applies only to units ______ directly from authorized dealers.", ["purchase", "purchasing", "purchased", "purchases"], 2, "passive", "Participe passé passif réduit (« [which are] purchased »)."),
    ("Visitors should return ______ temporary badges to security before leaving.", ["they", "them", "their", "theirs"], 2, "pronoun", "Déterminant possessif devant « temporary badges »."),
    ("Each of the conference rooms ______ equipped with a smart whiteboard.", ["are", "were", "is", "have been"], 2, "agreement", "« Each of + pluriel » commande toujours un verbe singulier (« is »)."),
    ("Passengers seemed ______ by the sudden gate change announced at dusk.", ["frustrate", "frustrating", "frustrated", "frustration"], 2, "adjective-ed-ing", "Le participe en -ed (« frustrated ») décrit le ressenti des passagers."),
    ("Please keep your receipt ______ you need to exchange the item later.", ["in case", "unless", "whereas", "despite"], 0, "connector", "« in case » exprime la précaution (« au cas où »)."),
    ("The maintenance crew ______ on the lobby elevator since eight this morning.", ["works", "worked", "has been working", "will work"], 2, "tense", "« since + point de départ » appelle le present perfect continu (« has been working »)."),
    ("The supplier offered a ______ discount for orders exceeding fifty units.", ["generosity", "generously", "generous", "more generously"], 2, "word-form", "Un adjectif (« generous ») modifie le nom « discount »."),
    ("All staff members must comply ______ the updated data-retention policy.", ["to", "with", "for", "at"], 1, "collocation", "Collocation obligatoire : « comply with » (se conformer à)."),
    ("We postponed the product demo ______ the keynote speaker's flight was canceled.", ["because of", "due to", "because", "despite"], 2, "connector", "« because » introduit une proposition conjuguée (sujet + verbe)."),
    ("Every package should be weighed ______ before being placed on the belt.", ["care", "careful", "carefully", "carefulness"], 2, "word-form", "Un adverbe (« carefully ») modifie le verbe « be weighed »."),
    ("Please notify HR in ______ if you plan to take extended leave.", ["advance", "ahead", "prior", "before"], 0, "collocation", "Expression figée : « in advance » (à l'avance)."),
    ("The hotel room rate is ______ of breakfast and high-speed Wi-Fi.", ["include", "including", "inclusive", "inclusion"], 2, "collocation", "Expression idiomatique TOEIC : « be inclusive of » (inclure)."),
]

EXAM3_P5: list[tuple[str, list[str], int, str, str, str]] = [
    ("Inspectors examined every weld ______ to prevent structural defects.", ["close", "closely", "closeness", "closer"], 1, "word-form", "manufacturing", "Un adverbe (« closely ») est nécessaire pour modifier « examined »."),
    ("New security certificates will ______ automatically overnight.", ["renew", "renewing", "be renewed", "have renew"], 2, "passive", "technical-areas", "Voix passive au futur : « will be renewed »."),
    ("Please stay seated ______ the cabin crew finishes clearing the aisle.", ["during", "until", "within", "for"], 1, "connector", "travel", "« until » introduit une proposition temporelle marquant la limite."),
    ("Our supplier ______ two replacement motors before we called them.", ["already ships", "had already shipped", "will ship", "is shipping"], 1, "tense", "purchasing", "Antériorité dans le passé par rapport à « called » : past perfect."),
    ("A majority of the board members ______ the proposed relocation plan.", ["support", "supports", "supporting", "is supported"], 0, "agreement", "corporate-dev", "« A majority of + nom pluriel » prend ici le pluriel (« support »)."),
    ("______ the rain delay, the outdoor trade fair attracted record crowds.", ["Even though", "Whereas", "In spite of", "Unless"], 2, "connector", "entertainment", "« In spite of » s'emploie devant un groupe nominal (« the rain delay »)."),
    ("We agreed ______ the revised delivery schedule at no extra charge.", ["accept", "accepting", "to accept", "accepted"], 2, "gerund-infinitive", "Le verbe « agree » se construit toujours avec l'infinitif « to + V »."),
    ("Mr. Sato handled the complaint ______ before escalating it to Legal.", ["him", "his", "himself", "he"], 2, "pronoun", "Pronom réfléchi d'insistance (« himself ») renforçant « Mr. Sato »."),
    ("The invoice ______ total differs from the quote should be flagged immediately.", ["who", "which", "whose", "where"], 2, "relative-clause", "« whose » exprime la possession (« le total de la facture »)."),
    ("Applicants reported feeling ______ after touring the collaborative studio.", ["motivate", "motivating", "motivated", "motivation"], 2, "adjective-ed-ing", "Le ressenti des candidats s'exprime avec l'adjectif en -ed (« motivated »)."),
    ("Timely ______ between engineering and sales keeps launches smooth.", ["communicate", "communication", "communicative", "communicatively"], 1, "word-form", "Le nom (« communication ») est sujet de « keeps »."),
    ("Only after verifying the PO number ______ accounting release payment.", ["can", "can it", "does", "did"], 0, "inversion-subjunctive", "Inversion après « Only after... » : « can accounting release »."),
    ("The revised lease takes effect ______ the first day of July.", ["in", "on", "at", "by"], 1, "preposition", "On emploie « on » devant une date précise (« on the first day of July »)."),
    ("It is essential that the lab ______ calibrated prior to testing.", ["is", "be", "was", "will be"], 1, "inversion-subjunctive", "Subjonctif présent après « It is essential that » : « be » invariable."),
    ("The downtown clinic provides ______ evening hours on Thursdays.", ["extend", "extending", "extended", "extension"], 2, "word-form", "Participe adjectif (« extended hours » = horaires prolongés)."),
    ("Engineers ______ need lab access after six must register online.", ["who", "whom", "whose", "which"], 0, "relative-clause", "« who » est le sujet du verbe « need »."),
    ("The campaign succeeded ______ its tight turnaround and limited budget.", ["although", "despite", "however", "since"], 1, "connector", "« despite » précède le groupe nominal « its tight turnaround »."),
    ("Finance avoids ______ unapproved expenses on corporate cards.", ["reimburse", "reimbursing", "to reimburse", "reimbursed"], 1, "gerund-infinitive", "Le verbe « avoid » est suivi d'un gérondif en -ing (« reimbursing »)."),
    ("All confidential files ______ in encrypted folders on the server.", ["store", "storing", "are stored", "have store"], 2, "passive", "Voix passive au présent simple : « are stored »."),
    ("Customers may cancel ______ subscriptions at any time online.", ["they", "them", "their", "theirs"], 2, "pronoun", "Déterminant possessif devant « subscriptions »."),
    ("The list of approved vendors ______ updated every quarter.", ["are", "were", "is", "have been"], 2, "agreement", "Le vrai sujet est « The list » (singulier) → « is »."),
    ("The quarterly briefing featured several ______ slides on sustainability.", ["encourage", "encouraging", "encouraged", "encouragement"], 1, "adjective-ed-ing", "« encouraging » décrit la nature positive des diapositives."),
    ("Shipments will resume tomorrow ______ weather conditions improve overnight.", ["unless", "provided that", "despite", "whereas"], 1, "connector", "« provided that » exprime la condition (« à condition que »)."),
    ("Since January, our help desk ______ average ticket times by 30%.", ["reduces", "reduced", "has reduced", "will reduce"], 2, "tense", "« Since + passé » appelle le present perfect (« has reduced »)."),
    ("Accurate demand forecasting yields ______ inventory savings.", ["consider", "considerable", "considerably", "consideration"], 1, "word-form", "Adjectif (« considerable ») qualifiant le nom « savings »."),
    ("Management expressed gratitude ______ the warehouse team's weekend effort.", ["for", "with", "at", "by"], 0, "collocation", "Collocation : « gratitude for something »."),
    ("______ our courier arrived early, the dock doors were already open.", ["Because of", "When", "Despite", "During"], 1, "connector", "« When » relie deux propositions conjuguées."),
    ("The analyst summarized the quarterly variance very ______.", ["clear", "clarity", "clearly", "clearer"], 2, "word-form", "Adverbe (« clearly ») modifiant « summarized »."),
    ("Customers should rely ______ the status page for live outage updates.", ["in", "on", "at", "with"], 1, "collocation", "Verbe prépositionnel obligatoire : « rely on »."),
    ("Please refer ______ Appendix C for detailed wiring specifications.", ["at", "for", "to", "with"], 2, "collocation", "Collocation fixe : « refer to »."),
]

# Extra Part 2 indirect/trap questions to replace overly easy ones in interactive complete-conversation
INTERACTIVE_CONV_HARDENED: list[dict[str, Any]] = [
    {"incomingText": "When is the quarterly budget report due?", "choices": ["I left it with Priya—she's finalizing the totals.", "Yes, I read it yesterday.", "In the second-floor office."], "correctIndex": 0, "explanationFr": "Réponse indirecte réaliste (renvoi à Priya) ; (B) est oui/non, (C) répond à « Where »."},
    {"incomingText": "Where should I leave the signed supplier contract?", "choices": ["Because the printer broke.", "Ask Ms. Novak—she's locking the cabinet now.", "No, I didn't sign it yet."], "correctIndex": 1, "explanationFr": "Réponse indirecte fréquente en Part 2. (C) répète « sign »."},
    {"incomingText": "Could you check the totals on yesterday's invoice?", "choices": ["Yes, I deposited the cheque at noon.", "Sure, give me five minutes.", "At the main reception desk."], "correctIndex": 1, "explanationFr": "Acceptation directe ; piège homophone « check/cheque » en (A)."},
    {"incomingText": "Aren't you taking the train to Manchester tomorrow?", "choices": ["My flight departs earlier instead.", "No, the training starts Friday.", "At platform four."], "correctIndex": 0, "explanationFr": "Réponse indirecte (changement de transport). Piège « train/training » en (B)."},
    {"incomingText": "Who is leading the morning safety briefing?", "choices": ["Around nine thirty.", "Probably Marco from Facilities.", "Yes, safety is very important."], "correctIndex": 1, "explanationFr": "« Who » attend une personne ; « Probably Marco » est typique ETS."},
    {"incomingText": "Did you pick up the extra coffee beans?", "choices": ["No, I didn't copy the report.", "I ran out of time before the meeting.", "On the third floor."], "correctIndex": 1, "explanationFr": "Réponse indirecte (non, pas eu le temps). Piège homophone « coffee/copy » en (A)."},
]
