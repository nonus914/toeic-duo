import React from 'react';
import { Hash } from 'lucide-react';
import type { DocProps } from './EmailDoc';
import { CastCharacter, pickCastForQuestion } from '../../ui/CastCharacter';

export const SlackChatDoc: React.FC<DocProps> = ({ doc, renderText = (t) => t }) => {
  const lines = doc.content.split('\n').filter((l) => l.trim().length > 0);
  const speakers: string[] = [];

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-2 border-[#E5E5E5] bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-1.5 border-b-2 border-[#E5E5E5] bg-[#4A154B] px-3 py-2 text-white">
        <Hash className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate text-xs font-black">ops-team</span>
        <span className="ml-auto shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold">
          {lines.length} msg
        </span>
      </div>
      <div className="space-y-2.5 p-3">
        {lines.map((line, i) => {
          const match = line.match(/^([^:]{2,28}):\s*(.+)$/);
          if (!match) {
            return (
              <div key={i} className="text-center text-[11px] font-bold text-[#777777] break-words">
                {renderText(line)}
              </div>
            );
          }
          const speaker = match[1].trim();
          const msg = match[2].trim();
          if (!speakers.includes(speaker)) speakers.push(speaker);
          const cast = pickCastForQuestion(speaker, undefined, 1)[0];
          const time = `09:${String(12 + i * 3).padStart(2, '0')}`;
          return (
            <div key={i} className="flex items-start gap-2 min-w-0">
              <CastCharacter accent={cast.accent} size={30} showLabel={false} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="truncate text-[11px] font-black text-[#3C3C3C] dark:text-white">
                    {speaker}
                  </span>
                  <span className="font-mono text-[9px] font-bold text-[#94A3B8] shrink-0">
                    {time}
                  </span>
                </div>
                <p className="break-words text-xs font-semibold leading-snug text-[#4B4B4B] dark:text-slate-200">
                  {renderText(msg)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
