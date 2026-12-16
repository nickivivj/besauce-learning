import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { parseBulkText } from '../utils/bulkParser';
import { useVocabStore } from '../store/useVocabStore';

interface BulkImportModalProps {
  isOpen: boolean;
  setId: string;
  setName: string;
  onClose: () => void;
  onImported?: (count: number) => void;
}

const SAMPLE_PASTE = `apple (n) - quả táo - I eat an apple every morning.
collaborate (v) - hợp tác - Teams collaborate closely on this launch.
ambitious : đầy tham vọng : adj : She is an ambitious young designer.
resilient = kiên cường = adj
deadline\thạn chót\tnoun\tSubmit the form before the deadline.`;

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  isOpen,
  setId,
  setName,
  onClose,
  onImported,
}) => {
  const [rawText, setRawText] = useState('');
  const [delimiter, setDelimiter] = useState<'auto' | 'tab' | 'dash' | 'colon' | 'equals'>('auto');
  const bulkAddWords = useVocabStore((s) => s.bulkAddWords);

  const parsed = useMemo(() => parseBulkText(rawText, delimiter), [rawText, delimiter]);
  const validWords = useMemo(() => parsed.filter((p) => p.valid), [parsed]);
  const invalidCount = parsed.length - validWords.length;

  const handleConfirm = () => {
    if (validWords.length === 0) return;
    const count = bulkAddWords(
      setId,
      validWords.map((w) => ({
        english: w.english,
        vietnamese: w.vietnamese,
        partOfSpeech: w.partOfSpeech,
        example: w.example,
      }))
    );
    setRawText('');
    onImported?.(count);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-emerald-500/10 to-sky-500/10">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Upload className="w-5 h-5 text-emerald-500" />
                  Nhập Từ Vựng Hàng Loạt (Smart Bulk Import)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Đích đến: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{setName}</span> • Hỗ trợ copy trực tiếp từ Excel, Word, Quizlet
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                    Dấu phân cách:
                  </span>
                  {(
                    [
                      ['auto', 'Tự động'],
                      ['dash', 'Gạch ngang ( - )'],
                      ['colon', 'Hai chấm ( : )'],
                      ['tab', 'Tab (Excel/Quizlet)'],
                      ['equals', 'Dấu bằng ( = )'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setDelimiter(key)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        delimiter === key
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setRawText(SAMPLE_PASTE)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Dán dữ liệu mẫu
                </button>
              </div>

              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={6}
                placeholder={`Dán mỗi dòng một từ vựng, ví dụ:\napple - quả táo\nnegotiate : đàm phán : verb : They negotiate the deal.\nbudget\tngân sách\tnoun`}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-y"
              />

              {/* Live Preview Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    Xem trước trực tiếp ({validWords.length} từ hợp lệ)
                  </h3>
                  {invalidCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {invalidCount} dòng chưa đúng định dạng (sẽ bị bỏ qua)
                    </span>
                  )}
                </div>

                {parsed.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-400">
                    Bảng xem trước sẽ tự động xuất hiện ngay khi bạn dán văn bản vào ô phía trên.
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-56 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 w-10">#</th>
                          <th className="px-3 py-2">Tiếng Anh</th>
                          <th className="px-3 py-2">Nghĩa Tiếng Việt</th>
                          <th className="px-3 py-2">Từ loại</th>
                          <th className="px-3 py-2">Ví dụ</th>
                          <th className="px-3 py-2 text-right">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {parsed.map((row) => (
                          <tr
                            key={row.lineNumber}
                            className={
                              row.valid
                                ? 'bg-white dark:bg-slate-900'
                                : 'bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300'
                            }
                          >
                            <td className="px-3 py-2 text-slate-400">{row.lineNumber}</td>
                            <td className="px-3 py-2 font-semibold">{row.english || '—'}</td>
                            <td className="px-3 py-2">{row.vietnamese || '—'}</td>
                            <td className="px-3 py-2">
                              {row.partOfSpeech ? (
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 font-medium">
                                  {row.partOfSpeech}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-3 py-2 text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                              {row.example || '—'}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {row.valid ? (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> OK
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-500 font-semibold">
                                  Thiếu nghĩa
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50 dark:bg-slate-900/60">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                Hủy
              </button>
              <button
                disabled={validWords.length === 0}
                onClick={handleConfirm}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/25 transition-all"
              >
                Nhập {validWords.length} từ vào bộ này
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
