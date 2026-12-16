import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Users,
  FileSpreadsheet,
  Flame,
  Search,
  Award,
  TrendingUp,
} from 'lucide-react';
import { useVocabStore } from '../store/useVocabStore';
import { getWordStatus } from '../types';
import { playSfx } from '../utils/sfx';

export const TeacherCloudView: React.FC = () => {
  const { currentUser, words, streak, xp, classroomStudents, sfxEnabled } = useVocabStore();
  const [studentSearch, setStudentSearch] = useState('');

  const mergedRoster = useMemo(() => {
    const mastered = words.filter((w) => getWordStatus(w) === 'mastered').length;
    const learning = words.filter((w) => getWordStatus(w) === 'learning').length;
    const totalAttempts = words.reduce((acc, w) => acc + w.correctCount + w.wrongCount, 0);
    const totalCorrect = words.reduce((acc, w) => acc + w.correctCount, 0);
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 100;
    const weakWords = [...words]
      .filter((w) => w.wrongCount > 0 || w.isStarred)
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .slice(0, 4)
      .map((w) => w.english);

    const localSelf = {
      id: 'stu-self',
      name: `${currentUser?.displayName || 'Bạn'} (Đang đăng nhập)`,
      email: `@${currentUser?.username || 'student'}`,
      avatar: '🌟',
      streak,
      totalWords: words.length,
      masteredWords: mastered,
      learningWords: learning,
      accuracy,
      xp,
      lastActive: 'Đang hoạt động',
      weakWords,
    };

    const all = [localSelf, ...classroomStudents];
    if (!studentSearch.trim()) return all;
    const q = studentSearch.toLowerCase();
    return all.filter(
      (s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
  }, [classroomStudents, currentUser, streak, studentSearch, words, xp]);

  const handleExportTeacherCSV = () => {
    playSfx('pop', sfxEnabled);
    const headers = [
      'Học viên',
      'Tài khoản',
      'Streak',
      'Tổng từ',
      'Đã thuộc',
      'Độ chính xác %',
      'XP',
      'Từ hay sai',
    ];
    const rows = mergedRoster.map((s) => [
      `"${s.name}"`,
      s.email,
      s.streak,
      s.totalWords,
      s.masteredWords,
      s.accuracy,
      s.xp,
      `"${s.weakWords.join(', ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-lop-hoc-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="arcade-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 border-b-4 border-orange-700 text-white flex items-center justify-center shadow">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black font-display">
                Bảng Điều Khiển Giáo Viên (Teacher Dashboard)
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Theo dõi số từ đã thuộc, chuỗi Streak, độ chính xác và các từ yếu cần ôn tập của từng học viên.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Tìm học viên..."
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold outline-none focus:border-amber-500"
              />
            </div>
            <button onClick={handleExportTeacherCSV} className="btn-tactile-amber text-xs">
              <FileSpreadsheet className="w-4 h-4" /> Xuất CSV lớp học
            </button>
          </div>
        </div>

        {/* Classroom KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border-2 border-slate-200/70 dark:border-slate-800">
            <div className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-sky-500" /> Tổng học viên
            </div>
            <div className="text-2xl font-black mt-1">{mergedRoster.length}</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border-2 border-slate-200/70 dark:border-slate-800">
            <div className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-500" /> TB Từ đã thuộc
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {Math.round(
                mergedRoster.reduce((a, s) => a + s.masteredWords, 0) /
                  Math.max(1, mergedRoster.length)
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border-2 border-slate-200/70 dark:border-slate-800">
            <div className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-violet-500" /> TB Độ chính xác
            </div>
            <div className="text-2xl font-black text-sky-600 dark:text-sky-400 mt-1">
              {Math.round(
                mergedRoster.reduce((a, s) => a + s.accuracy, 0) / Math.max(1, mergedRoster.length)
              )}
              %
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border-2 border-slate-200/70 dark:border-slate-800">
            <div className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-500 fill-current" /> Streak cao nhất
            </div>
            <div className="text-2xl font-black text-orange-500 mt-1">
              {Math.max(...mergedRoster.map((s) => s.streak))} ngày
            </div>
          </div>
        </div>

        {/* Roster Table */}
        <div className="overflow-x-auto rounded-2xl border-2 border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase">
              <tr>
                <th className="px-4 py-3.5">Học viên</th>
                <th className="px-4 py-3.5">Streak</th>
                <th className="px-4 py-3.5">Tiến độ thuộc (SRS)</th>
                <th className="px-4 py-3.5">Chính xác</th>
                <th className="px-4 py-3.5">XP</th>
                <th className="px-4 py-3.5">Từ hay sai cần ôn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {mergedRoster.map((stu) => {
                const pct =
                  stu.totalWords > 0 ? Math.round((stu.masteredWords / stu.totalWords) * 100) : 0;
                return (
                  <tr
                    key={stu.id}
                    className={
                      stu.id === 'stu-self'
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/25 font-semibold'
                        : 'bg-white dark:bg-slate-900'
                    }
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{stu.avatar}</span>
                        <div>
                          <div className="font-extrabold text-slate-900 dark:text-white">
                            {stu.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {stu.email} • {stu.lastActive}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 font-black text-orange-500">
                        <Flame className="w-3.5 h-3.5 fill-current" /> {stu.streak}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 min-w-[160px]">
                      <div className="flex justify-between text-[11px] font-extrabold mb-1">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {stu.masteredWords} / {stu.totalWords} từ
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-black text-slate-800 dark:text-slate-200">
                      {stu.accuracy}%
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-violet-600 dark:text-violet-400">
                      {stu.xp.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {stu.weakWords.length === 0 ? (
                          <span className="text-emerald-500 font-bold">Không có</span>
                        ) : (
                          stu.weakWords.map((w) => (
                            <span
                              key={w}
                              className="px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-300 font-bold"
                            >
                              {w}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
