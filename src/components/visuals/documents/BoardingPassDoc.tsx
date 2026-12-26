import React from 'react';
import { Calendar, Clock, Plane } from 'lucide-react';
import type { DocProps } from './EmailDoc';

export const BoardingPassDoc: React.FC<DocProps> = ({ doc, renderText = (t) => t }) => {
  const lines = doc.content.split('\n').map((l) => l.trim()).filter(Boolean);
  const isFlight = /flight|outbound|passenger/i.test(doc.content);

  if (isFlight) {
    return (
      <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-2 border-[#84D8FF] bg-white dark:bg-slate-900">
        <div className="flex items-center justify-between bg-[#1CB0F6] px-3 py-2 text-white">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider">
            <Plane className="h-3.5 w-3.5" />
            Billet / Itinéraire
          </span>
          <span className="font-mono text-[10px] font-black opacity-90">BOARDING</span>
        </div>
        <div className="space-y-2 p-3 text-xs">
          {lines.map((line, i) => (
            <div
              key={i}
              className={`rounded-xl border p-2 break-words ${
                /^passenger:/i.test(line)
                  ? 'border-[#84D8FF] bg-[#EAF7FF] font-black text-[#1899D6]'
                  : 'border-[#E5E5E5] bg-[#F8FAFC] font-bold text-[#3C3C3C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              {renderText(line)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-2 border-[#E5E5E5] bg-white p-3 space-y-2 text-xs dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#E07B00]">
        <Calendar className="h-3.5 w-3.5 shrink-0" />
        Programme
      </div>
      <div className="divide-y divide-[#E5E5E5] rounded-xl border border-[#E5E5E5] overflow-hidden dark:divide-slate-700 dark:border-slate-700">
        {lines.map((line, i) => {
          const m = line.match(/^(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}):\s*(.+)$/);
          if (m) {
            return (
              <div key={i} className="flex items-start gap-2 bg-white p-2 dark:bg-slate-900 min-w-0">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FFF3D6] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#C76C00]">
                  <Clock className="h-2.5 w-2.5" />
                  {m[1]}
                </span>
                <span className="break-words font-bold text-[#3C3C3C] dark:text-slate-100 min-w-0">
                  {renderText(m[2])}
                </span>
              </div>
            );
          }
          return (
            <div key={i} className="bg-[#F8FAFC] px-2.5 py-1.5 font-black text-[#3C3C3C] break-words dark:bg-slate-800 dark:text-white">
              {renderText(line)}
            </div>
          );
        })}
      </div>
    </div>
  );
};
