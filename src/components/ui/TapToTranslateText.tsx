import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

const DEFAULT_TOEIC_GLOSSARY: Record<string, string> = {
  deadline: 'échéance / date limite',
  invoice: 'facture',
  invoices: 'factures',
  meeting: 'réunion',
  schedule: 'planning / horaire',
  reschedule: 'reprogrammer',
  postpone: 'reporter',
  postponed: 'reporté',
  mandatory: 'obligatoire',
  optional: 'facultatif',
  inquire: 'se renseigner',
  inquiry: 'demande de renseignements',
  venue: 'lieu / salle',
  agenda: 'ordre du jour',
  itinerary: 'itinéraire',
  reimbursement: 'remboursement',
  quarterly: 'trimestriel',
  annually: 'annuellement',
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
  supplier: 'fournisseur',
  suppliers: 'fournisseurs',
  warranty: 'garantie',
  inventory: 'stock / inventaire',
  compliant: 'conforme',
  compliance: 'conformité',
  signature: 'signature',
  authorize: 'autoriser',
  authorized: 'autorisé',
  notify: 'notifier / informer',
  immediately: 'immédiatement',
  temporary: 'temporaire',
  permanent: 'permanent',
  estimate: 'devis / estimation',
  eligible: 'éligible',
  expense: 'dépense / frais',
  expenses: 'dépenses / frais',
  briefing: 'briefing / point rapide',
  launch: 'lancement / lancer',
  proposal: 'proposition',
  negotiate: 'négocier',
  equipment: 'équipement',
  facility: 'installation / site',
  inspection: 'inspection',
  refunds: 'remboursements',
  transfer: 'transfert / transférer',
  relocate: 'déménager',
  voucher: 'bon d’achat',
  attendees: 'participants',
  attendee: 'participant',
  register: 's’inscrire',
  registration: 'inscription',
  shortage: 'pénurie',
  surplus: 'excédent',
  defective: 'défectueux',
  replacement: 'remplacement',
  scheduled: 'prévu / planifié',
  currently: 'actuellement',
  prior: 'avant / préalable',
  regarding: 'concernant',
};

function cleanWord(token: string): string {
  return token.toLowerCase().replace(/^[^a-zà-ÿ0-9'-]+|[^a-zà-ÿ0-9'-]+$/gi, '');
}

interface ActivePopoverState {
  idx: number;
  word: string;
  translation: string;
  top: number;
  bottom: number;
  centerX: number;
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
  const [active, setActive] = useState<ActivePopoverState | null>(null);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!active) return undefined;
    const onOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setActive(null);
    };
    const onScroll = () => setActive(null);
    document.addEventListener('pointerdown', onOutside);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('scroll', onScroll);
    };
  }, [active]);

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

  const renderPopover = () => {
    if (typeof document === 'undefined' || !active) return null;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
    const maxWidth = Math.min(220, vw - 24);
    const half = maxWidth / 2;
    const rawLeft = active.centerX - half;
    const left = Math.max(12, Math.min(vw - maxWidth - 12, rawLeft));
    const arrowLeft = Math.max(16, Math.min(maxWidth - 16, active.centerX - left));
    const showBelow = active.bottom + 68 < vh - 24;
    const top = showBelow ? active.bottom + 8 : Math.max(12, active.top - 52);

    return createPortal(
      <AnimatePresence>
        <motion.div
          ref={popoverRef}
          role="tooltip"
          data-testid="translate-popover"
          initial={{ opacity: 0, y: showBelow ? -4 : 4, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.14 }}
          style={{
            position: 'fixed',
            top,
            left,
            width: maxWidth,
            zIndex: 80,
          }}
          className="rounded-xl border-2 border-[#E5E5E5] bg-white px-3 py-2 text-center shadow-[0_4px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:shadow-[0_4px_0_#0D161A]"
        >
          <div className="text-[10px] font-black uppercase tracking-wide text-[#1899D6] dark:text-[#7DD3FC]">
            {active.word}
          </div>
          <div className="text-xs font-extrabold leading-tight text-[#3C3C3C] dark:text-[#F1F5F9]">
            {active.translation}
          </div>
          <span
            aria-hidden="true"
            style={{ left: arrowLeft }}
            className={`absolute h-3 w-3 -translate-x-1/2 rotate-45 bg-white dark:bg-[#1B2B32] ${
              showBelow
                ? '-top-[7px] border-l-2 border-t-2 border-[#E5E5E5] dark:border-[#2B3E47]'
                : '-bottom-[7px] border-b-2 border-r-2 border-[#E5E5E5] dark:border-[#2B3E47]'
            }`}
          />
        </motion.div>
      </AnimatePresence>,
      document.body,
    );
  };

  return (
    <span ref={rootRef} className={`inline leading-relaxed ${className}`}>
      {tokens.map((tok, idx) => {
        if (/^\s+$/.test(tok)) return <React.Fragment key={idx}>{tok}</React.Fragment>;
        const key = cleanWord(tok);
        const translation = key ? mergedGlossary[key] : undefined;
        if (!translation) return <React.Fragment key={idx}>{tok}</React.Fragment>;

        const isOpen = active?.idx === idx;
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isOpen) {
                setActive(null);
                return;
              }
              const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
              setActive({
                idx,
                word: key,
                translation,
                top: rect.top,
                bottom: rect.bottom,
                centerX: rect.left + rect.width / 2,
              });
            }}
            className={`inline border-b-2 border-dotted transition-colors focus:outline-none ${
              isOpen
                ? 'rounded bg-[#DDF4FF] px-0.5 text-[#1899D6] border-[#1CB0F6]'
                : 'rounded px-0.5 border-[#84D8FF] hover:bg-[#EAF7FF]'
            }`}
            aria-label={`Traduire ${key}`}
          >
            {tok}
          </button>
        );
      })}
      {renderPopover()}
    </span>
  );
};
