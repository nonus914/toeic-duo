import type { GrammarBlitzBankId } from '../types/toeic';

export interface TenseRow {
  name: string;
  formation: string;
  usageFr: string;
  triggers: string[];
  exampleEn: string;
  exampleFr: string;
}

export interface TrapComparison {
  title: string;
  ruleFr: string;
  correctEn: string;
  trapEn: string;
}

export interface ConnectorEntry {
  en: string;
  fr: string;
  syntax: string;
  exampleEn: string;
  exampleFr: string;
}

export interface ConnectorFamily {
  id: string;
  titleFr: string;
  color: string;
  subtitleFr: string;
  items: ConnectorEntry[];
}

export interface ClauseVsNounRow {
  meaningFr: string;
  clauseWord: string;
  nounWord: string;
  clauseExampleEn: string;
  nounExampleEn: string;
  exampleFr: string;
}

export const TENSES_MASTERCLASS_META: {
  id: GrammarBlitzBankId;
  titleFr: string;
  subtitleFr: string;
  badgeFr: string;
  color: string;
  shadow: string;
  ctaLabel: string;
} = {
  id: 'tenses',
  titleFr: 'Maîtriser les Temps au TOEIC',
  subtitleFr: '10 temps clés · 5 pièges mortels · Méthode 3 sec',
  badgeFr: 'Masterclass 1 · 100 Q',
  color: '#1CB0F6',
  shadow: '#1899D6',
  ctaLabel: 'Lancer le Méga-Blitz Temps (15 Q piochées sur 100)',
};

export const CONNECTORS_MASTERCLASS_META = {
  id: 'connectors' as GrammarBlitzBankId,
  titleFr: 'Tous les Connecteurs Logiques',
  subtitleFr: '6 familles · Traductions FR · + S+V vs + Nom',
  badgeFr: 'Masterclass 2 · 100 Q',
  color: '#FF9600',
  shadow: '#E07B00',
  ctaLabel: 'Lancer le Méga-Blitz Connecteurs (15 Q piochées sur 100)',
};

export const TEN_KEY_TENSES: TenseRow[] = [
  {
    name: 'Present Simple',
    formation: 'S + BV (+ -s/-es à he/she/it)',
    usageFr: 'Habitudes pro, règles, horaires fixes et faits permanents.',
    triggers: ['every quarter', 'always', 'usually', 'normally', 'each year'],
    exampleEn: 'The shuttle bus departs every fifteen minutes.',
    exampleFr: 'La navette part toutes les quinze minutes.',
  },
  {
    name: 'Present Continuous',
    formation: 'S + am/is/are + V-ing',
    usageFr: 'Action en cours au moment où l’on parle ou tendance temporaire.',
    triggers: ['right now', 'currently', 'at the moment', 'this week', 'today'],
    exampleEn: 'Engineers are deploying a security patch right now.',
    exampleFr: 'Les ingénieurs déploient un correctif de sécurité en ce moment.',
  },
  {
    name: 'Past Simple',
    formation: 'S + V-ed (ou forme irrégulière)',
    usageFr: 'Action terminée à une date passée précise et révolue.',
    triggers: ['yesterday', 'last year', 'in 2022', 'six months ago'],
    exampleEn: 'The subsidiary opened its Lyon warehouse in 2021.',
    exampleFr: 'La filiale a ouvert son entrepôt de Lyon en 2021.',
  },
  {
    name: 'Past Continuous',
    formation: 'S + was/were + V-ing',
    usageFr: 'Action en cours dans le passé, souvent interrompue par un Past Simple.',
    triggers: ['while', 'at 7:30 a.m. yesterday', 'when + Past Simple'],
    exampleEn: 'The printer jammed while she was copying the report.',
    exampleFr: 'L’imprimante s’est enrayée pendant qu’elle photocopiait le rapport.',
  },
  {
    name: 'Present Perfect',
    formation: 'S + have/has + Participe Passé',
    usageFr: 'Lien passé → présent : bilan, durée en cours ou résultat actuel.',
    triggers: ['since', 'for', 'already', 'yet', 'so far', 'recently', 'over the past'],
    exampleEn: 'Since 2022, our firm has opened three laboratories.',
    exampleFr: 'Depuis 2022, notre entreprise a ouvert trois laboratoires.',
  },
  {
    name: 'Past Perfect',
    formation: 'S + had + Participe Passé',
    usageFr: 'Action terminée AVANT une autre action passée (antériorité).',
    triggers: ['by the time + past', 'before + past', 'after', 'by 5 p.m. yesterday'],
    exampleEn: 'By the time we arrived, the flight had already closed.',
    exampleFr: 'Au moment où nous sommes arrivés, le vol avait déjà fermé.',
  },
  {
    name: 'Future (will / going to)',
    formation: 'S + will + BV  |  am/is/are going to + BV',
    usageFr: 'Décision, prévision ou planification future claire.',
    triggers: ['tomorrow', 'next week', 'tonight', 'soon'],
    exampleEn: 'Our economist will present the forecast tomorrow.',
    exampleFr: 'Notre économiste présentera les prévisions demain.',
  },
  {
    name: 'Future Perfect',
    formation: 'S + will have + Participe Passé',
    usageFr: 'Action qui sera DÉJÀ accomplie avant une échéance future.',
    triggers: ['by next Friday', 'by December 31', 'by the end of the quarter'],
    exampleEn: 'By next Friday, the team will have analyzed all survey data.',
    exampleFr: 'D’ici vendredi prochain, l’équipe aura analysé toutes les données.',
  },
  {
    name: 'Voix Passive',
    formation: 'S + be (conjugué) + Participe Passé',
    usageFr: 'Le sujet subit l’action (souvent un objet + « by + agent »).',
    triggers: ['by + agent', 'sujet inanimé', 'is being', 'was sent', 'must be'],
    exampleEn: 'All defective units must be returned to the factory.',
    exampleFr: 'Toutes les unités défectueuses doivent être renvoyées à l’usine.',
  },
  {
    name: 'Conditionnels 1 / 2 / 3',
    formation: '1: If+Prés → will  |  2: If+Past → would  |  3: If+had PP → would have PP',
    usageFr: 'Hypothèse réelle (1), irréelle présent (2), regret passé (3).',
    triggers: ['if', 'unless', 'should + S + BV', 'had + S + PP'],
    exampleEn: 'If we had ordered earlier, we would have saved 15 percent.',
    exampleFr: 'Si nous avions commandé plus tôt, nous aurions économisé 15 %.',
  },
];

export const DEADLY_TENSE_TRAPS: TrapComparison[] = [
  {
    title: '1. Past Simple vs Present Perfect',
    ruleFr: 'Date finie (last year, in 2022, ago) → Past Simple. Période ouverte (since, for, so far) → Present Perfect.',
    correctEn: 'Revenue grew by 14% last year. / It has grown since 2022.',
    trapEn: 'Revenue has grown by 14% last year.',
  },
  {
    title: '2. By + date future → Future Perfect',
    ruleFr: 'Dès que tu vois « by + échéance future », choisis will have + participe passé.',
    correctEn: 'By next Friday, IT will have completed the migration.',
    trapEn: 'By next Friday, IT completed the migration.',
  },
  {
    title: '3. Jamais « will » après un connecteur temporel',
    ruleFr: 'Après before / when / once / as soon as / until dans une phrase au futur, utilise le Present Simple.',
    correctEn: 'As soon as legal approves the draft, we will send it.',
    trapEn: 'As soon as legal will approve the draft, we will send it.',
  },
  {
    title: '4. Past Perfect = passé du passé',
    ruleFr: 'Action antérieure à un autre verbe au passé → had + participe passé.',
    correctEn: 'When he entered, assistants had already distributed the files.',
    trapEn: 'When he entered, assistants have already distributed the files.',
  },
  {
    title: '5. Voix Active vs Voix Passive',
    ruleFr: 'Un objet (invoice, report, unit) ne fait pas l’action : s’il n’y a pas de COD après le trou, pense au passif.',
    correctEn: 'The revised budget will be discussed Tuesday.',
    trapEn: 'The revised budget will discuss Tuesday.',
  },
];

export const THREE_SECOND_METHOD = [
  {
    step: '1',
    title: 'Marqueur temporel',
    desc: 'Repère yesterday, since, by next Friday, currently, while… Il élimine 2 options sur 4 immédiatement.',
  },
  {
    step: '2',
    title: 'Actif ou Passif ?',
    desc: 'Le sujet fait-il l’action ou la subit-il ? Regarde s’il y a un complément d’objet (COD) ou « by ».',
  },
  {
    step: '3',
    title: 'Singulier ou Pluriel ?',
    desc: 'Accord final avec le vrai sujet (ignore les groupes entre virgules ou après « of »).',
  },
];

export const CONNECTOR_FAMILIES: ConnectorFamily[] = [
  {
    id: 'concession',
    titleFr: '1. Concession / Opposition',
    color: '#FF4B4B',
    subtitleFr: 'Bien que, malgré, cependant, tandis que',
    items: [
      {
        en: 'although / though / even though',
        fr: 'bien que / même si',
        syntax: '+ S + V',
        exampleEn: 'Although the flight was delayed, he arrived on time.',
        exampleFr: 'Bien que le vol ait été retardé, il est arrivé à temps.',
      },
      {
        en: 'despite / in spite of',
        fr: 'malgré / en dépit de',
        syntax: '+ Nom / V-ing',
        exampleEn: 'Despite rising costs, profit margins held steady.',
        exampleFr: 'Malgré la hausse des coûts, les marges sont restées stables.',
      },
      {
        en: 'however / nevertheless / nonetheless',
        fr: 'cependant / néanmoins',
        syntax: '; ___ , (adverbe)',
        exampleEn: 'The app is simple; however, staff requested a guide.',
        exampleFr: 'L’appli est simple ; cependant, le staff a demandé un guide.',
      },
      {
        en: 'whereas / while',
        fr: 'tandis que / alors que',
        syntax: '+ S + V',
        exampleEn: 'Asia grew strongly, whereas Europe stayed flat.',
        exampleFr: 'L’Asie a progressé, tandis que l’Europe est restée stable.',
      },
    ],
  },
  {
    id: 'cause',
    titleFr: '2. Cause',
    color: '#1CB0F6',
    subtitleFr: 'Parce que, puisque, en raison de, grâce à',
    items: [
      {
        en: 'because / since / as',
        fr: 'parce que / puisque / car',
        syntax: '+ S + V',
        exampleEn: 'We moved the meeting because the projector failed.',
        exampleFr: 'Nous avons déplacé la réunion car le projecteur a lâché.',
      },
      {
        en: 'because of / due to / owing to',
        fr: 'à cause de / en raison de',
        syntax: '+ Nom',
        exampleEn: 'Flights were delayed due to thick fog.',
        exampleFr: 'Les vols ont été retardés en raison d’un épais brouillard.',
      },
      {
        en: 'thanks to',
        fr: 'grâce à (cause positive)',
        syntax: '+ Nom',
        exampleEn: 'Thanks to strong demand, Q4 beat projections.',
        exampleFr: 'Grâce à la forte demande, le T4 a dépassé les prévisions.',
      },
    ],
  },
  {
    id: 'consequence',
    titleFr: '3. Conséquence',
    color: '#58CC02',
    subtitleFr: 'Par conséquent, ainsi, donc',
    items: [
      {
        en: 'therefore / consequently / thus',
        fr: 'par conséquent / ainsi',
        syntax: '; ___ , (adverbe)',
        exampleEn: 'We missed the cutoff; therefore, delivery is tomorrow.',
        exampleFr: 'Nous avons raté la limite ; donc la livraison est demain.',
      },
      {
        en: 'as a result',
        fr: 'en conséquence',
        syntax: '. ___ , (transition)',
        exampleEn: 'Bugs emerged. As a result, we delayed the launch.',
        exampleFr: 'Des bugs sont apparus. En conséquence, on a reporté.',
      },
      {
        en: 'so',
        fr: 'donc',
        syntax: ', so + S + V',
        exampleEn: 'The elevator is out, so please take the stairs.',
        exampleFr: 'L’ascenseur est en panne, donc prenez les escaliers.',
      },
    ],
  },
  {
    id: 'condition',
    titleFr: '4. Condition & Restriction',
    color: '#FF9600',
    subtitleFr: 'À moins que, à condition que, au cas où, sinon',
    items: [
      {
        en: 'unless',
        fr: 'à moins que (si ne… pas)',
        syntax: '+ S + V',
        exampleEn: 'You cannot enter unless you hold a Level 3 badge.',
        exampleFr: 'Vous ne pouvez pas entrer sans badge niveau 3.',
      },
      {
        en: 'provided that / as long as',
        fr: 'à condition que / tant que',
        syntax: '+ S + V',
        exampleEn: 'We ship tomorrow provided that payment clears.',
        exampleFr: 'On expédie demain à condition que le paiement passe.',
      },
      {
        en: 'in case',
        fr: 'au cas où (précaution)',
        syntax: '+ S + V',
        exampleEn: 'Print the itinerary in case Wi-Fi fails.',
        exampleFr: 'Imprime l’itinéraire au cas où le Wi-Fi lâcherait.',
      },
      {
        en: 'otherwise / whether… or',
        fr: 'sinon  |  si… ou…',
        syntax: '; otherwise,  |  whether + inf./S+V',
        exampleEn: 'Submit before noon; otherwise, payroll is delayed.',
        exampleFr: 'Envoie avant midi ; sinon, la paie sera retardée.',
      },
    ],
  },
  {
    id: 'time-simultaneity',
    titleFr: '5. Temps & Simultanéité',
    color: '#CE82FF',
    subtitleFr: 'Pendant, avant, après, dès que, jusqu’à',
    items: [
      {
        en: 'while vs during',
        fr: 'pendant que vs pendant',
        syntax: 'while + S+V  |  during + Nom',
        exampleEn: 'Silence phones during the talk / while he speaks.',
        exampleFr: 'Silence pendant l’exposé / pendant qu’il parle.',
      },
      {
        en: 'until / by the time / once',
        fr: 'jusqu’à ce que / au moment où / dès que',
        syntax: '+ S + V',
        exampleEn: 'Once we get the signed PO, production starts.',
        exampleFr: 'Dès réception du bon signé, la production démarre.',
      },
      {
        en: 'prior to / following',
        fr: 'avant / à la suite de',
        syntax: '+ Nom',
        exampleEn: 'Prior to the deadline, all invoices must be signed.',
        exampleFr: 'Avant la date limite, chaque facture doit être signée.',
      },
    ],
  },
  {
    id: 'addition-purpose',
    titleFr: '6. Addition & But',
    color: '#00CD9C',
    subtitleFr: 'De plus, en plus de, afin de / afin que, corrélatives',
    items: [
      {
        en: 'moreover / furthermore / in addition',
        fr: 'de plus / en outre',
        syntax: '; ___ , (adverbe)',
        exampleEn: 'It saves time; moreover, it cuts printing costs.',
        exampleFr: 'Cela gagne du temps ; de plus, cela réduit les coûts.',
      },
      {
        en: 'in addition to / besides',
        fr: 'en plus de / outre',
        syntax: '+ Nom / V-ing',
        exampleEn: 'In addition to reducing waste, it lowered fees.',
        exampleFr: 'En plus de réduire les déchets, cela baisse les frais.',
      },
      {
        en: 'in order to / so as to  vs  so that',
        fr: 'afin de  vs  afin que',
        syntax: '+ BV  |  + S + V',
        exampleEn: 'Keep receipts in order to claim / so that you can claim.',
        exampleFr: 'Gardez les reçus afin d’être remboursé.',
      },
      {
        en: 'not only… but also / both… and / neither… nor',
        fr: 'non seulement… mais aussi / à la fois… et / ni… ni',
        syntax: 'Structures corrélatives',
        exampleEn: 'The offer includes both salary and equity.',
        exampleFr: 'L’offre inclut à la fois le salaire et des parts.',
      },
    ],
  },
];

export const CLAUSE_VS_NOUN_MAGIC_TABLE: ClauseVsNounRow[] = [
  {
    meaningFr: 'Concession (bien que / malgré)',
    clauseWord: 'although / even though',
    nounWord: 'despite / in spite of',
    clauseExampleEn: 'Although it rained, we shipped.',
    nounExampleEn: 'Despite the rain, we shipped.',
    exampleFr: 'Bien qu’il ait plu / Malgré la pluie, nous avons expédié.',
  },
  {
    meaningFr: 'Cause (parce que / à cause de)',
    clauseWord: 'because / since / as',
    nounWord: 'due to / because of / owing to',
    clauseExampleEn: 'Because fog blocked the runway…',
    nounExampleEn: 'Due to thick fog…',
    exampleFr: 'Parce que le brouillard bloquait / En raison du brouillard…',
  },
  {
    meaningFr: 'Temps (pendant que / pendant)',
    clauseWord: 'while',
    nounWord: 'during',
    clauseExampleEn: 'While the auditor visited…',
    nounExampleEn: 'During the audit…',
    exampleFr: 'Pendant que l’auditeur visitait / Pendant l’audit…',
  },
  {
    meaningFr: 'Addition (de plus / en plus de)',
    clauseWord: 'in addition, / moreover,',
    nounWord: 'in addition to / besides',
    clauseExampleEn: 'In addition, costs fell.',
    nounExampleEn: 'In addition to lower costs…',
    exampleFr: 'De plus, les coûts ont baissé / En plus des coûts réduits…',
  },
  {
    meaningFr: 'Antériorité (avant que / avant)',
    clauseWord: 'before',
    nounWord: 'prior to',
    clauseExampleEn: 'Before the launch begins…',
    nounExampleEn: 'Prior to the launch…',
    exampleFr: 'Avant que le lancement commence / Avant le lancement…',
  },
  {
    meaningFr: 'Suite (après que / suite à)',
    clauseWord: 'after',
    nounWord: 'following',
    clauseExampleEn: 'After the board agreed…',
    nounExampleEn: 'Following the agreement…',
    exampleFr: 'Après que le conseil eut validé / Suite à l’accord…',
  },
];
