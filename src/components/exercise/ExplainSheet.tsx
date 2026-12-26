import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloudOff, Database, Sparkles, X } from 'lucide-react';
import { explainService } from '../../services/explainService';
import type { ExplainResponse, ToeicDocument, ToeicQuestion } from '../../types/toeic';
import { ChunkyButton } from '../ui/ChunkyButton';
import { MiloMascot } from '../ui/MiloMascot';

export interface ExplainSheetProps {
  open: boolean;
  question: ToeicQuestion | null;
  selectedIndex: number;
  documents?: ToeicDocument[];
  onClose: () => void;
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-extrabold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SimpleMarkdown({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
      {blocks.map((block, i) => {
        const lines = block.split('\n').filter((l) => l.trim().length > 0);
        if (lines.every((l) => l.trim().startsWith('- ') || l.trim().startsWith('* '))) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {lines.map((line, j) => (
                <li key={j}>{renderInlineBold(line.trim().slice(2))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i}>
            {lines.map((line, j) => (
              <React.Fragment key={j}>
                {j > 0 && <br />}
                {renderInlineBold(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export const ExplainSheet: React.FC<ExplainSheetProps> = ({
  open,
  question,
  selectedIndex,
  documents,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExplainResponse | null>(null);

  useEffect(() => {
    if (!open || !question) return;
    let active = true;
    setLoading(true);
    setResult(null);

    explainService
      .explainAnswer(question, selectedIndex, { documents })
      .then((res) => {
        if (!active) return;
        setResult(res);
      })
      .catch(() => {
        if (!active) return;
        setResult({
          explanationMd: question.explanationFr,
          model: 'offline-local',
          source: 'offline',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, question, selectedIndex, documents]);

  const badge = (() => {
    if (!result) return null;
    if (result.source === 'cache') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#1CB0F6]/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1899D6] dark:text-[#5DCBFF]">
          <Database className="h-3 w-3" />
          Cache · {result.model}
        </span>
      );
    }
    if (result.source === 'offline') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9600]/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[#C76C00] dark:text-[#FFB340]">
          <CloudOff className="h-3 w-3" />
          Mode hors-ligne
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#58CC02]/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[#3B8900] dark:text-[#7DE42B]">
        <Sparkles className="h-3 w-3" />
        IA · {result.model}
      </span>
    );
  })();

  return (
    <AnimatePresence>
      {open && question && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.button
            type="button"
            aria-label="Fermer l'explication"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label="Explication détaillée"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 flex max-h-[82dvh] w-full max-w-md flex-col rounded-t-3xl border-t-2 border-slate-200 bg-white pb-safe shadow-2xl dark:border-surface-dark-border dark:bg-surface-dark-card"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600" />

            <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-surface-dark-border">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#1CB0F6]" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Explain My Answer
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                  <MiloMascot mood="thinking" size={76} />
                  <p className="text-sm font-extrabold text-slate-600 dark:text-slate-300">
                    Milo analyse ta réponse…
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Part {question.part}
                      {question.grammarTag ? ` · ${question.grammarTag}` : ''}
                    </span>
                    {badge}
                  </div>

                  {result?.source === 'offline' && (
                    <div className="rounded-2xl border-2 border-[#FF9600]/30 bg-[#FF9600]/10 px-3 py-2 text-xs font-bold text-[#B36000] dark:text-[#FFBF66]">
                      Explication locale affichée (hors-ligne ou API IA non configurée).
                    </div>
                  )}

                  <SimpleMarkdown content={result?.explanationMd ?? question.explanationFr} />
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 px-4 py-3 dark:border-surface-dark-border">
              <ChunkyButton variant="blue" fullWidth onClick={onClose}>
                Compris !
              </ChunkyButton>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
};
