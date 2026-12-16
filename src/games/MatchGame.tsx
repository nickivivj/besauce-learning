import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Timer, Trophy, Sparkles } from 'lucide-react';
import { MiniGameProps, formatDurationMs, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';

interface MatchTile {
  uid: string;
  wordId: string;
  text: string;
  lang: 'en' | 'vi';
  word: VocabWord;
}

export const MatchGame: React.FC<MiniGameProps> = ({ words, onRecordAnswer, onFinish }) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);
  const personalBestMs = useVocabStore((s) => s.personalBests.match);

  const pairCount = Math.min(8, Math.max(6, Math.min(words.length, 8)));

  const initialTiles = useMemo<MatchTile[]>(() => {
    const picked = shuffleArray(words).slice(0, pairCount);
    const list: MatchTile[] = [];
    picked.forEach((w) => {
      list.push({ uid: `${w.id}-en`, wordId: w.id, text: w.english, lang: 'en', word: w });
      list.push({ uid: `${w.id}-vi`, wordId: w.id, text: w.vietnamese, lang: 'vi', word: w });
    });
    return shuffleArray(list);
  }, [words, pairCount]);

  const [tiles] = useState<MatchTile[]>(initialTiles);
  const [selected, setSelected] = useState<MatchTile | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [pulseIds, setPulseIds] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<[string, string] | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);

  const startRef = useRef(Date.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!finishedRef.current) {
        setElapsedMs(Date.now() - startRef.current);
      }
    }, 37);
    return () => clearInterval(interval);
  }, []);

  const handleTileClick = (tile: MatchTile) => {
    if (matchedIds.has(tile.wordId) || wrongPair) return;
    if (tile.lang === 'en') {
      speakWord(tile.text, ttsConfig);
    }

    if (!selected) {
      setSelected(tile);
      return;
    }
    if (selected.uid === tile.uid) {
      setSelected(null);
      return;
    }

    // Check match
    if (selected.wordId === tile.wordId && selected.lang !== tile.lang) {
      playSfx('correct', sfxEnabled);
      onRecordAnswer(tile.word, true);
      const nextPulse = new Set([selected.uid, tile.uid]);
      setPulseIds(nextPulse);
      setSelected(null);

      setTimeout(() => {
        setMatchedIds((prev) => {
          const next = new Set(prev);
          next.add(tile.wordId);

          if (next.size === pairCount && !finishedRef.current) {
            finishedRef.current = true;
            const finalMs = Date.now() - startRef.current;
            const totalTries = pairCount + mistakes;
            const accuracy = Math.round((pairCount / Math.max(1, totalTries)) * 100);
            const speedBonus = Math.max(100, Math.round(60000 / Math.max(1000, finalMs)) * 120);
            setTimeout(() => {
              onFinish({
                gameId: 'match',
                score: pairCount * 100 + speedBonus,
                accuracy,
                durationMs: finalMs,
                totalQuestions: pairCount,
                correctCount: Math.max(0, pairCount - Math.min(pairCount, mistakes)),
                wrongWords,
                extraNote: `Hoàn thành ${pairCount} cặp từ trong ${formatDurationMs(finalMs)}!`,
              });
            }, 350);
          }
          return next;
        });
        setPulseIds(new Set());
      }, 260);
    } else {
      playSfx('wrong', sfxEnabled);
      onRecordAnswer(selected.word, false);
      setMistakes((m) => m + 1);
      setWrongWords((prev) => [...prev, selected.word]);
      setWrongPair([selected.uid, tile.uid]);
      setSelected(null);
      setTimeout(() => setWrongPair(null), 460);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top Stopwatch HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-xl font-extrabold">
            <Timer className="w-5 h-5" />
            {(elapsedMs / 1000).toFixed(2)}s
          </div>
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Đã nối: <span className="text-emerald-500">{matchedIds.size}</span> / {pairCount} cặp
          </div>
        </div>

        <div className="flex items-center gap-3">
          {personalBestMs !== undefined && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold">
              <Trophy className="w-4 h-4" /> Kỷ lục: {formatDurationMs(personalBestMs)}
            </div>
          )}
          <div className="text-xs font-semibold text-rose-500">Sai: {mistakes}</div>
        </div>
      </div>

      {/* Grid of 12-16 tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {tiles.map((tile) => {
          const isMatched = matchedIds.has(tile.wordId);
          const isSelected = selected?.uid === tile.uid;
          const isPulsing = pulseIds.has(tile.uid);
          const isWrong = wrongPair?.includes(tile.uid);

          return (
            <motion.button
              key={tile.uid}
              layout
              animate={
                isMatched
                  ? { scale: 0.7, opacity: 0 }
                  : isPulsing
                  ? { scale: [1, 1.08, 1] }
                  : { scale: 1, opacity: 1 }
              }
              transition={{ duration: 0.25 }}
              disabled={isMatched}
              onClick={() => handleTileClick(tile)}
              className={`min-h-[96px] p-4 rounded-2xl border-2 font-bold text-sm sm:text-base flex flex-col items-center justify-center text-center transition-all select-none ${
                isMatched
                  ? 'pointer-events-none border-transparent'
                  : isPulsing
                  ? 'border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-500/40'
                  : isWrong
                  ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300 animate-shake'
                  : isSelected
                  ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-200 ring-4 ring-sky-500/20 scale-[1.02]'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 hover:-translate-y-0.5 shadow-sm'
              }`}
            >
              <span className="text-[10px] uppercase tracking-wider font-extrabold opacity-45 mb-1">
                {tile.lang === 'en' ? 'EN' : 'VI'}
              </span>
              <span className="leading-snug">{tile.text}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
        Chạm vào cặp từ Tiếng Anh & Nghĩa Tiếng Việt tương ứng để làm biến mất chúng thật nhanh!
      </div>
    </div>
  );
};
