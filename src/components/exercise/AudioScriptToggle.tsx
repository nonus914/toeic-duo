import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { TapToTranslateText } from '../ui/TapToTranslateText';

export interface AudioScriptToggleProps {
  transcript?: string;
  translationFr?: string;
  visible: boolean;
  glossary?: Record<string, string>;
}

/**
 * Collapsible "Script audio + Traduction FR" drawer shown strictly after answer
 * validation in non-exam Listening questions.
 */
export const AudioScriptToggle: React.FC<AudioScriptToggleProps> = ({
  transcript,
  translationFr,
  visible,
  glossary,
}) => {
  const [open, setOpen] = useState(false);

  if (!visible || !transcript) return null;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#84D8FF] bg-[#EAF7FF] px-3 py-1.5 text-xs font-black text-[#1899D6] transition-transform active:scale-95"
      >
        <FileText className="h-3.5 w-3.5" />
        <span>Script audio + Traduction FR</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="duo-card space-y-2 p-3 bg-white dark:bg-slate-900 border-[#84D8FF]">
          <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
            Script EN (touche un mot souligné pour traduire)
          </div>
          <p className="text-xs font-bold leading-relaxed text-[#3C3C3C] dark:text-slate-100 whitespace-pre-line">
            <TapToTranslateText text={transcript} glossary={glossary} />
          </p>
          {translationFr && (
            <div className="border-t border-[#E5E5E5] pt-2 text-xs font-bold text-[#555555] dark:border-slate-700 dark:text-slate-300">
              <span className="font-black text-[#2D6803]">FR : </span>
              {translationFr}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
