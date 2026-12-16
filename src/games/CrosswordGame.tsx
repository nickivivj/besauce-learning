import React, { useMemo, useRef, useState } from 'react';
import { Lightbulb, CheckCircle2, Volume2 } from 'lucide-react';
import { MiniGameProps, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';

interface PlacedWord {
  number: number;
  word: VocabWord;
  answer: string; // uppercase A-Z only
  row: number;
  col: number;
  dir: 'across' | 'down';
}

interface CrosswordGrid {
  rows: number;
  cols: number;
  cells: (string | null)[][];
  cellNumbers: Record<string, number>;
  placed: PlacedWord[];
}

function cleanLetters(s: string): string {
  return s.replace(/[^a-zA-Z]/g, '').toUpperCase();
}

function generateCrossword(inputWords: VocabWord[]): CrosswordGrid {
  const candidates = shuffleArray(inputWords)
    .map((w) => ({ word: w, answer: cleanLetters(w.english) }))
    .filter((c) => c.answer.length >= 2 && c.answer.length <= 14)
    .sort((a, b) => b.answer.length - a.answer.length)
    .slice(0, 12);

  const SIZE = 25;
  const board: (string | null)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const placedRaw: Omit<PlacedWord, 'number'>[] = [];

  const canPlace = (ans: string, r: number, c: number, dir: 'across' | 'down'): boolean => {
    const dr = dir === 'down' ? 1 : 0;
    const dc = dir === 'across' ? 1 : 0;

    if (r < 1 || c < 1 || r + dr * ans.length >= SIZE - 1 || c + dc * ans.length >= SIZE - 1) {
      return false;
    }

    // Check cell before start and after end must be empty
    if (board[r - dr]?.[c - dc] !== null) return false;
    if (board[r + dr * ans.length]?.[c + dc * ans.length] !== null) return false;

    let intersections = 0;
    for (let i = 0; i < ans.length; i++) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const existing = board[rr][cc];

      if (existing !== null) {
        if (existing !== ans[i]) return false;
        intersections++;
      } else {
        // Orthogonal neighbors must be empty so words don't accidentally fuse
        if (dir === 'across') {
          if (board[rr - 1]?.[cc] !== null || board[rr + 1]?.[cc] !== null) return false;
        } else {
          if (board[rr]?.[cc - 1] !== null || board[rr]?.[cc + 1] !== null) return false;
        }
      }
    }

    return placedRaw.length === 0 ? true : intersections > 0;
  };

  const place = (entry: { word: VocabWord; answer: string }, r: number, c: number, dir: 'across' | 'down') => {
    const dr = dir === 'down' ? 1 : 0;
    const dc = dir === 'across' ? 1 : 0;
    for (let i = 0; i < entry.answer.length; i++) {
      board[r + dr * i][c + dc * i] = entry.answer[i];
    }
    placedRaw.push({ word: entry.word, answer: entry.answer, row: r, col: c, dir });
  };

  if (candidates.length > 0) {
    const first = candidates[0];
    const startCol = Math.max(2, Math.floor((SIZE - first.answer.length) / 2));
    place(first, Math.floor(SIZE / 2), startCol, 'across');
  }

  for (let idx = 1; idx < candidates.length; idx++) {
    const cand = candidates[idx];
    let didPlace = false;

    // Try intersecting with existing letters
    outer: for (const p of placedRaw) {
      const targetDir: 'across' | 'down' = p.dir === 'across' ? 'down' : 'across';
      for (let i = 0; i < p.answer.length; i++) {
        for (let j = 0; j < cand.answer.length; j++) {
          if (p.answer[i] === cand.answer[j]) {
            const intersectR = p.dir === 'down' ? p.row + i : p.row;
            const intersectC = p.dir === 'across' ? p.col + i : p.col;
            const startR = targetDir === 'down' ? intersectR - j : intersectR;
            const startC = targetDir === 'across' ? intersectC - j : intersectC;
            if (canPlace(cand.answer, startR, startC, targetDir)) {
              place(cand, startR, startC, targetDir);
              didPlace = true;
              break outer;
            }
          }
        }
      }
    }

    // Fallback: if fewer than 4 words placed and no intersection found, place separated row
    if (!didPlace && placedRaw.length < 5) {
      for (let r = 2; r < SIZE - 2; r += 2) {
        if (canPlace(cand.answer, r, 2, 'across')) {
          // ignore intersection constraint for isolated fallback
          let clear = true;
          for (let k = -1; k <= cand.answer.length; k++) {
            if (
              board[r]?.[2 + k] !== null ||
              board[r - 1]?.[2 + k] !== null ||
              board[r + 1]?.[2 + k] !== null
            ) {
              clear = false;
              break;
            }
          }
          if (clear) {
            place(cand, r, 2, 'across');
            break;
          }
        }
      }
    }
  }

  // Crop bounding box
  let minR = SIZE,
    maxR = 0,
    minC = SIZE,
    maxC = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== null) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }

  const rows = Math.max(1, maxR - minR + 1);
  const cols = Math.max(1, maxC - minC + 1);
  const cells: (string | null)[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => board[minR + r][minC + c])
  );

  // Assign standard clue numbers top-to-bottom, left-to-right
  const normalizedPlaced = placedRaw.map((p) => ({
    ...p,
    row: p.row - minR,
    col: p.col - minC,
  }));

  const startsSorted = [...normalizedPlaced].sort((a, b) =>
    a.row !== b.row ? a.row - b.row : a.col - b.col
  );

  const cellNumbers: Record<string, number> = {};
  let nextNum = 1;
  const placed: PlacedWord[] = startsSorted.map((p) => {
    const key = `${p.row}-${p.col}`;
    if (!cellNumbers[key]) {
      cellNumbers[key] = nextNum++;
    }
    return { ...p, number: cellNumbers[key] };
  });

  return { rows, cols, cells, cellNumbers, placed };
}

export const CrosswordGame: React.FC<MiniGameProps> = ({ words, onRecordAnswer, onFinish }) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const grid = useMemo(() => generateCrossword(words), [words]);
  const [userGrid, setUserGrid] = useState<Record<string, string>>({});
  const [activeClueIdx, setActiveClueIdx] = useState<number>(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [checkedErrors, setCheckedErrors] = useState<Set<string>>(new Set());
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const startRef = useRef(Date.now());

  const activeClue = grid.placed[activeClueIdx] ?? grid.placed[0];

  const activeCellKeys = useMemo(() => {
    const s = new Set<string>();
    if (!activeClue) return s;
    for (let i = 0; i < activeClue.answer.length; i++) {
      const r = activeClue.row + (activeClue.dir === 'down' ? i : 0);
      const c = activeClue.col + (activeClue.dir === 'across' ? i : 0);
      s.add(`${r}-${c}`);
    }
    return s;
  }, [activeClue]);

  const selectWord = (idx: number) => {
    setActiveClueIdx(idx);
    const p = grid.placed[idx];
    if (p) {
      const firstEmpty = Array.from({ length: p.answer.length }).findIndex((_, i) => {
        const r = p.row + (p.dir === 'down' ? i : 0);
        const c = p.col + (p.dir === 'across' ? i : 0);
        return !userGrid[`${r}-${c}`];
      });
      const offset = firstEmpty >= 0 ? firstEmpty : 0;
      const rr = p.row + (p.dir === 'down' ? offset : 0);
      const cc = p.col + (p.dir === 'across' ? offset : 0);
      inputRefs.current[`${rr}-${cc}`]?.focus();
    }
  };

  const handleCellFocus = (r: number, c: number) => {
    // If cell belongs to current clue, keep it; else pick first clue covering (r, c)
    if (activeCellKeys.has(`${r}-${c}`)) return;
    const foundIdx = grid.placed.findIndex((p) => {
      if (p.dir === 'across') return p.row === r && c >= p.col && c < p.col + p.answer.length;
      return p.col === c && r >= p.row && r < p.row + p.answer.length;
    });
    if (foundIdx >= 0) setActiveClueIdx(foundIdx);
  };

  const handleCellChange = (r: number, c: number, rawVal: string) => {
    const letter = rawVal.replace(/[^a-zA-Z]/g, '').slice(-1).toUpperCase();
    const key = `${r}-${c}`;
    setUserGrid((prev) => ({ ...prev, [key]: letter }));
    setCheckedErrors((prev) => {
      if (!prev.has(key)) return prev;
      const copy = new Set(prev);
      copy.delete(key);
      return copy;
    });

    if (letter && activeClue) {
      const nextR = activeClue.dir === 'down' ? r + 1 : r;
      const nextC = activeClue.dir === 'across' ? c + 1 : c;
      if (activeCellKeys.has(`${nextR}-${nextC}`)) {
        inputRefs.current[`${nextR}-${nextC}`]?.focus();
      }
    }
  };

  const handleKeyDown = (r: number, c: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !userGrid[`${r}-${c}`] && activeClue) {
      const prevR = activeClue.dir === 'down' ? r - 1 : r;
      const prevC = activeClue.dir === 'across' ? c - 1 : c;
      if (activeCellKeys.has(`${prevR}-${prevC}`)) {
        inputRefs.current[`${prevR}-${prevC}`]?.focus();
      }
    }
  };

  const handleRevealHint = () => {
    if (!activeClue) return;
    for (let i = 0; i < activeClue.answer.length; i++) {
      const r = activeClue.row + (activeClue.dir === 'down' ? i : 0);
      const c = activeClue.col + (activeClue.dir === 'across' ? i : 0);
      const key = `${r}-${c}`;
      if (userGrid[key] !== activeClue.answer[i]) {
        setUserGrid((prev) => ({ ...prev, [key]: activeClue.answer[i] }));
        setHintsUsed((h) => h + 1);
        return;
      }
    }
  };

  const handleCheckBoard = () => {
    const errKeys = new Set<string>();
    const wrongWords: VocabWord[] = [];
    let solvedWords = 0;

    grid.placed.forEach((p) => {
      let wordCorrect = true;
      for (let i = 0; i < p.answer.length; i++) {
        const r = p.row + (p.dir === 'down' ? i : 0);
        const c = p.col + (p.dir === 'across' ? i : 0);
        const key = `${r}-${c}`;
        if ((userGrid[key] || '') !== p.answer[i]) {
          wordCorrect = false;
          errKeys.add(key);
        }
      }
      if (wordCorrect) {
        solvedWords++;
        onRecordAnswer(p.word, true);
      } else {
        wrongWords.push(p.word);
      }
    });

    if (errKeys.size === 0) {
      playSfx('levelup', sfxEnabled);
      const score = Math.max(100, grid.placed.length * 150 - hintsUsed * 25);
      onFinish({
        gameId: 'crossword',
        score,
        accuracy: Math.max(60, 100 - hintsUsed * 5),
        durationMs: Date.now() - startRef.current,
        totalQuestions: grid.placed.length,
        correctCount: grid.placed.length,
        wrongWords: [],
        extraNote: `Giải hoàn hảo lưới ô chữ ${grid.placed.length} từ (${hintsUsed} gợi ý)!`,
      });
    } else {
      playSfx('wrong', sfxEnabled);
      setCheckedErrors(errKeys);
    }
  };

  const handleSubmitEarly = () => {
    const wrongWords: VocabWord[] = [];
    let solved = 0;
    grid.placed.forEach((p) => {
      let ok = true;
      for (let i = 0; i < p.answer.length; i++) {
        const r = p.row + (p.dir === 'down' ? i : 0);
        const c = p.col + (p.dir === 'across' ? i : 0);
        if ((userGrid[`${r}-${c}`] || '') !== p.answer[i]) ok = false;
      }
      onRecordAnswer(p.word, ok);
      if (ok) solved++;
      else wrongWords.push(p.word);
    });
    onFinish({
      gameId: 'crossword',
      score: solved * 140,
      accuracy: Math.round((solved / Math.max(1, grid.placed.length)) * 100),
      durationMs: Date.now() - startRef.current,
      totalQuestions: grid.placed.length,
      correctCount: solved,
      wrongWords,
    });
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Crossword Grid */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        {/* Active Clue Banner */}
        {activeClue && (
          <div className="bg-cyan-500/10 border-2 border-cyan-500/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                #{activeClue.number} • {activeClue.dir === 'across' ? 'Hàng ngang (Across)' : 'Cột dọc (Down)'} • {activeClue.answer.length} chữ cái
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {activeClue.word.vietnamese}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => speakWord(activeClue.word.english, ttsConfig)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 text-xs font-bold shadow-sm hover:bg-sky-500 hover:text-white transition-colors"
              >
                <Volume2 className="w-4 h-4" /> Nghe
              </button>
              <button
                onClick={handleRevealHint}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/20 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-400 hover:text-slate-950 transition-colors"
              >
                <Lightbulb className="w-4 h-4" /> Gợi ý 1 chữ
              </button>
            </div>
          </div>
        )}

        {/* Grid Renderer */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 overflow-x-auto shadow-sm flex justify-center">
          <div
            className="inline-grid gap-1"
            style={{
              gridTemplateColumns: `repeat(${grid.cols}, minmax(30px, 40px))`,
            }}
          >
            {grid.cells.map((rowArr, r) =>
              rowArr.map((cell, c) => {
                const key = `${r}-${c}`;
                if (cell === null) {
                  return <div key={key} className="w-8 h-8 sm:w-10 sm:h-10" />;
                }
                const num = grid.cellNumbers[key];
                const isActive = activeCellKeys.has(key);
                const isErr = checkedErrors.has(key);

                return (
                  <div
                    key={key}
                    className={`relative w-8 h-8 sm:w-10 sm:h-10 rounded-lg border-2 overflow-hidden transition-all ${
                      isErr
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50'
                        : isActive
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 shadow-sm'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                    }`}
                  >
                    {num && (
                      <span className="absolute top-0.5 left-1 text-[9px] font-extrabold text-slate-400 pointer-events-none leading-none">
                        {num}
                      </span>
                    )}
                    <input
                      ref={(el) => {
                        inputRefs.current[key] = el;
                      }}
                      value={userGrid[key] ?? ''}
                      onFocus={() => handleCellFocus(r, c)}
                      onChange={(e) => handleCellChange(r, c, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(r, c, e)}
                      maxLength={2}
                      className="w-full h-full bg-transparent text-center font-extrabold text-base sm:text-lg uppercase outline-none text-slate-900 dark:text-white pt-1"
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Submit / Check Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleSubmitEarly}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700"
          >
            Nộp bài ngay
          </button>
          <button
            onClick={handleCheckBoard}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-extrabold bg-gradient-to-r from-cyan-500 to-sky-600 text-white shadow-lg shadow-cyan-500/25 hover:brightness-110"
          >
            <CheckCircle2 className="w-5 h-5" /> Kiểm tra toàn bộ ô chữ
          </button>
        </div>
      </div>

      {/* Clues Panel */}
      <div className="lg:col-span-5 xl:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 h-fit max-h-[600px] overflow-y-auto">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
          Danh sách gợi ý ({grid.placed.length} từ)
        </h3>

        {(['across', 'down'] as const).map((dir) => {
          const items = grid.placed
            .map((p, idx) => ({ p, idx }))
            .filter((item) => item.p.dir === dir);
          if (items.length === 0) return null;
          return (
            <div key={dir} className="space-y-1.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                {dir === 'across' ? '→ Hàng ngang (Across)' : '↓ Cột dọc (Down)'}
              </div>
              {items.map(({ p, idx }) => {
                const isSolved = Array.from({ length: p.answer.length }).every((_, i) => {
                  const r = p.row + (p.dir === 'down' ? i : 0);
                  const c = p.col + (p.dir === 'across' ? i : 0);
                  return (userGrid[`${r}-${c}`] || '') === p.answer[i];
                });
                return (
                  <button
                    key={`${p.number}-${p.dir}`}
                    onClick={() => selectWord(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-all flex items-center justify-between gap-2 ${
                      activeClueIdx === idx
                        ? 'bg-cyan-500 text-white font-bold shadow'
                        : isSolved
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 line-through'
                        : 'bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>
                      <strong>{p.number}.</strong> {p.word.vietnamese}
                    </span>
                    <span className="text-[10px] opacity-75 shrink-0">({p.answer.length})</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};
