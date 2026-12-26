import type { EtsThemeId, GrammarTag, ToeicPart } from '../types/toeic';

export interface GrammarCourseCard {
  tag: GrammarTag;
  titleFr: string;
  shortFr: string;
  color: string;
  shadow: string;
  ruleFr: string;
  correctEx: string;
  wrongEx: string;
  trapFr: string;
}

export interface PartMethodCard {
  part: ToeicPart;
  titleFr: string;
  countLabel: string;
  color: string;
  shadow: string;
  methodFr: string;
  tipFr: string;
}

export interface CourseComparisonRow {
  label: string;
  correct: string;
  trap: string;
}

export interface CourseInteractiveExample {
  en: string;
  fr: string;
  highlight: string;
  ruleRevealFr: string;
}

export interface CourseMiniQuizItem {
  question: string;
  choices: [string, string, string];
  correctIndex: number;
  explanationFr: string;
}

export interface CourseChapter {
  id: string;
  code: string;
  sectionId: 'sec-0' | 'sec-1' | 'sec-2' | 'sec-3';
  titleFr: string;
  subtitleFr: string;
  unitId: EtsThemeId;
  grammarTag: GrammarTag;
  part: ToeicPart;
  color: string;
  shadow: string;
  goalFr: string;
  summary30sFr?: string;
  triggerKeywords?: string[];
  miniQuiz?: CourseMiniQuizItem[];
  pointsGainFr: string;
  explanationFr: string;
  comparisonRows: CourseComparisonRow[];
  interactiveExamples: CourseInteractiveExample[];
  miloTrapFr: string;
  partMethodFr: string;
}

export interface CourseSection {
  id: 'sec-0' | 'sec-1' | 'sec-2' | 'sec-3';
  titleFr: string;
  subtitleFr: string;
  color: string;
  shadow: string;
  chapters: CourseChapter[];
}

export const COURSE_SECTIONS: CourseSection[] = [
  {
    id: 'sec-0',
    titleFr: 'Section 0 · Fondations TOEIC (A2/B1 → B2+)',
    subtitleFr: 'Les bases rapides pour démarrer sans blocage',
    color: '#CE82FF',
    shadow: '#A560E8',
    chapters: [
      {
        id: 'ch-0-1',
        code: '0.1',
        sectionId: 'sec-0',
        titleFr: 'Temps essentiels & Mots interrogatifs Wh-',
        subtitleFr: 'Bases A2/B1 pour Part 2 & Part 5',
        unitId: 'foundations',
        grammarTag: 'tense',
        part: 2,
        color: '#CE82FF',
        shadow: '#A560E8',
        goalFr: 'Reconnaître le premier mot d’une question Part 2 et choisir le temps de base sans hésiter.',
        pointsGainFr: '+40 à +60 pts',
        explanationFr:
          'Avant d’attaquer les règles complexes, verrouille les 6 mots interrogatifs : Who (qui), Where (où), When (quand), Why (pourquoi), How (comment / combien), Which (lequel) et les 3 temps piliers : présent simple (habitude), prétérit (passé daté), futur (will).',
        comparisonRows: [
          {
            label: 'When (quand)',
            correct: 'When is the meeting? — Tomorrow at 9:00.',
            trap: 'When is the meeting? — Yes, I attended.',
          },
          {
            label: 'Passé daté (yesterday)',
            correct: 'We sent the invoice yesterday.',
            trap: 'We have sent the invoice yesterday.',
          },
        ],
        interactiveExamples: [
          {
            en: 'Where should I leave the signed contract?',
            fr: 'Où dois-je laisser le contrat signé ?',
            highlight: 'Where',
            ruleRevealFr: '« Where » appelle toujours un lieu précis (on Mr. Sato’s desk).',
          },
        ],
        miloTrapFr:
          'En Part 2, une question qui commence par Who/Where/When/Why/How ne peut JAMAIS commencer par « Yes » ou « No » !',
        partMethodFr: 'Part 2 : concentre 100 % de ton attention sur les deux premiers mots.',
      },
      {
        id: 'ch-0-2',
        code: '0.2',
        sectionId: 'sec-0',
        titleFr: '50 Faux amis FR/EN & 60 Verbes irréguliers',
        subtitleFr: 'Éviter les erreurs de traduction littérale',
        unitId: 'foundations',
        grammarTag: 'collocation',
        part: 5,
        color: '#FF4B4B',
        shadow: '#EA2B2B',
        goalFr: 'Éliminer instantanément les faux amis classiques (actually, attend, sensible) et sécuriser les participes passés.',
        pointsGainFr: '+30 à +50 pts',
        explanationFr:
          'Les francophones perdent beaucoup de points à cause de mots transparents trompeurs : « actually » veut dire « en fait », « attend » veut dire « assister à », « eventually » veut dire « finalement ». Maîtriser les 60 verbes irréguliers pros sécurise aussi toute la voix passive (Part 1 & 5).',
        comparisonRows: [
          {
            label: 'Faux ami : attend',
            correct: 'Please attend the briefing (assister à).',
            trap: 'Please attend the train (attendre = wait for).',
          },
          {
            label: 'Verbe irrégulier : write',
            correct: 'The contract was written by Legal.',
            trap: 'The contract was writed by Legal.',
          },
        ],
        interactiveExamples: [
          {
            en: 'Actually, the shipment eventually arrived on time.',
            fr: 'En fait, la livraison est finalement arrivée à l’heure.',
            highlight: 'Actually / eventually',
            ruleRevealFr: 'Deux faux amis majeurs : actually = en fait, eventually = finalement.',
          },
        ],
        miloTrapFr:
          'Ouvre les decks dédiés « Faux amis (50) » et « Verbes irrég. (60) » dans l’onglet Vocabulaire pour les ancrer avec FSRS-7 !',
        partMethodFr: 'Part 5 & 7 : vérifie toujours le vrai sens contextuel des mots transparents.',
      },
    ],
  },
  {
    id: 'sec-1',
    titleFr: 'Section 1 · Fondamentaux & Grammaire clé',
    subtitleFr: 'Les réflexes qui rapportent le plus de points en Parts 1, 2 & 5',
    color: '#58CC02',
    shadow: '#46A302',
    chapters: [
      {
        id: 'ch-1-1',
        code: '1.1',
        sectionId: 'sec-1',
        titleFr: 'Vie de bureau & Nature des mots',
        subtitleFr: 'Word Form (nom, verbe, adjectif, adverbe)',
        unitId: 'offices',
        grammarTag: 'word-form',
        part: 5,
        color: '#58CC02',
        shadow: '#46A302',
        goalFr: 'Identifier la bonne nature grammaticale en moins de 10 secondes dans la Part 5.',
        pointsGainFr: '+30 à +45 pts',
        explanationFr:
          'Quand les 4 propositions partagent la même racine (ex. decide / decision / decisive / decisively), ne traduis pas toute la phrase : repère les mots juste avant et juste après le trou. Un adverbe (-ly) modifie un verbe ou un adjectif ; un adjectif décrit un nom ; un nom suit un déterminant ou une préposition.',
        comparisonRows: [
          {
            label: 'Adverbe + verbe',
            correct: 'She reviewed the invoice carefully.',
            trap: 'She reviewed the invoice careful.',
          },
          {
            label: 'Adjectif + nom',
            correct: 'We received a prompt reply.',
            trap: 'We received a promptly reply.',
          },
          {
            label: 'Nom après déterminant',
            correct: 'The approval is pending.',
            trap: 'The approve is pending.',
          },
        ],
        interactiveExamples: [
          {
            en: 'Please handle this confidential memo efficiently.',
            fr: 'Veuillez traiter ce mémo confidentiel efficacement.',
            highlight: 'efficiently',
            ruleRevealFr: 'Fin de phrase après verbe + COD → il faut un adverbe (-ly).',
          },
          {
            en: 'Our expansion into Europe boosted sales.',
            fr: 'Notre expansion en Europe a dopé les ventes.',
            highlight: 'expansion',
            ruleRevealFr: 'Après le possessif « Our » → nom obligatoire (-tion / -sion).',
          },
        ],
        miloTrapFr:
          'Les suffixes sont tes meilleurs alliés : -tion/-ment/-ness = NOM, -ive/-ous/-able = ADJ, -ly = ADV. Méfie-toi des faux adverbes comme « friendly » ou « timely » qui sont des adjectifs !',
        partMethodFr: 'Part 5 : regarde d’abord les 4 choix. Même racine ? Analyse uniquement la structure autour du trou.',
      },
      {
        id: 'ch-1-2',
        code: '1.2',
        sectionId: 'sec-1',
        titleFr: 'Ressources Humaines & Temps verbaux',
        subtitleFr: 'Marqueurs de temps & Future Perfect',
        unitId: 'personnel',
        grammarTag: 'tense',
        part: 5,
        color: '#FF9600',
        shadow: '#E07B00',
        goalFr: 'Choisir instantanément le bon temps grâce aux marqueurs temporels ETS.',
        pointsGainFr: '+20 à +35 pts',
        explanationFr:
          'Le TOEIC teste rarement des nuances littéraires. Chaque phrase à trou contient un indice concret : « yesterday / last quarter » → prétérit ; « since / for + durée » → present perfect ; « by next Friday / by the end of » → future perfect (will have + participe passé).',
        comparisonRows: [
          {
            label: 'By + date future',
            correct: 'By Friday, we will have hired two engineers.',
            trap: 'By Friday, we hire two engineers.',
          },
          {
            label: 'Since + point de départ',
            correct: 'Ms. Sato has worked here since 2021.',
            trap: 'Ms. Sato works here since 2021.',
          },
        ],
        interactiveExamples: [
          {
            en: 'The HR team has already reviewed all résumés.',
            fr: 'L’équipe RH a déjà examiné tous les CV.',
            highlight: 'has already reviewed',
            ruleRevealFr: '« already » indique un bilan présent → present perfect.',
          },
          {
            en: 'The new policy will take effect next Monday.',
            fr: 'La nouvelle politique entrera en vigueur lundi prochain.',
            highlight: 'will take effect',
            ruleRevealFr: '« next Monday » impose un futur simple.',
          },
        ],
        miloTrapFr:
          'Dès que tu vois « By + moment futur », cherche « will have + PP » du regard ! C’est l’un des marqueurs les plus rentables de la Part 5.',
        partMethodFr: 'Part 5 : vise 20 secondes max par question pour garder 55 minutes pour la Part 7.',
      },
      {
        id: 'ch-1-3',
        code: '1.3',
        sectionId: 'sec-1',
        titleFr: 'Affaires générales & Accord sujet-verbe',
        subtitleFr: 'Sujets longs & expressions de quantité',
        unitId: 'general-business',
        grammarTag: 'agreement',
        part: 5,
        color: '#1CB0F6',
        shadow: '#1899D6',
        goalFr: 'Ne jamais se tromper d’accord même avec un groupe nominal pluriel juste avant le verbe.',
        pointsGainFr: '+15 à +25 pts',
        explanationFr:
          'ETS adore glisser un complément pluriel entre le vrai sujet et le verbe. Barre mentalement tout ce qui suit « of / in / with ». « Each of / Every / Neither / The number of » prennent toujours un verbe au singulier.',
        comparisonRows: [
          {
            label: 'Each of + pluriel',
            correct: 'Each of the clients is invited.',
            trap: 'Each of the clients are invited.',
          },
          {
            label: 'The number of',
            correct: 'The number of orders has risen.',
            trap: 'The number of orders have risen.',
          },
        ],
        interactiveExamples: [
          {
            en: 'The list of updated deadlines is on the portal.',
            fr: 'La liste des échéances mises à jour est sur le portail.',
            highlight: 'The list ... is',
            ruleRevealFr: 'Le vrai sujet est « The list » (singulier), pas « deadlines ».',
          },
        ],
        miloTrapFr:
          'Distingue « The number of + pluriel » (SINGULIER : le nombre) de « A number of + pluriel » (PLURIEL : plusieurs).',
        partMethodFr: 'Part 5 : isole toujours le nom noyau avant la préposition « of ».',
      },
      {
        id: 'ch-1-4',
        code: '1.4',
        sectionId: 'sec-1',
        titleFr: 'Production & Voix passive',
        subtitleFr: 'Part 1 scènes & Part 5 actif/passif',
        unitId: 'manufacturing',
        grammarTag: 'passive',
        part: 1,
        color: '#CE82FF',
        shadow: '#A560E8',
        goalFr: 'Maîtriser le passif d’état vs le passif progressif en Part 1 et Part 5.',
        pointsGainFr: '+20 à +30 pts',
        explanationFr:
          'En Part 5, vérifie s’il y a un complément d’objet direct (COD) juste après le trou : pas de COD = voix passive (be + PP). En Part 1, « is being placed » exige une personne visible en train d’agir, tandis que « has been placed » décrit un résultat déjà fini.',
        comparisonRows: [
          {
            label: 'Sans COD après le verbe',
            correct: 'All boxes were inspected by QA.',
            trap: 'All boxes inspected by QA.',
          },
          {
            label: 'Part 1 état vs action',
            correct: 'Boxes have been arranged on shelves.',
            trap: 'Boxes are being arranged (sans personne visible).',
          },
        ],
        interactiveExamples: [
          {
            en: 'The shipment will be delivered tomorrow morning.',
            fr: 'La livraison sera effectuée demain matin.',
            highlight: 'will be delivered',
            ruleRevealFr: 'La livraison subit l’action et il n’y a pas de COD → passif.',
          },
        ],
        miloTrapFr:
          'En Part 1, dès que tu entends « is being / are being », regarde tout de suite s’il y a un humain actif sur l’image ! Sinon, élimine.',
        partMethodFr: 'Part 1 : observe qui fait quoi, puis les objets au premier plan et leur position exacte.',
      },
    ],
  },
  {
    id: 'sec-2',
    titleFr: 'Section 2 · Voyage, Achats & Cohérence logique',
    subtitleFr: 'Connecteurs, prépositions & compréhension Listening Parts 2, 3 & 4',
    color: '#1CB0F6',
    shadow: '#1899D6',
    chapters: [
      {
        id: 'ch-2-1',
        code: '2.1',
        sectionId: 'sec-2',
        titleFr: 'Voyages & Prépositions exactes',
        subtitleFr: 'Heures, dates, lieux & Part 2 Question-Réponse',
        unitId: 'travel',
        grammarTag: 'preposition',
        part: 2,
        color: '#00CD9C',
        shadow: '#00A881',
        goalFr: 'Éviter les calques du français et repérer les réponses indirectes en Part 2.',
        pointsGainFr: '+20 à +35 pts',
        explanationFr:
          'Mémorise le triangle AT / ON / IN : AT pour une heure ou un point précis (at 9:00, at Gate 12), ON pour un jour/date (on Monday, on May 5), IN pour un mois/année/ville (in July, in Paris).',
        comparisonRows: [
          {
            label: 'Heure vs Jour',
            correct: 'The flight departs on Friday at 10:15.',
            trap: 'The flight departs in Friday on 10:15.',
          },
          {
            label: 'Verbe + préposition figée',
            correct: 'Please comply with safety rules.',
            trap: 'Please comply to safety rules.',
          },
        ],
        interactiveExamples: [
          {
            en: 'Employees are responsible for keeping receipts.',
            fr: 'Les employés sont responsables de conserver leurs reçus.',
            highlight: 'responsible for',
            ruleRevealFr: '« responsible for + V-ing » est une préposition figée ETS.',
          },
        ],
        miloTrapFr:
          'En Part 2, méfie-toi des « sound-alikes » (mots qui sonnent pareil que la question). La bonne réponse reformule souvent l’idée.',
        partMethodFr: 'Part 2 : capte le tout premier mot (Who, Where, When, Why, How, Do/Did) dès la première seconde.',
      },
      {
        id: 'ch-2-2',
        code: '2.2',
        sectionId: 'sec-2',
        titleFr: 'Achats & Connecteurs logiques',
        subtitleFr: 'Although vs Despite · Because vs Due to',
        unitId: 'purchasing',
        grammarTag: 'connector',
        part: 6,
        color: '#FF4B4B',
        shadow: '#EA2B2B',
        goalFr: 'Choisir le bon connecteur selon ce qui suit : clause complète ou groupe nominal.',
        pointsGainFr: '+25 à +40 pts',
        explanationFr:
          'Les conjonctions (although, while, because, since) exigent un SUJET + VERBE. Les prépositions (despite, in spite of, due to, because of, during) exigent un NOM ou V-ing.',
        comparisonRows: [
          {
            label: 'Concession',
            correct: 'Despite the delay, the goods arrived safe.',
            trap: 'Despite it was delayed, the goods arrived safe.',
          },
          {
            label: 'Cause',
            correct: 'Because of the shortage, prices rose.',
            trap: 'Because the shortage, prices rose.',
          },
        ],
        interactiveExamples: [
          {
            en: 'Although the refund took longer, the client was pleased.',
            fr: 'Bien que le remboursement ait pris plus de temps, le client était ravi.',
            highlight: 'Although',
            ruleRevealFr: 'Suivi de sujet + verbe (« the refund took ») → conjonction « Although ».',
          },
        ],
        miloTrapFr:
          'Regarde d’abord s’il y a un VERBE conjugué après le trou ! Pas de verbe = préposition (despite / due to / during).',
        partMethodFr: 'Part 6 : lis la phrase d’avant et la phrase d’après, surtout pour la phrase complète à insérer.',
      },
      {
        id: 'ch-2-3',
        code: '2.3',
        sectionId: 'sec-2',
        titleFr: 'Finance & Gérondif / Infinitif',
        subtitleFr: 'V-ing vs to + BV & lecture de graphiques Part 3',
        unitId: 'finance-budgeting',
        grammarTag: 'gerund-infinitive',
        part: 3,
        color: '#1CB0F6',
        shadow: '#1899D6',
        goalFr: 'Maîtriser les verbes suivis de -ing ou to + BV et décoder les tableaux Part 3.',
        pointsGainFr: '+15 à +25 pts',
        explanationFr:
          'Après une préposition (for, in, of, by, look forward to), utilise TOUJOURS V-ing. Les verbes de projection (plan, decide, agree, offer) prennent « to + BV ».',
        comparisonRows: [
          {
            label: 'Look forward to',
            correct: 'We look forward to meeting your accountant.',
            trap: 'We look forward to meet your accountant.',
          },
          {
            label: 'Avoid / Consider',
            correct: 'Consider upgrading the billing tool.',
            trap: 'Consider to upgrade the billing tool.',
          },
        ],
        interactiveExamples: [
          {
            en: 'Before submitting the invoice, double-check the total.',
            fr: 'Avant d’envoyer la facture, vérifie le total.',
            highlight: 'Before submitting',
            ruleRevealFr: 'Après la préposition « before », le verbe prend -ing.',
          },
        ],
        miloTrapFr:
          'En Part 3 avec graphique, l’audio ne lit pas la bonne case mot pour mot : il te donne un indice (ex. une salle ou un trimestre) à croiser avec le tableau !',
        partMethodFr: 'Part 3 : utilise la pré-lecture pour lire les 3 questions et jeter un œil au graphique avant l’audio.',
      },
      {
        id: 'ch-2-4',
        code: '2.4',
        sectionId: 'sec-2',
        titleFr: 'Développement & Pronoms',
        subtitleFr: 'Sujet, objet, possessif & réfléchi',
        unitId: 'corporate-dev',
        grammarTag: 'pronoun',
        part: 6,
        color: '#58CC02',
        shadow: '#46A302',
        goalFr: 'Choisir sans hésiter entre he/him/his/himself et repérer les renvois en Part 6.',
        pointsGainFr: '+15 à +20 pts',
        explanationFr:
          'Avant un nom → adjectif possessif (their budget). Après un verbe/préposition → objet (them). Quand sujet = objet ou pour insister → réfléchi (themselves).',
        comparisonRows: [
          {
            label: 'Possessif vs Objet',
            correct: 'Please review their proposal.',
            trap: 'Please review them proposal.',
          },
          {
            label: 'Réfléchi d’emphase',
            correct: 'The director signed the contract herself.',
            trap: 'The director signed the contract her.',
          },
        ],
        interactiveExamples: [
          {
            en: 'All attendees must print their own badges.',
            fr: 'Tous les participants doivent imprimer leur propre badge.',
            highlight: 'their',
            ruleRevealFr: 'Suit un groupe nominal (« own badges ») → adjectif possessif.',
          },
        ],
        miloTrapFr:
          'En Part 6, les pronoms « this / these / it » sont des flèches qui pointent vers la phrase précédente : ils révèlent souvent la phrase entière à insérer.',
        partMethodFr: 'Part 6 : vérifie toujours à quoi renvoie chaque pronom démonstratif.',
      },
    ],
  },
  {
    id: 'sec-3',
    titleFr: 'Section 3 · Maîtrise C1 & Compréhension avancée',
    subtitleFr: 'Relatives, collocations, inversion & stratégie Part 4 / Part 7',
    color: '#FF9600',
    shadow: '#E07B00',
    chapters: [
      {
        id: 'ch-3-1',
        code: '3.1',
        sectionId: 'sec-3',
        titleFr: 'Immobilier & Propositions relatives',
        subtitleFr: 'Who, which, whose, where',
        unitId: 'housing-property',
        grammarTag: 'relative-clause',
        part: 4,
        color: '#FF9600',
        shadow: '#E07B00',
        goalFr: 'Relier les informations sans erreur et anticiper les exposés Part 4.',
        pointsGainFr: '+15 à +25 pts',
        explanationFr:
          'Utilise WHO pour une personne sujet, WHICH pour une chose, WHERE pour un lieu, et WHOSE (+ nom sans article) pour exprimer la possession.',
        comparisonRows: [
          {
            label: 'Possession (whose)',
            correct: 'The tenant whose lease ends moved out.',
            trap: 'The tenant who lease ends moved out.',
          },
          {
            label: 'Personne vs chose',
            correct: 'The architect who designed the lobby.',
            trap: 'The architect which designed the lobby.',
          },
        ],
        interactiveExamples: [
          {
            en: 'We visited the building where the summit will take place.',
            fr: 'Nous avons visité l’immeuble où le sommet aura lieu.',
            highlight: 'where',
            ruleRevealFr: 'Un lieu suivi d’une phrase complète → pronom relatif « where ».',
          },
        ],
        miloTrapFr:
          'En Part 4, les réponses arrivent dans l’ordre chronologique de l’exposé. Note mentalement les lieux et chiffres dès le début !',
        partMethodFr: 'Part 4 : identifie le contexte dès la première phrase (voicemail, annonce, briefing).',
      },
      {
        id: 'ch-3-2',
        code: '3.2',
        sectionId: 'sec-3',
        titleFr: 'Événements & Adjectifs -ed / -ing',
        subtitleFr: 'Ressenti vs cause',
        unitId: 'entertainment',
        grammarTag: 'adjective-ed-ing',
        part: 7,
        color: '#CE82FF',
        shadow: '#A560E8',
        goalFr: 'Différencier instantanément interested/interesting, pleased/pleasing, satisfied/satisfying.',
        pointsGainFr: '+10 à +20 pts',
        explanationFr:
          'La règle est simple : la cause porte -ing (the keynote was inspiring) ; la personne qui ressent l’émotion porte -ed (the audience was inspired).',
        comparisonRows: [
          {
            label: 'Personne qui ressent',
            correct: 'Guests were delighted with the venue.',
            trap: 'Guests were delighting with the venue.',
          },
          {
            label: 'Événement / chose',
            correct: 'It was an exciting exhibition.',
            trap: 'It was an excited exhibition.',
          },
        ],
        interactiveExamples: [
          {
            en: 'The attendees were impressed by the keynote.',
            fr: 'Les participants ont été impressionnés par la conférence.',
            highlight: 'impressed',
            ruleRevealFr: 'Sujet humain qui ressent un effet → participe passé (-ed).',
          },
        ],
        miloTrapFr:
          'Une personne peut parfois être « -ing » si elle est la cause (an inspiring speaker). Demande-toi toujours : qui ressent ? qui provoque ?',
        partMethodFr: 'Part 7 : lis la question avant le texte et repère les paraphrases exactes.',
      },
      {
        id: 'ch-3-3',
        code: '3.3',
        sectionId: 'sec-3',
        titleFr: 'Restauration, Santé & Collocations',
        subtitleFr: 'Duos lexicaux officiels & paraphrases Part 7',
        unitId: 'dining-out',
        grammarTag: 'collocation',
        part: 7,
        color: '#00CD9C',
        shadow: '#00A881',
        goalFr: 'Maîtriser les associations naturelles et les synonymes récurrents en Part 7.',
        pointsGainFr: '+25 à +40 pts',
        explanationFr:
          'Dans la Part 7, la bonne réponse n’est presque jamais copiée mot pour mot : « complimentary » devient « free », « postpone » devient « delay », « reach an agreement » devient « settle ».',
        comparisonRows: [
          {
            label: 'Respecter une échéance',
            correct: 'We must meet the Friday deadline.',
            trap: 'We must catch the Friday deadline.',
          },
          {
            label: 'Prendre une décision',
            correct: 'They made a final decision.',
            trap: 'They took a final decision.',
          },
        ],
        interactiveExamples: [
          {
            en: 'Complimentary refreshments are served in the atrium.',
            fr: 'Des rafraîchissements gratuits sont servis dans l’atrium.',
            highlight: 'Complimentary',
            ruleRevealFr: 'Paraphrase classique ETS : complimentary = free of charge.',
          },
        ],
        miloTrapFr:
          'Ne choisis pas la réponse qui répète exactement les mots du texte : vérifie toujours le sens ! Les vraies réponses utilisent des synonymes.',
        partMethodFr: 'Part 7 : sur les doubles/triples passages, croise la date ou le code entre les documents.',
      },
      {
        id: 'ch-3-4',
        code: '3.4',
        sectionId: 'sec-3',
        titleFr: 'Tech / IT & Inversion / Subjonctif',
        subtitleFr: 'Structures C1 (Should you…, recommend that…)',
        unitId: 'technical-areas',
        grammarTag: 'inversion-subjunctive',
        part: 5,
        color: '#FF4B4B',
        shadow: '#EA2B2B',
        goalFr: 'Débloquer les questions les plus sélectives du score 900+.',
        pointsGainFr: '+15 à +25 pts',
        explanationFr:
          'Inversion formelle : « Should you need help… » remplace « If you need help… » et prend la base verbale. Subjonctif mandatif : après insist/recommend/require/essential THAT, le verbe reste à la base verbale (sans -s ni will).',
        comparisonRows: [
          {
            label: 'Should-inversion',
            correct: 'Should you have questions, email IT.',
            trap: 'Should you will have questions, email IT.',
          },
          {
            label: 'Subjonctif mandatif',
            correct: 'We recommend that he update his password.',
            trap: 'We recommend that he updates his password.',
          },
        ],
        interactiveExamples: [
          {
            en: 'It is essential that every developer run the security check.',
            fr: 'Il est essentiel que chaque développeur exécute le contrôle de sécurité.',
            highlight: 'run',
            ruleRevealFr: 'Après « essential that », toujours la base verbale (« run », pas « runs »).',
          },
        ],
        miloTrapFr:
          'Si tu vois « Should + sujet » en début de phrase sans point d’interrogation à la fin, traduis-le simplement par « Si jamais… » !',
        partMethodFr: 'Part 5 : vérifie toujours la ponctuation en fin de phrase avant d’exclure une inversion.',
      },
    ],
  },
];

export const ALL_CHAPTERS: CourseChapter[] = COURSE_SECTIONS.flatMap((s) => s.chapters);

// Enrich every chapter systematically with 30s summary, 3-second trigger keywords & 2-question mini-quiz
const CHAPTER_ENRICHMENT: Record<
  string,
  Pick<Required<CourseChapter>, 'summary30sFr' | 'triggerKeywords' | 'miniQuiz'>
> = {
  'ch-0-1': {
    summary30sFr: 'Capte Who/Where/When/Why/How dès la 1re seconde en Part 2. Jamais de Yes/No après un mot en Wh-.',
    triggerKeywords: ['Who', 'Where', 'When', 'Why', 'yesterday', 'tomorrow'],
    miniQuiz: [
      {
        question: '« When is the invoice due? » — Quelle réponse est logique ?',
        choices: ['Yes, I sent it.', 'By Friday at 5 P.M.', 'In the lobby.'],
        correctIndex: 1,
        explanationFr: '« When » demande un moment précis → « By Friday at 5 P.M. ».',
      },
      {
        question: 'We ___ the updated contract yesterday.',
        choices: ['sent', 'have sent', 'will send'],
        correctIndex: 0,
        explanationFr: '« yesterday » impose le prétérit simple (« sent »).',
      },
    ],
  },
  'ch-0-2': {
    summary30sFr: 'Ne traduis jamais mot à mot les mots transparents : actually = en fait, attend = assister à, eventually = finalement.',
    triggerKeywords: ['actually', 'attend', 'eventually', 'sensible', 'was written'],
    miniQuiz: [
      {
        question: 'Que signifie « attend a conference » ?',
        choices: ['Attendre une conférence', 'Assister à une conférence', 'Annuler une conférence'],
        correctIndex: 1,
        explanationFr: '« attend » est un faux ami classique : il signifie « assister à ».',
      },
      {
        question: 'The memo was ___ by the manager.',
        choices: ['writed', 'wrote', 'written'],
        correctIndex: 2,
        explanationFr: 'Voix passive → participe passé irrégulier de write = « written ».',
      },
    ],
  },
  'ch-1-1': {
    summary30sFr: '4 choix de même racine = question de nature de mot (-tion NOM, -ive/-able ADJ, -ly ADV).',
    triggerKeywords: ['-tion / -ment', '-ive / -able', '-ly', 'a / the + ___'],
    miniQuiz: [
      {
        question: 'The team completed the project very ___.',
        choices: ['efficient', 'efficiently', 'efficiency'],
        correctIndex: 1,
        explanationFr: 'Après un verbe d’action + COD, on utilise l’adverbe « efficiently ».',
      },
      {
        question: 'Please send us your written ___.',
        choices: ['approve', 'approved', 'approval'],
        correctIndex: 2,
        explanationFr: 'Après « your written » (adjectif), il faut un nom : « approval ».',
      },
    ],
  },
  'ch-1-2': {
    summary30sFr: 'Le marqueur temporel dicte tout : since → present perfect, by next week → will have + PP.',
    triggerKeywords: ['since', 'already', 'by Friday', 'next Monday'],
    miniQuiz: [
      {
        question: 'By next month, we ___ our new office.',
        choices: ['will have opened', 'opened', 'are open'],
        correctIndex: 0,
        explanationFr: '« By + date future » déclenche le future perfect.',
      },
      {
        question: 'She has managed this branch ___ 2022.',
        choices: ['since', 'for', 'yesterday'],
        correctIndex: 0,
        explanationFr: '2022 est un point de départ précis → « since ».',
      },
    ],
  },
  'ch-1-3': {
    summary30sFr: 'Barre mentalement « of + pluriel ». Each of / Every / The number of = verbe SINGULIER.',
    triggerKeywords: ['Each of', 'Every', 'The number of', 'Neither'],
    miniQuiz: [
      {
        question: 'Each of the applicants ___ a valid ID.',
        choices: ['has', 'have', 'having'],
        correctIndex: 0,
        explanationFr: '« Each of » est toujours suivi d’un verbe au singulier (« has »).',
      },
      {
        question: 'The number of orders ___ sharply.',
        choices: ['have risen', 'has risen', 'rise'],
        correctIndex: 1,
        explanationFr: '« The number of » = singulier (« has risen »).',
      },
    ],
  },
  'ch-1-4': {
    summary30sFr: 'Pas de COD après le verbe = voix passive (be + PP). En Part 1, « is being » exige une personne visible.',
    triggerKeywords: ['by + agent', 'be + PP', 'is being', 'has been'],
    miniQuiz: [
      {
        question: 'All invoices must ___ by Friday.',
        choices: ['approve', 'be approved', 'approved'],
        correctIndex: 1,
        explanationFr: 'Les factures subissent l’action → « be approved ».',
      },
      {
        question: 'Photo d’entrepôt vide avec cartons rangés :',
        choices: ['Boxes are being stacked.', 'Boxes have been stacked.', 'Boxes are stacking.'],
        correctIndex: 1,
        explanationFr: 'Aucune personne active visible → passif d’état « have been stacked ».',
      },
    ],
  },
  'ch-2-1': {
    summary30sFr: 'AT = heure précise, ON = jour/date, IN = mois/année/ville. Attention aux prépositions figées.',
    triggerKeywords: ['at 9:00', 'on Monday', 'in May', 'comply with', 'responsible for'],
    miniQuiz: [
      {
        question: 'The conference starts ___ Tuesday ___ 9 A.M.',
        choices: ['in / on', 'on / at', 'at / in'],
        correctIndex: 1,
        explanationFr: 'Jour = ON, heure précise = AT.',
      },
      {
        question: 'All staff must comply ___ safety rules.',
        choices: ['to', 'at', 'with'],
        correctIndex: 2,
        explanationFr: 'Locution figée ETS : « comply with ».',
      },
    ],
  },
  'ch-2-2': {
    summary30sFr: 'Verbe conjugué après le trou = although / because. Nom seul ou V-ing = despite / due to.',
    triggerKeywords: ['although', 'despite', 'because of', 'due to', 'while'],
    miniQuiz: [
      {
        question: '___ the heavy rain, the event started on time.',
        choices: ['Although', 'Despite', 'Because'],
        correctIndex: 1,
        explanationFr: 'Suivi d’un nom (« the heavy rain ») → préposition « Despite ».',
      },
      {
        question: '___ he was late, he gave a great pitch.',
        choices: ['Despite', 'Because of', 'Although'],
        correctIndex: 2,
        explanationFr: 'Suivi de sujet + verbe (« he was late ») → conjonction « Although ».',
      },
    ],
  },
  'ch-2-3': {
    summary30sFr: 'Après toute préposition (y compris « look forward to ») → V-ing. Après plan/decide/agree → to + BV.',
    triggerKeywords: ['look forward to', 'before', 'consider', 'avoid', 'plan to'],
    miniQuiz: [
      {
        question: 'We look forward to ___ your team.',
        choices: ['meet', 'meeting', 'met'],
        correctIndex: 1,
        explanationFr: 'Dans « look forward to », « to » est une préposition → V-ing.',
      },
      {
        question: 'They agreed ___ the deadline.',
        choices: ['extend', 'extending', 'to extend'],
        correctIndex: 2,
        explanationFr: '« agree » est toujours suivi de « to + base verbale ».',
      },
    ],
  },
  'ch-2-4': {
    summary30sFr: 'Avant un nom → possessif (their). Après verbe/prép. → objet (them). Pour insister → réfléchi (themselves).',
    triggerKeywords: ['their', 'them', 'himself / herself', 'this / these'],
    miniQuiz: [
      {
        question: 'Please review ___ quarterly budget.',
        choices: ['they', 'them', 'their'],
        correctIndex: 2,
        explanationFr: 'Avant un groupe nominal → adjectif possessif « their ».',
      },
      {
        question: 'The director signed the lease ___.',
        choices: ['she', 'her', 'herself'],
        correctIndex: 2,
        explanationFr: 'Pronom réfléchi d’emphase : « herself ».',
      },
    ],
  },
  'ch-3-1': {
    summary30sFr: 'Who = personne, which = chose, where = lieu, whose + nom = possession.',
    triggerKeywords: ['who', 'which', 'whose', 'where'],
    miniQuiz: [
      {
        question: 'The manager ___ laptop broke got a new one.',
        choices: ['who', 'whose', 'which'],
        correctIndex: 1,
        explanationFr: 'Nom sans article juste après le trou (« laptop ») → « whose ».',
      },
      {
        question: 'The hall ___ the summit takes place is downtown.',
        choices: ['where', 'who', 'whose'],
        correctIndex: 0,
        explanationFr: 'Lieu suivi d’une clause complète → « where ».',
      },
    ],
  },
  'ch-3-2': {
    summary30sFr: 'Cause de l’émotion = -ing (interesting keynote). Personne qui ressent = -ed (interested audience).',
    triggerKeywords: ['pleased', 'pleasing', 'impressed', 'exciting'],
    miniQuiz: [
      {
        question: 'The clients were very ___ with the demo.',
        choices: ['pleasing', 'pleased', 'please'],
        correctIndex: 1,
        explanationFr: 'Les clients ressentent la satisfaction → « pleased » (-ed).',
      },
      {
        question: 'It was an ___ keynote lecture.',
        choices: ['inspired', 'inspiring', 'inspire'],
        correctIndex: 1,
        explanationFr: 'La conférence provoque l’inspiration → « inspiring » (-ing).',
      },
    ],
  },
  'ch-3-3': {
    summary30sFr: 'Apprends les collocations naturelles (meet a deadline, make a decision) et repère les paraphrases Part 7.',
    triggerKeywords: ['complimentary = free', 'postpone = delay', 'meet a deadline', 'make a decision'],
    miniQuiz: [
      {
        question: 'We must ___ the Friday deadline.',
        choices: ['catch', 'meet', 'take'],
        correctIndex: 1,
        explanationFr: 'Collocation officielle : « meet a deadline ».',
      },
      {
        question: 'Dans la Part 7, « complimentary breakfast » signifie :',
        choices: ['Petit-déjeuner complet', 'Petit-déjeuner gratuit', 'Petit-déjeuner tardif'],
        correctIndex: 1,
        explanationFr: 'Paraphrase ETS ultra fréquente : complimentary = free.',
      },
    ],
  },
  'ch-3-4': {
    summary30sFr: '« Should you… » = « If you… » (+ base verbale). Après recommend/essential THAT → base verbale sans -s.',
    triggerKeywords: ['Should you', 'recommend that', 'essential that', 'insist that'],
    miniQuiz: [
      {
        question: '___ you have questions, please call HR.',
        choices: ['Should', 'Will', 'Would'],
        correctIndex: 0,
        explanationFr: 'Inversion conditionnelle formelle : « Should you have… ».',
      },
      {
        question: 'It is essential that he ___ on time.',
        choices: ['arrives', 'arrive', 'will arrive'],
        correctIndex: 1,
        explanationFr: 'Subjonctif mandatif → base verbale « arrive » (sans -s).',
      },
    ],
  },
};

for (const ch of ALL_CHAPTERS) {
  const enrich = CHAPTER_ENRICHMENT[ch.id];
  if (enrich) {
    ch.summary30sFr = enrich.summary30sFr;
    ch.triggerKeywords = enrich.triggerKeywords;
    ch.miniQuiz = enrich.miniQuiz;
  }
}

export const GRAMMAR_COURSES: GrammarCourseCard[] = ALL_CHAPTERS.map((ch) => ({
  tag: ch.grammarTag,
  titleFr: ch.titleFr,
  shortFr: ch.subtitleFr,
  color: ch.color,
  shadow: ch.shadow,
  ruleFr: ch.explanationFr,
  correctEx: ch.comparisonRows[0]?.correct ?? '',
  wrongEx: ch.comparisonRows[0]?.trap ?? '',
  trapFr: ch.miloTrapFr,
}));

export const PART_METHODS: PartMethodCard[] = [
  {
    part: 1,
    titleFr: 'Part 1 · Photographies',
    countLabel: '6 questions',
    color: '#1CB0F6',
    shadow: '#1899D6',
    methodFr: 'Observe d’abord qui fait quoi, les objets au premier plan et la position (on, next to, behind).',
    tipFr: 'Élimine les pièges de passif progressif : « is being placed » exige une personne visible en train d’agir.',
  },
  {
    part: 2,
    titleFr: 'Part 2 · Question-Réponse',
    countLabel: '25 questions',
    color: '#00CD9C',
    shadow: '#00A881',
    methodFr: 'Capte le tout premier mot (Who, Where, When, Why, How, Do/Did/Are) et élimine les réponses hors-sujet.',
    tipFr: 'Méfie-toi des mots répétés de la question (sound-alikes) : ils sont presque toujours faux.',
  },
  {
    part: 3,
    titleFr: 'Part 3 · Conversations',
    countLabel: '39 questions (13 × 3)',
    color: '#58CC02',
    shadow: '#46A302',
    methodFr: 'Utilise la pré-lecture pour survoler les 3 questions avant l’audio et repérer qui parle.',
    tipFr: 'Les questions avec graphique/tableau testent souvent la ligne que le locuteur ne cite PAS directement.',
  },
  {
    part: 4,
    titleFr: 'Part 4 · Exposés courts',
    countLabel: '30 questions (10 × 3)',
    color: '#CE82FF',
    shadow: '#A560E8',
    methodFr: 'Identifie le contexte dès la première phrase (message vocal, annonce aéroport, réunion).',
    tipFr: 'Les réponses suivent généralement l’ordre chronologique du monologue.',
  },
  {
    part: 5,
    titleFr: 'Part 5 · Phrases à trous',
    countLabel: '30 questions · 10 min',
    color: '#FF9600',
    shadow: '#E07B00',
    methodFr: 'Regarde les 4 choix d’abord : même racine = grammaire (word form) ; mots différents = vocabulaire.',
    tipFr: 'Vise 20 secondes max par question pour garder 55 minutes pour la Part 7.',
  },
  {
    part: 6,
    titleFr: 'Part 6 · Textes à trous',
    countLabel: '16 questions · 10 min',
    color: '#FF4B4B',
    shadow: '#EA2B2B',
    methodFr: 'Lis le paragraphe entier autour de chaque trou, surtout pour la phrase complète à insérer.',
    tipFr: 'Cherche les pronoms de renvoi (this, these, however, it) qui lient la phrase au reste du texte.',
  },
  {
    part: 7,
    titleFr: 'Part 7 · Compréhension écrite',
    countLabel: '54 questions · 55 min',
    color: '#FFC800',
    shadow: '#E5A800',
    methodFr: 'Lis la question avant le texte. Pour les doubles/triples passages, croise les infos entre documents.',
    tipFr: 'Repère les paraphrases exactes (ex. « complimentary » = « free », « postpone » = « delay »).',
  },
];
