import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { RotateCcw, Timer, Trophy, Zap } from 'lucide-react';
import type { VocabItem } from '../../data/vocabData';
import type { TslVocabItem } from '../../services/vocabLoader';
import { recordXpAndStreak } from '../../db/database';
import { sfx } from '../../engine/sfx';
import { MiloMascot } from '../ui/MiloMascot';

export interface MatchMadnessGameProps {
  items: Array<VocabItem | TslVocabItem>;
  onXpEarned?: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const MatchMadnessGame: React.FC<MatchMadnessGameProps> = ({ items, onXpEarned }) => {
  const pool = useMemo(() => shuffle(items).slice(0, 6), [items]);
  const [enList, setEnList] = useState<Array<VocabItem | TslVocabItem>>([]);
  const [frList, setFrList] = useState<Array<VocabItem | TslVocabItem>>([]);
  const [selectedEn, setSelectedEn] = useState<string | null>(null);
  const [selectedFr, setSelectedFr] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<{ en: string; fr: string } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [combo, setCombo] = useState(0);
  const [round, setRound] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const initRound = () => {
    const batch = shuffle(items).slice(0, 6);
    setEnList(shuffle(batch));
    setFrList(shuffle(batch));
    setSelectedEn(null);
    setSelectedFr(null);
    setMatchedIds(new Set());
    setWrongPair(null);
    setSecondsLeft(60);
    setCombo(0);
    setGameOver(false);
    setRound((r) => r + 1);
  };

  useEffect(() => {
    setEnList(shuffle(pool));
    setFrList(shuffle(pool));
    setMatchedIds(new Set());
    setSelectedEn(null);
    setSelectedFr(null);
    setSecondsLeft(60);
    setCombo(0);
    setGameOver(false);
  }, [pool]);

  useEffect(() => {
    if (gameOver) return;
    if (secondsLeft <= 0) {
      setGameOver(true);
      return;
    }
    const timer = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, gameOver]);

  const checkMatch = (enId: string, frId: string) => {
    if (enId === frId) {
      sfx.play('correct');
      const next = new Set(matchedIds);
      next.add(enId);
      setMatchedIds(next);
      setSelectedEn(null);
      setSelectedFr(null);
      setCombo((c) => c + 1);

      if (next.size === enList.length && enList.length > 0) {
        setGameOver(true);
        sfx.play('celebrate');
        void confetti({
          particleCount: 70,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#58CC02', '#FFC800', '#1CB0F6', '#FF9600'],
          disableForReducedMotion: true,
        });
        void recordXpAndStreak(25).then(() => onXpEarned?.());
      }
    } else {
      sfx.play('wrong');
      setCombo(0);
      setWrongPair({ en: enId, fr: frId });
      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedEn(null);
        setSelectedFr(null);
      }, 420);
    }
  };

  const handleTapEn = (id: string) => {
    if (matchedIds.has(id) || wrongPair || gameOver) return;
    setSelectedEn(id);
    if (selectedFr) checkMatch(id, selectedFr);
  };

  const handleTapFr = (id: string) => {
    if (matchedIds.has(id) || wrongPair || gameOver) return;
    setSelectedFr(id);
    if (selectedEn) checkMatch(selectedEn, id);
  };

  const won = matchedIds.size === enList.length && enList.length > 0;

  return (
    <div className="space-y-4">
      {/* Timer + combo header */}
      <div className="duo-card flex items-center justify-between px-4 py-2.5 bg-white dark:bg-[#1B2B33]">
        <div
          className={`flex items-center gap-1.5 font-mono text-sm font-black ${
            secondsLeft <= 10 ? 'text-[#FF4B4B]' : 'text-[#1899D6]'
          }`}
        >
          <Timer className="h-4 w-4" />
          {secondsLeft}s
        </div>
        <div className="text-xs font-black text-[#3C3C3C] dark:text-slate-200">
          {matchedIds.size}/{enList.length} paires
        </div>
        <div className="flex items-center gap-1 text-xs font-black text-[#E07B00]">
          <Zap className="h-3.5 w-3.5 fill-[#FF9600]" />
          x{combo}
        </div>
      </div>

      {gameOver ? (
        <div className="duo-card flex flex-col items-center gap-4 p-6 text-center bg-white dark:bg-[#1B2B33]">
          <MiloMascot mood={won ? 'celebrate' : 'oops'} size={108} />
          <div>
            <h3 className="text-xl font-black text-[#3C3C3C] dark:text-white">
              {won ? 'Parfait ! +25 XP' : 'Temps écoulé !'}
            </h3>
            <p className="mt-1 text-xs font-bold text-[#777777] dark:text-slate-400">
              {won
                ? `Tu as associé les ${enList.length} paires en ${60 - secondsLeft}s !`
                : `Tu as trouvé ${matchedIds.size} paire(s) sur ${enList.length}.`}
            </p>
          </div>
          {won && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F9D4] px-4 py-1.5 text-xs font-black text-[#46A302]">
              <Trophy className="h-4 w-4" />
              Bonus Match Madness gagné
            </div>
          )}
          <button
            type="button"
            onClick={initRound}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#58CC02] border-b-[4px] border-[#46A302] px-6 text-xs font-black uppercase tracking-wider text-white active:translate-y-[2px] active:border-b-2"
          >
            <RotateCcw className="h-4 w-4" />
            Rejouer
          </button>
        </div>
      ) : (
        <div key={round} className="grid grid-cols-2 gap-2.5">
          <div className="space-y-2.5">
            {enList.map((item) => {
              const isMatched = matchedIds.has(item.id);
              const isSelected = selectedEn === item.id;
              const isWrong = wrongPair?.en === item.id;
              return (
                <motion.button
                  key={`en-${item.id}`}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleTapEn(item.id)}
                  animate={isWrong ? { x: [0, -6, 6, -4, 0] } : { x: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex min-h-[54px] w-full items-center justify-center rounded-2xl border-2 border-b-[4px] px-2.5 py-2 text-center text-xs sm:text-sm font-black transition-all ${
                    isMatched
                      ? 'border-[#58CC02]/40 bg-[#D7FFB8] text-[#46A302] opacity-55'
                      : isWrong
                        ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#EA2B2B]'
                        : isSelected
                          ? 'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6]'
                          : 'border-[#E5E5E5] border-b-[#D0D0D0] bg-white text-[#3C3C3C]'
                  }`}
                >
                  {item.en}
                </motion.button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {frList.map((item) => {
              const isMatched = matchedIds.has(item.id);
              const isSelected = selectedFr === item.id;
              const isWrong = wrongPair?.fr === item.id;
              return (
                <motion.button
                  key={`fr-${item.id}`}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleTapFr(item.id)}
                  animate={isWrong ? { x: [0, -6, 6, -4, 0] } : { x: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex min-h-[54px] w-full items-center justify-center rounded-2xl border-2 border-b-[4px] px-2.5 py-2 text-center text-xs sm:text-sm font-black transition-all ${
                    isMatched
                      ? 'border-[#58CC02]/40 bg-[#D7FFB8] text-[#46A302] opacity-55'
                      : isWrong
                        ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#EA2B2B]'
                        : isSelected
                          ? 'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6]'
                          : 'border-[#E5E5E5] border-b-[#D0D0D0] bg-white text-[#3C3C3C]'
                  }`}
                >
                  {item.fr}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
