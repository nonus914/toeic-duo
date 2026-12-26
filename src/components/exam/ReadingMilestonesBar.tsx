import React from 'react';
import { formatMmSs, getReadingMilestoneInfo } from '../../engine/scoring';

export interface ReadingMilestonesBarProps {
  /** Elapsed Reading seconds (0..4500). */
  elapsedSeconds: number;
  className?: string;
}

export const ReadingMilestonesBar: React.FC<ReadingMilestonesBarProps> = ({
  elapsedSeconds,
  className = '',
}) => {
  const info = getReadingMilestoneInfo(elapsedSeconds);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="text-slate-600 dark:text-slate-300">{info.label}</span>
        <span
          className={`font-mono font-extrabold tabular-nums ${
            info.remainingSeconds <= 300
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {formatMmSs(info.remainingSeconds)}
        </span>
      </div>

      {/* 10 / 10 / 55 min segmented bar */}
      <div className="flex h-2.5 w-full gap-1 rounded-full overflow-hidden">
        {info.milestones.map((m) => {
          let fillPct = 0;
          if (m.status === 'completed') {
            fillPct = 100;
          } else if (m.status === 'active') {
            const span = m.endSeconds - m.startSeconds;
            fillPct = span > 0 ? Math.min(100, ((info.elapsedSeconds - m.startSeconds) / span) * 100) : 0;
          }

          return (
            <div
              key={m.part}
              className="relative h-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"
              style={{ flex: m.share }}
              title={`${m.label} (${m.durationMinutes} min)`}
            >
              <div
                className={`h-full transition-all duration-300 ${
                  m.status === 'completed'
                    ? 'bg-emerald-500'
                    : m.status === 'active'
                      ? 'bg-sky-500'
                      : 'bg-transparent'
                }`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
        {info.milestones.map((m) => (
          <div key={m.part} style={{ flex: m.share }} className="truncate">
            {m.label} • {m.durationMinutes}m
          </div>
        ))}
      </div>
    </div>
  );
};
