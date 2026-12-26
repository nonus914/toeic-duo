import React from 'react';
import { Paperclip } from 'lucide-react';
import type { ToeicDocument } from '../../../types/toeic';

export interface DocProps {
  doc: ToeicDocument;
  renderText?: (text: string) => React.ReactNode;
}

export const EmailDoc: React.FC<DocProps> = ({ doc, renderText = (t) => t }) => {
  const lines = doc.content.split('\n');
  const headers: Array<{ label: string; value: string }> = [];
  const bodyLines: string[] = [];
  let inHeaders = true;

  for (const line of lines) {
    const trimmed = line.trim();
    if (inHeaders && /^(from|to|subject|date|de|à|objet):/i.test(trimmed)) {
      const idx = trimmed.indexOf(':');
      headers.push({ label: trimmed.slice(0, idx), value: trimmed.slice(idx + 1).trim() });
    } else {
      if (trimmed.length > 0) inHeaders = false;
      bodyLines.push(line);
    }
  }

  const hasAttachment = /attach|enclosed|pièce jointe|invoice|brochure|pdf/i.test(doc.content);

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-2 border-[#E5E5E5] bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="space-y-1 border-b-2 border-[#E5E5E5] bg-[#F4F9FD] px-3 py-2.5 text-[11px] dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-black text-[#1899D6] uppercase tracking-wider text-[10px]">
            E-mail
          </span>
          {hasAttachment && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[9px] font-black text-[#555555] border border-[#E5E5E5]">
              <Paperclip className="h-2.5 w-2.5" />
              Pièce jointe
            </span>
          )}
        </div>
        <div className="break-words text-xs font-black text-[#3C3C3C] dark:text-white">
          {doc.title}
        </div>
        {headers.map((h) => (
          <div key={h.label} className="flex gap-1.5 min-w-0">
            <span className="shrink-0 font-black text-[#777777]">{h.label}:</span>
            <span className="break-words font-bold text-[#3C3C3C] dark:text-slate-200 min-w-0">
              {h.value}
            </span>
          </div>
        ))}
      </div>
      <div className="break-words p-3 text-xs sm:text-sm font-semibold leading-relaxed text-[#3C3C3C] dark:text-slate-100 whitespace-pre-line">
        {renderText(bodyLines.join('\n').trim() || doc.content)}
      </div>
    </div>
  );
};
