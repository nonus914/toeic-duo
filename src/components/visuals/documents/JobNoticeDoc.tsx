import React from 'react';
import { Building2 } from 'lucide-react';
import type { DocProps } from './EmailDoc';

export const JobNoticeDoc: React.FC<DocProps> = ({ doc, renderText = (t) => t }) => (
  <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-2 border-[#E5E5E5] bg-white dark:border-slate-700 dark:bg-slate-900">
    <div className="flex items-center gap-2 border-b-2 border-[#E5E5E5] bg-[#1E293B] px-3 py-2.5 text-white">
      <Building2 className="h-4 w-4 shrink-0 text-[#FFC800]" />
      <div className="min-w-0">
        <div className="truncate text-xs font-black">{doc.title}</div>
        <div className="text-[9px] font-bold uppercase tracking-wider text-slate-300">
          {doc.type === 'memo' ? 'Mémo interne' : 'Annonce officielle'}
        </div>
      </div>
    </div>
    <div className="break-words p-3 text-xs sm:text-sm font-semibold leading-relaxed text-[#3C3C3C] dark:text-slate-100 whitespace-pre-line">
      {renderText(doc.content)}
    </div>
  </div>
);
