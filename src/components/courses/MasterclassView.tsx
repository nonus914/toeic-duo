import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Play,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  CLAUSE_VS_NOUN_MAGIC_TABLE,
  CONNECTORS_MASTERCLASS_META,
  CONNECTOR_FAMILIES,
  DEADLY_TENSE_TRAPS,
  TENSES_MASTERCLASS_META,
  TEN_KEY_TENSES,
  THREE_SECOND_METHOD,
} from '../../data/masterclassesData';
import type { GrammarBlitzBankId, UserStatsRecord } from '../../types/toeic';
import { sfx } from '../../engine/sfx';
import { TopAppBar } from '../ui/TopAppBar';
import { AppIcon } from '../ui/AppIcon';

export interface MasterclassViewProps {
  bank: GrammarBlitzBankId;
  userStats: UserStatsRecord | null;
  onBack: () => void;
  onStartBlitz: (bank: GrammarBlitzBankId, timed: boolean) => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

interface AccordionSectionProps {
  title: string;
  subtitle?: string;
  badge?: string;
  accentColor: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const AccordionSection: React.FC<AccordionSectionProps> = ({
  title,
  subtitle,
  badge,
  accentColor,
  defaultOpen = false,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-white dark:border-white/[0.08] dark:border-b-[#0A1116] dark:bg-[#16232B]">
      <button
        type="button"
        onClick={() => {
          sfx.playTileTap();
          setOpen((v) => !v);
        }}
        className="flex min-h-[54px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
              {title}
            </h2>
            {badge && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                style={{ backgroundColor: accentColor }}
              >
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
              {subtitle}
            </p>
          )}
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-slate-400 transition-transform dark:text-[#64748B] ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && (
        <div className="space-y-2.5 border-t border-slate-200 px-3.5 py-3 dark:border-white/[0.08]">
          {children}
        </div>
      )}
    </section>
  );
};

export const MasterclassView: React.FC<MasterclassViewProps> = ({
  bank,
  userStats,
  onBack,
  onStartBlitz,
  onOpenStats,
  onOpenSettings,
}) => {
  const [timed, setTimed] = useState(true);
  const meta = bank === 'tenses' ? TENSES_MASTERCLASS_META : CONNECTORS_MASTERCLASS_META;

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col overflow-x-hidden bg-[#F7F9FB] pb-28 dark:bg-[#0E171D]">
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="min-w-0 space-y-3.5 px-4 pt-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-white px-3 text-xs font-black text-slate-600 active:translate-y-[2px] active:border-b dark:border-white/[0.08] dark:border-b-[#0A1116] dark:bg-[#16232B] dark:text-[#F4F8FB]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux cours
        </button>

        {/* Hero banner */}
        <div
          className="rounded-2xl border-b-[5px] p-4 text-white space-y-1.5"
          style={{ backgroundColor: meta.color, borderBottomColor: meta.shadow }}
        >
          <span className="inline-block rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
            {meta.badgeFr}
          </span>
          <h1 className="text-xl font-black leading-tight">{meta.titleFr}</h1>
          <p className="text-xs font-bold text-white/95">{meta.subtitleFr}</p>
        </div>

        {bank === 'tenses' ? (
          <>
            {/* 1. Tableau récapitulatif des 10 temps */}
            <AccordionSection
              title="10 temps clés du TOEIC"
              subtitle="Formation, usage pro, mots-déclencheurs ETS et exemples"
              badge="Antisèche"
              accentColor="#1CB0F6"
              defaultOpen
            >
              <div className="space-y-2.5">
                {TEN_KEY_TENSES.map((row) => (
                  <div
                    key={row.name}
                    className="rounded-xl border-2 border-[#E5E5E5] bg-[#F8FAFC] p-3 space-y-1.5 dark:border-[#2B3E47] dark:bg-[#131F24]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-black text-[#1899D6] dark:text-[#7DD3FC]">
                        {row.name}
                      </span>
                      <code className="rounded bg-[#DDF4FF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#146C94] dark:bg-[#133245] dark:text-[#BAE6FD]">
                        {row.formation}
                      </code>
                    </div>
                    <p className="text-[11px] font-bold text-[#4B4B4B] dark:text-slate-300">
                      {row.usageFr}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {row.triggers.map((t) => (
                        <span
                          key={t}
                          className="rounded-md border border-[#84D8FF] bg-white px-1.5 py-0.5 text-[10px] font-black text-[#1899D6] dark:border-[#1CB0F6]/40 dark:bg-[#1B2B32] dark:text-[#7DD3FC]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="pt-0.5 text-[11px] font-extrabold text-[#3C3C3C] dark:text-[#F1F5F9]">
                      « {row.exampleEn} »
                    </div>
                    <div className="text-[11px] font-semibold text-[#777777] dark:text-slate-400">
                      {row.exampleFr}
                    </div>
                  </div>
                ))}
              </div>
            </AccordionSection>

            {/* 2. Les 5 pièges mortels ETS */}
            <AccordionSection
              title="Les 5 pièges mortels ETS"
              subtitle="Faux vs Juste — à repérer en un clin d’œil"
              badge="5 pièges"
              accentColor="#FF4B4B"
              defaultOpen
            >
              <div className="space-y-2.5">
                {DEADLY_TENSE_TRAPS.map((trap) => (
                  <div
                    key={trap.title}
                    className="rounded-xl border-2 border-[#E5E5E5] bg-white p-3 space-y-1.5 dark:border-[#2B3E47] dark:bg-[#131F24]"
                  >
                    <div className="text-xs font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
                      {trap.title}
                    </div>
                    <p className="text-[11px] font-bold text-[#666666] dark:text-slate-300">
                      {trap.ruleFr}
                    </p>
                    <div className="flex items-start gap-1.5 rounded-lg bg-emerald-50 px-2 py-1.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#58CC02]" />
                      <span>{trap.correctEn}</span>
                    </div>
                    <div className="flex items-start gap-1.5 rounded-lg bg-rose-50 px-2 py-1.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF4B4B]" />
                      <span className="line-through">{trap.trapEn}</span>
                    </div>
                  </div>
                ))}
              </div>
            </AccordionSection>

            {/* 3. Méthode en 3 secondes */}
            <AccordionSection
              title="Méthode en 3 secondes"
              subtitle="Le réflexe Part 5 : Marqueur → Actif/Passif → Accord"
              badge="Express"
              accentColor="#58CC02"
              defaultOpen
            >
              <div className="space-y-2">
                {THREE_SECOND_METHOD.map((item) => (
                  <div
                    key={item.step}
                    className="flex items-start gap-2.5 rounded-xl border-2 border-[#E5E5E5] bg-[#F8FAFC] p-2.5 dark:border-[#2B3E47] dark:bg-[#131F24]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#58CC02] font-mono text-xs font-black text-white">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
                        {item.title}
                      </div>
                      <p className="text-[11px] font-bold text-[#666666] dark:text-slate-300">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </AccordionSection>
          </>
        ) : (
          <>
            {/* Magic Table FIRST highlighted for Connectors */}
            <AccordionSection
              title="Tableau Magique : + S+V vs + Nom"
              subtitle="Le piège n°1 absolu du TOEIC Part 5 & 6"
              badge="Essentiel"
              accentColor="#FF4B4B"
              defaultOpen
            >
              <div className="space-y-2">
                {CLAUSE_VS_NOUN_MAGIC_TABLE.map((row) => (
                  <div
                    key={row.meaningFr}
                    className="rounded-xl border-2 border-[#E5E5E5] bg-[#F8FAFC] p-2.5 space-y-1.5 dark:border-[#2B3E47] dark:bg-[#131F24]"
                  >
                    <div className="text-[11px] font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
                      {row.meaningFr}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="rounded-lg border border-[#84D8FF] bg-[#EAF7FF] px-2 py-1.5 dark:border-[#1CB0F6]/40 dark:bg-[#133245]">
                        <div className="text-[9px] font-black uppercase text-[#1899D6] dark:text-[#7DD3FC]">
                          + Phrase (S+V)
                        </div>
                        <div className="text-[11px] font-black text-[#3C3C3C] dark:text-white break-words">
                          {row.clauseWord}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#FFC800] bg-[#FFF8DC] px-2 py-1.5 dark:border-[#E07B00]/50 dark:bg-[#332710]">
                        <div className="text-[9px] font-black uppercase text-[#C76C00] dark:text-[#FCD34D]">
                          + Nom / V-ing
                        </div>
                        <div className="text-[11px] font-black text-[#3C3C3C] dark:text-white break-words">
                          {row.nounWord}
                        </div>
                      </div>
                    </div>
                    <div className="text-[10px] font-bold text-[#666666] dark:text-slate-300">
                      {row.exampleFr}
                    </div>
                  </div>
                ))}
              </div>
            </AccordionSection>

            {/* 6 Families */}
            {CONNECTOR_FAMILIES.map((fam, idx) => (
              <AccordionSection
                key={fam.id}
                title={fam.titleFr}
                subtitle={fam.subtitleFr}
                badge={`${fam.items.length} règles`}
                accentColor={fam.color}
                defaultOpen={idx === 0}
              >
                <div className="space-y-2">
                  {fam.items.map((item) => (
                    <div
                      key={item.en}
                      className="rounded-xl border-2 border-[#E5E5E5] bg-[#F8FAFC] p-2.5 space-y-1 dark:border-[#2B3E47] dark:bg-[#131F24]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span
                          className="text-xs font-black"
                          style={{ color: fam.color }}
                        >
                          {item.en}
                        </span>
                        <span className="rounded bg-[#E5E5E5] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#3C3C3C] dark:bg-[#2B3E47] dark:text-slate-100">
                          {item.syntax}
                        </span>
                      </div>
                      <div className="text-[11px] font-extrabold text-[#3C3C3C] dark:text-[#F1F5F9]">
                        FR : {item.fr}
                      </div>
                      <div className="text-[11px] font-bold text-[#555555] dark:text-slate-300">
                        « {item.exampleEn} »
                      </div>
                      <div className="text-[10px] font-semibold text-[#777777] dark:text-slate-400">
                        {item.exampleFr}
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionSection>
            ))}
          </>
        )}

        {/* Sticky-like launch card */}
        <section className="rounded-2xl border-2 border-[#58CC02] bg-[#F2FDE7] p-3.5 space-y-3 dark:border-[#46A302] dark:bg-[#182B16]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#2D6803] dark:text-[#8BEA3E]">
              <Zap className="h-4 w-4" />
              Prêt à tester en conditions ETS ?
            </div>
            <AppIcon name="target" size={18} />
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.08] dark:bg-[#0E171D]">
            <button
              type="button"
              onClick={() => setTimed(true)}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg text-[11px] font-black transition-colors ${
                timed
                  ? 'border border-amber-400/50 bg-amber-50 text-amber-700 dark:bg-amber-950/45 dark:text-amber-300'
                  : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Chrono (20 s/Q)
            </button>
            <button
              type="button"
              onClick={() => setTimed(false)}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg text-[11px] font-black transition-colors ${
                !timed
                  ? 'border border-sky-400/50 bg-sky-50 text-sky-700 dark:bg-sky-950/45 dark:text-sky-300'
                  : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
              }`}
            >
              Sans chrono
            </button>
          </div>

          <button
            type="button"
            data-testid={`masterclass-launch-${bank}`}
            onClick={() => onStartBlitz(bank, timed)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-xs font-black uppercase tracking-wide text-white transition-transform active:translate-y-[2px] active:border-b-2"
          >
            <Play className="h-4 w-4 shrink-0 fill-white" />
            <span className="leading-tight">{meta.ctaLabel}</span>
          </button>
        </section>
      </main>
    </div>
  );
};
