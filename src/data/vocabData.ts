import type { EtsThemeId } from '../types/toeic';

export interface VocabItem {
  id: string;
  theme: EtsThemeId;
  en: string;
  fr: string;
  pos: string;
  exampleEn: string;
  tipFr: string;
}

export const VOCAB_THEMES: Array<{ id: EtsThemeId; labelFr: string; color: string; shadow: string }> = [
  { id: 'offices', labelFr: 'Bureau', color: '#1CB0F6', shadow: '#1899D6' },
  { id: 'personnel', labelFr: 'RH', color: '#FF9600', shadow: '#E07B00' },
  { id: 'travel', labelFr: 'Voyage', color: '#00CD9C', shadow: '#00A881' },
  { id: 'finance-budgeting', labelFr: 'Finance', color: '#58CC02', shadow: '#46A302' },
  { id: 'general-business', labelFr: 'Affaires', color: '#CE82FF', shadow: '#A560E8' },
  { id: 'purchasing', labelFr: 'Achats', color: '#FF4B4B', shadow: '#EA2B2B' },
];

export const VOCAB_BANK: VocabItem[] = [
  // Offices
  { id: 'v-off-1', theme: 'offices', en: 'agenda', fr: 'ordre du jour', pos: 'nom', exampleEn: 'Please review the agenda before the meeting.', tipFr: 'Faux-ami : un agenda personnel se dit « diary » ou « planner ».' },
  { id: 'v-off-2', theme: 'offices', en: 'postpone', fr: 'reporter', pos: 'verbe', exampleEn: 'We had to postpone the launch until Monday.', tipFr: 'Synonyme ETS fréquent : put off, delay, reschedule.' },
  { id: 'v-off-3', theme: 'offices', en: 'minutes', fr: 'compte rendu', pos: 'nom pl.', exampleEn: 'Clara will distribute the meeting minutes.', tipFr: 'Au pluriel en contexte réunion = procès-verbal.' },
  { id: 'v-off-4', theme: 'offices', en: 'maintenance', fr: 'entretien', pos: 'nom', exampleEn: 'The elevator is closed for scheduled maintenance.', tipFr: 'Toujours indénombrable (pas de « s »).' },
  { id: 'v-off-5', theme: 'offices', en: 'deadline', fr: 'date limite', pos: 'nom', exampleEn: 'We must meet the Friday deadline.', tipFr: 'Collocation classique : meet / miss / extend a deadline.' },
  { id: 'v-off-6', theme: 'offices', en: 'extension', fr: 'poste téléphonique', pos: 'nom', exampleEn: 'Please dial extension 402 for IT support.', tipFr: 'Aussi « prolongation » pour un délai.' },
  { id: 'v-off-7', theme: 'offices', en: 'stationery', fr: 'fournitures de bureau', pos: 'nom', exampleEn: 'Order more stationery from the catalog.', tipFr: 'Ne pas confondre avec « stationary » (immobile).' },
  { id: 'v-off-8', theme: 'offices', en: 'relocate', fr: 'déménager', pos: 'verbe', exampleEn: 'The firm will relocate to downtown Lyon.', tipFr: 'Nom associé : relocation.' },

  // Personnel
  { id: 'v-per-1', theme: 'personnel', en: 'applicant', fr: 'candidat', pos: 'nom', exampleEn: 'Each applicant must submit a résumé.', tipFr: 'Verbe : apply for a position.' },
  { id: 'v-per-2', theme: 'personnel', en: 'onboarding', fr: 'intégration', pos: 'nom', exampleEn: 'Onboarding begins next Tuesday at 9 a.m.', tipFr: 'Très courant dans les mémos RH.' },
  { id: 'v-per-3', theme: 'personnel', en: 'payroll', fr: 'masse salariale', pos: 'nom', exampleEn: 'Submit timesheets to payroll by noon.', tipFr: 'Désigne aussi le service paie.' },
  { id: 'v-per-4', theme: 'personnel', en: 'benefits', fr: 'avantages sociaux', pos: 'nom pl.', exampleEn: 'Our package includes full health benefits.', tipFr: 'Ne signifie pas « bénéfices » (= profits).' },
  { id: 'v-per-5', theme: 'personnel', en: 'resign', fr: 'démissionner', pos: 'verbe', exampleEn: 'Mr. Tan decided to resign last month.', tipFr: 'Nom : resignation.' },
  { id: 'v-per-6', theme: 'personnel', en: 'vacant', fr: 'poste libre', pos: 'adj.', exampleEn: 'We need to fill two vacant positions.', tipFr: 'Synonyme Part 7 : open / available position.' },
  { id: 'v-per-7', theme: 'personnel', en: 'supervise', fr: 'encadrer', pos: 'verbe', exampleEn: 'She will supervise ten engineers.', tipFr: 'Personne : supervisor.' },
  { id: 'v-per-8', theme: 'personnel', en: 'performance review', fr: 'bilan annuel', pos: 'nom', exampleEn: 'Annual performance reviews start in May.', tipFr: 'Collocation très fréquente en Part 3 & 7.' },

  // Travel
  { id: 'v-trv-1', theme: 'travel', en: 'itinerary', fr: 'itinéraire', pos: 'nom', exampleEn: 'Your updated itinerary is attached.', tipFr: 'Contient vols, horaires et numéros de réservation.' },
  { id: 'v-trv-2', theme: 'travel', en: 'boarding pass', fr: 'carte d’embarquement', pos: 'nom', exampleEn: 'Have your boarding pass ready at Gate 12.', tipFr: 'Paraphrase fréquente dans les annonces Part 4.' },
  { id: 'v-trv-3', theme: 'travel', en: 'complimentary', fr: 'gratuit', pos: 'adj.', exampleEn: 'Guests receive complimentary breakfast.', tipFr: 'Synonyme garanti dans la Part 7 : free of charge.' },
  { id: 'v-trv-4', theme: 'travel', en: 'layover', fr: 'escale', pos: 'nom', exampleEn: 'There is a two-hour layover in Toronto.', tipFr: 'Synonyme UK : stopover.' },
  { id: 'v-trv-5', theme: 'travel', en: 'reimburse', fr: 'rembourser (frais)', pos: 'verbe', exampleEn: 'Travel expenses will be reimbursed.', tipFr: 'Nom : reimbursement.' },
  { id: 'v-trv-6', theme: 'travel', en: 'shuttle', fr: 'navette', pos: 'nom', exampleEn: 'A free shuttle runs every 20 minutes.', tipFr: 'Très fréquent pour hôtels et aéroports.' },
  { id: 'v-trv-7', theme: 'travel', en: 'delayed', fr: 'retardé', pos: 'adj.', exampleEn: 'Flight 408 is delayed by 45 minutes.', tipFr: 'Contraire : on time / on schedule.' },
  { id: 'v-trv-8', theme: 'travel', en: 'luggage', fr: 'bagages', pos: 'nom', exampleEn: 'Carry-on luggage must fit overhead.', tipFr: 'Indénombrable (pas de « s »).' },

  // Finance
  { id: 'v-fin-1', theme: 'finance-budgeting', en: 'invoice', fr: 'facture', pos: 'nom', exampleEn: 'Please settle the invoice within 30 days.', tipFr: 'Synonyme : bill ; verbe associé : issue an invoice.' },
  { id: 'v-fin-2', theme: 'finance-budgeting', en: 'revenue', fr: 'chiffre d’affaires', pos: 'nom', exampleEn: 'Quarterly revenue rose by 12 percent.', tipFr: 'Ne pas confondre avec « profit » (bénéfice net).' },
  { id: 'v-fin-3', theme: 'finance-budgeting', en: 'budget cut', fr: 'coupe budgétaire', pos: 'nom', exampleEn: 'The department faces a minor budget cut.', tipFr: 'Expression clé des mémos financiers.' },
  { id: 'v-fin-4', theme: 'finance-budgeting', en: 'audit', fr: 'contrôle financier', pos: 'nom', exampleEn: 'External auditors arrive on Wednesday.', tipFr: 'Souvent combiné avec « conduct an audit ».' },
  { id: 'v-fin-5', theme: 'finance-budgeting', en: 'forecast', fr: 'prévision', pos: 'nom', exampleEn: 'Sales forecasts remain optimistic.', tipFr: 'Verbe irrégulier : forecast / forecast.' },
  { id: 'v-fin-6', theme: 'finance-budgeting', en: 'overdue', fr: 'en retard (paiement)', pos: 'adj.', exampleEn: 'Two payments are currently overdue.', tipFr: 'Synonyme : past due.' },
  { id: 'v-fin-7', theme: 'finance-budgeting', en: 'quarterly', fr: 'trimestriel', pos: 'adj./adv.', exampleEn: 'We publish quarterly financial results.', tipFr: 'Q1–Q4 revient partout au TOEIC.' },
  { id: 'v-fin-8', theme: 'finance-budgeting', en: 'allocate', fr: 'allouer', pos: 'verbe', exampleEn: 'More funds were allocated to R&D.', tipFr: 'Suivi de la préposition « to ».' },

  // General Business
  { id: 'v-biz-1', theme: 'general-business', en: 'comply with', fr: 'respecter (règle)', pos: 'verbe', exampleEn: 'All suppliers must comply with safety rules.', tipFr: 'Toujours suivi de WITH.' },
  { id: 'v-biz-2', theme: 'general-business', en: 'merger', fr: 'fusion', pos: 'nom', exampleEn: 'The merger created a market leader.', tipFr: 'Verbe : merge with.' },
  { id: 'v-biz-3', theme: 'general-business', en: 'negotiate', fr: 'négocier', pos: 'verbe', exampleEn: 'They will negotiate the lease terms.', tipFr: 'Collocation : negotiate a contract / deal.' },
  { id: 'v-biz-4', theme: 'general-business', en: 'tentative', fr: 'provisoire', pos: 'adj.', exampleEn: 'Here is a tentative project timeline.', tipFr: 'Faux-ami : ne veut pas dire « tentative » (= attempt).' },
  { id: 'v-biz-5', theme: 'general-business', en: 'feasible', fr: 'réalisable', pos: 'adj.', exampleEn: 'Is the new launch date feasible?', tipFr: 'Synonyme : realistic / practical.' },
  { id: 'v-biz-6', theme: 'general-business', en: 'implement', fr: 'mettre en œuvre', pos: 'verbe', exampleEn: 'We will implement the policy next month.', tipFr: 'Nom : implementation.' },
  { id: 'v-biz-7', theme: 'general-business', en: 'authorize', fr: 'autoriser', pos: 'verbe', exampleEn: 'Only directors can authorize expenses.', tipFr: 'Synonyme : approve.' },
  { id: 'v-biz-8', theme: 'general-business', en: 'subsidiary', fr: 'filiale', pos: 'nom', exampleEn: 'Our Tokyo subsidiary employs 80 staff.', tipFr: 'Classique des articles économiques Part 7.' },

  // Purchasing
  { id: 'v-pur-1', theme: 'purchasing', en: 'quote', fr: 'devis', pos: 'nom', exampleEn: 'We requested a price quote from three vendors.', tipFr: 'Synonyme : estimate / quotation.' },
  { id: 'v-pur-2', theme: 'purchasing', en: 'shipment', fr: 'expédition', pos: 'nom', exampleEn: 'The shipment departed at 6 a.m.', tipFr: 'Verbe : ship ; synonyme : delivery.' },
  { id: 'v-pur-3', theme: 'purchasing', en: 'warranty', fr: 'garantie', pos: 'nom', exampleEn: 'The laptop comes with a two-year warranty.', tipFr: 'Collocation : under warranty.' },
  { id: 'v-pur-4', theme: 'purchasing', en: 'supplier', fr: 'fournisseur', pos: 'nom', exampleEn: 'We switched to a more reliable supplier.', tipFr: 'Synonyme : vendor.' },
  { id: 'v-pur-5', theme: 'purchasing', en: 'bulk', fr: 'en gros', pos: 'nom', exampleEn: 'Buying in bulk lowers unit costs.', tipFr: 'Toujours dans « in bulk » ou « bulk order ».' },
  { id: 'v-pur-6', theme: 'purchasing', en: 'refund', fr: 'remboursement', pos: 'nom', exampleEn: 'Defective items qualify for a full refund.', tipFr: 'Collocation : issue / request a refund.' },
  { id: 'v-pur-7', theme: 'purchasing', en: 'backorder', fr: 'rupture de stock', pos: 'nom', exampleEn: 'Item #24 is currently on backorder.', tipFr: 'Expression fixe : on backorder.' },
  { id: 'v-pur-8', theme: 'purchasing', en: 'defective', fr: 'défectueux', pos: 'adj.', exampleEn: 'Please return any defective printer parts.', tipFr: 'Paraphrase : damaged / faulty.' },
];
