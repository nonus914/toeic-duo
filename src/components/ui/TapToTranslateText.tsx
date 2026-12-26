import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const DEFAULT_TOEIC_GLOSSARY: Record<string, string> = {
  deadline: 'échéance / date limite',
  invoice: 'facture',
  invoices: 'factures',
  meeting: 'réunion',
  schedule: 'planning / horaire',
  reschedule: 'reprogrammer',
  postpone: 'reporter',
  quarterly: 'trimestriel',
  revenue: 'chiffre d’affaires',
  budget: 'budget',
  shipment: 'livraison / expédition',
  refund: 'remboursement',
  warehouse: 'entrepôt',
  applicant: 'candidat',
  applicants: 'candidats',
  resume: 'CV',
  résumé: 'CV',
  colleague: 'collègue',
  supervisor: 'superviseur',
  manager: 'responsable',
  approve: 'approuver',
  approved: 'approuvé',
  approval: 'approbation',
  submit: 'soumettre / envoyer',
  submitted: 'soumis / envoyé',
  enclose: 'joindre',
  enclosed: 'joint',
  attached: 'en pièce jointe',
  confirm: 'confirmer',
  confirmed: 'confirmé',
  flight: 'vol',
  departure: 'départ',
  boarding: 'embarquement',
  luggage: 'bagages',
  hotel: 'hôtel',
  reservation: 'réservation',
  available: 'disponible',
  availability: 'disponibilité',
  conference: 'conférence',
  workshop: 'atelier',
  presentation: 'présentation',
  contract: 'contrat',
  agreement: 'accord',
  renew: 'renouveler',
  renewal: 'renouvellement',
  expire: 'expirer',
  expires: 'expire',
  client: 'client',
  clients: 'clients',
  customer: 'client',
  customers: 'clients',
  discount: 'remise',
  complimentary: 'offert / gratuit',
  receipt: 'reçu',
  reimburse: 'rembourser',
  urgent: 'urgent',
  confidential: 'confidentiel',
  maintenance: 'maintenance',
  printer: 'imprimante',
  laptop: 'ordinateur portable',
  software: 'logiciel',
  password: 'mot de passe',
  update: 'mise à jour',
  updated: 'mis à jour',
  feedback: 'retour / avis',
  survey: 'enquête',
  report: 'rapport',
  memo: 'note interne',
  policy: 'politique interne',
  benefits: 'avantages sociaux',
  promotion: 'promotion',
  training: 'formation',
  overtime: 'heures supplémentaires',
  salary: 'salaire',
  department: 'service / département',
  downtown: 'centre-ville',
  delayed: 'retardé',
  delay: 'retard',
  cancelled: 'annulé',
  canceled: 'annulé',
  morning: 'matin',
  afternoon: 'après-midi',
  tomorrow: 'demain',
  friday: 'vendredi',
  monday: 'lundi',
  tuesday: 'mardi',
  wednesday: 'mercredi',
  thursday: 'jeudi',
  efficiently: 'efficacement',
  expansion: 'expansion / croissance',
  boosted: 'a dopé / stimulé',
  sales: 'ventes',
  please: 's’il vous plaît / veuillez',
  handle: 'traiter / gérer',
  before: 'avant',
  after: 'après',
  review: 'examiner / revoir',
  reviewed: 'examiné',
  deliver: 'livrer',
  delivered: 'livré',
  order: 'commande',
  orders: 'commandes',
  staff: 'personnel',
  team: 'équipe',
  employees: 'employés',
  employee: 'employé',
  branch: 'filiale / agence',
  headquarters: 'siège social',
};

function cleanWord(token: string): string {
  return token.toLowerCase().replace(/^[^a-zà-ÿ0-9'-]+|[^a-zà-ÿ0-9'-]+$/gi, '');
}

export interface TapToTranslateTextProps {
  text: string;
  glossary?: Record<string, string>;
  className?: string;
}

export const TapToTranslateText: React.FC<TapToTranslateTextProps> = ({
  text,
  glossary,
  className = '',
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const rootRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (activeIdx === null) return;
    const onOutside = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setActiveIdx(null);
      }
    };
    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, [activeIdx]);

  const mergedGlossary: Record<string, string> = {};
  for (const [k, v] of Object.entries(DEFAULT_TOEIC_GLOSSARY)) {
    mergedGlossary[k.toLowerCase()] = v;
  }
  if (glossary) {
    for (const [k, v] of Object.entries(glossary)) {
      mergedGlossary[k.toLowerCase()] = v;
    }
  }

  const tokens = text.split(/(\s+)/);

  return (
    <span ref={rootRef} className={`inline leading-relaxed ${className}`}>
      {tokens.map((tok, idx) => {
        if (/^\s+$/.test(tok)) return <React.Fragment key={idx}>{tok}</React.Fragment>;
        const key = cleanWord(tok);
        const translation = key ? mergedGlossary[key] : undefined;
        if (!translation) return <React.Fragment key={idx}>{tok}</React.Fragment>;

        const isOpen = activeIdx === idx;
        return (
          <span key={idx} className="relative inline-block">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx((prev) => (prev === idx ? null : idx));
              }}
              className={`inline border-b-2 border-dotted transition-colors focus:outline-none ${
                isOpen
                  ? 'border-[#1CB0F6] bg-[#DDF4FF] rounded px-0.5 text-[#1899D6]'
                  : 'border-[#84D8FF] hover:bg-[#EAF7FF] rounded px-0.5'
              }`}
              aria-label={`Traduire ${key}`}
            >
              {tok}
            </button>
            <AnimatePresence>
              {isOpen && (
                <motion.span
                  role="tooltip"
                  initial={{ opacity: 0, y: 6, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.94 }}
                  transition={{ duration: 0.14 }}
                  className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-max max-w-[180px] -translate-x-1/2 whitespace-normal text-center leading-tight rounded-xl border-2 border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-black text-[#3C3C3C] shadow-[0_4px_0_#E5E5E5]"
                >
                  {translation}
                  <span
                    className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#E5E5E5] bg-white"
                    aria-hidden="true"
                  />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
};
