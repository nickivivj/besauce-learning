import React, { useEffect, useMemo, useState } from 'react';
import {
  FolderPlus,
  Plus,
  Star,
  Volume2,
  Trash2,
  Edit3,
  Check,
  X,
  Upload,
  Search,
  Gamepad2,
  BookOpen,
  Sparkles,
  Folder as FolderIcon,
  Layers,
  PackagePlus,
} from 'lucide-react';
import { PartOfSpeech, VocabWord, WordStatus, getWordStatus } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';
import { BulkImportModal } from './BulkImportModal';
import { GACHA_CATALOG } from '../data/sampleData';

interface VocabManagerProps {
  onLaunchGameWithSet: (setIds: string[]) => void;
}

const VIRTUAL_STARRED = '__STARRED__';

const STATUS_BADGE: Record<WordStatus, { label: string; className: string }> = {
  new: {
    label: 'Mới học',
    className: 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  learning: {
    label: 'Đang nhớ',
    className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  mastered: {
    label: 'Đã thuộc',
    className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
};

const FOLDER_ICONS = ['📁', '💼', '🌟', '🎓', '🚀', '📚', '🌍', '💡'];

export const VocabManager: React.FC<VocabManagerProps> = ({ onLaunchGameWithSet }) => {
  const {
    currentUser,
    folders,
    sets,
    words,
    ttsConfig,
    sfxEnabled,
    setTTSConfig,
    addFolder,
    renameFolder,
    deleteFolder,
    addSet,
    renameSet,
    deleteSet,
    addWord,
    updateWord,
    deleteWord,
    toggleStarWord,
    loadSampleSets,
    equippedPetId,
    streak,
  } = useVocabStore();

  const [activeSetId, setActiveSetId] = useState<string>(sets[0]?.id ?? VIRTUAL_STARRED);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | WordStatus>('all');
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Onboarding quick create first set form
  const [firstSetTitle, setFirstSetTitle] = useState('');

  // Add Folder / Set UI states
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [addingSetInFolder, setAddingSetInFolder] = useState<string | null>(null);
  const [newSetName, setNewSetName] = useState('');

  // Rename Folder / Set inline
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [editingSetName, setEditingSetName] = useState('');

  // Single Word Form
  const [english, setEnglish] = useState('');
  const [vietnamese, setVietnamese] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState<PartOfSpeech>('');
  const [example, setExample] = useState('');

  // Inline Edit Word
  const [editingWordId, setEditingWordId] = useState<string | null>(null);
  const [editWordDraft, setEditWordDraft] = useState<{
    english: string;
    vietnamese: string;
    partOfSpeech: PartOfSpeech;
    example: string;
  }>({ english: '', vietnamese: '', partOfSpeech: '', example: '' });

  // Auto-select first set when sets transition from empty -> populated
  useEffect(() => {
    if (sets.length > 0 && activeSetId !== VIRTUAL_STARRED && !sets.some((s) => s.id === activeSetId)) {
      setActiveSetId(sets[0].id);
    }
  }, [sets, activeSetId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const activeSet = useMemo(() => sets.find((s) => s.id === activeSetId) ?? null, [sets, activeSetId]);
  const isWorkspaceEmpty = folders.length === 0 && sets.length === 0 && words.length === 0;
  const isStarredView = !isWorkspaceEmpty && (activeSetId === VIRTUAL_STARRED || !activeSet);

  const starredWordsCount = useMemo(() => words.filter((w) => w.isStarred).length, [words]);

  const currentSetWords = useMemo(() => {
    const base = isStarredView
      ? words.filter((w) => w.isStarred)
      : words.filter((w) => w.setId === activeSetId);

    return base.filter((w) => {
      if (statusFilter !== 'all' && getWordStatus(w) !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          w.english.toLowerCase().includes(q) ||
          w.vietnamese.toLowerCase().includes(q) ||
          w.example.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [words, activeSetId, isStarredView, statusFilter, searchQuery]);

  const srsStats = useMemo(() => {
    const base = isStarredView
      ? words.filter((w) => w.isStarred)
      : words.filter((w) => w.setId === activeSetId);
    const total = base.length;
    const mastered = base.filter((w) => getWordStatus(w) === 'mastered').length;
    const learning = base.filter((w) => getWordStatus(w) === 'learning').length;
    const newCount = total - mastered - learning;
    return { total, mastered, learning, newCount };
  }, [words, activeSetId, isStarredView]);

  const equippedPet = useMemo(
    () => GACHA_CATALOG.find((i) => i.id === equippedPetId) ?? GACHA_CATALOG.find((i) => i.id === 'pet-owl'),
    [equippedPetId]
  );

  const handleQuickCreateFirstSet = (e?: React.FormEvent, openBulkAfter = false) => {
    e?.preventDefault();
    playSfx('pop', sfxEnabled);
    const folderId = folders[0]?.id ?? addFolder('Thư mục của tôi', 'emerald', '📚');
    const setId = addSet(
      folderId,
      firstSetTitle.trim() || 'Bộ từ đầu tiên',
      'Bộ từ vựng cá nhân của bạn'
    );
    setFirstSetTitle('');
    setActiveSetId(setId);
    if (openBulkAfter) {
      setIsBulkOpen(true);
    } else {
      showToast('Đã tạo bộ từ đầu tiên! Bạn có thể thêm từ hoặc dùng Nhập hàng loạt ngay.');
    }
  };

  const handleLoadSamplesManually = () => {
    playSfx('levelup', sfxEnabled);
    loadSampleSets();
    setTimeout(() => {
      const nextSets = useVocabStore.getState().sets;
      if (nextSets.length > 0) setActiveSetId(nextSets[0].id);
    }, 0);
    showToast('Đã nạp 2 bộ từ mẫu (Basic Business English & Daily Verbs)!');
  };

  const handleAddSingleWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!english.trim() || !vietnamese.trim()) return;
    const targetSetId = activeSet?.id ?? sets[0]?.id;
    if (!targetSetId) {
      showToast('Hãy tạo ít nhất 1 bộ từ vựng trước khi thêm từ!');
      return;
    }
    addWord({
      setId: targetSetId,
      english,
      vietnamese,
      partOfSpeech,
      example,
    });
    playSfx('pop', sfxEnabled);
    setEnglish('');
    setVietnamese('');
    setPartOfSpeech('');
    setExample('');
    showToast(`Đã thêm từ "${english.trim()}"!`);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const randomIcon = FOLDER_ICONS[folders.length % FOLDER_ICONS.length];
    addFolder(newFolderName, 'emerald', randomIcon);
    playSfx('pop', sfxEnabled);
    setNewFolderName('');
    setShowFolderForm(false);
  };

  const handleCreateSet = (folderId: string) => {
    if (!newSetName.trim()) return;
    const id = addSet(folderId, newSetName);
    playSfx('pop', sfxEnabled);
    setNewSetName('');
    setAddingSetInFolder(null);
    setActiveSetId(id);
  };

  const startEditWord = (w: VocabWord) => {
    setEditingWordId(w.id);
    setEditWordDraft({
      english: w.english,
      vietnamese: w.vietnamese,
      partOfSpeech: w.partOfSpeech,
      example: w.example,
    });
  };

  const saveEditWord = () => {
    if (!editingWordId) return;
    if (!editWordDraft.english.trim() || !editWordDraft.vietnamese.trim()) return;
    updateWord(editingWordId, editWordDraft);
    setEditingWordId(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-24 md:bottom-6 right-6 z-40 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-bold shadow-xl flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          {toastMsg}
        </div>
      )}

      {/* LEFT SIDEBAR: Folders, Sets & Study Pet */}
      <div className="lg:col-span-4 xl:col-span-3 space-y-4">
        {/* Virtual Study Pet Companion Card */}
        {equippedPet && (
          <div className={`p-4 rounded-3xl bg-gradient-to-br ${equippedPet.color} text-white border-b-4 border-black/20 shadow-lg relative overflow-hidden`}>
            <div className="flex items-center gap-3.5 relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-3xl animate-float shadow-inner shrink-0">
                {equippedPet.emoji}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/80">
                  Thú cưng đồng hành
                </div>
                <div className="font-black text-base truncate">{equippedPet.viName}</div>
                <div className="text-xs text-white/90 mt-0.5">
                  {streak > 0
                    ? `Chuỗi ${streak} ngày rồi! Ôn thêm 5 từ kiếm Chìa Khóa Vàng nhé!`
                    : 'Chào mừng bạn mới! Tạo bộ từ đầu tiên để bắt đầu Streak nào!'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Starred Virtual Set */}
        <button
          onClick={() => setActiveSetId(VIRTUAL_STARRED)}
          className={`w-full min-h-[60px] flex items-center justify-between p-4 rounded-2xl border-2 border-b-4 text-left transition-all ${
            isStarredView
              ? 'border-amber-400 border-b-amber-600 bg-amber-50 dark:bg-amber-950/30 shadow-md'
              : 'border-slate-200 dark:border-slate-800 border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-900 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 flex items-center justify-center">
              <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                Từ khó hay quên
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Starred Words (★)
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950">
            {starredWordsCount}
          </span>
        </button>

        {/* Folders & Sets Panel */}
        <div className="arcade-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <FolderIcon className="w-4 h-4 text-emerald-500" />
              Thư mục & Bộ từ ({sets.length})
            </h3>
            <button
              onClick={() => setShowFolderForm((v) => !v)}
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 rounded-xl text-xs font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Thư mục
            </button>
          </div>

          {showFolderForm && (
            <form onSubmit={handleCreateFolder} className="flex gap-1.5">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="VD: IELTS, Unit 1..."
                className="flex-1 min-h-[40px] px-3 rounded-xl text-xs font-bold border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 outline-none focus:border-emerald-500"
                autoFocus
              />
              <button type="submit" className="btn-tactile-emerald text-xs min-h-[40px] px-3 py-1">
                Tạo
              </button>
            </form>
          )}

          {folders.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-4 text-center space-y-2.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chưa có thư mục nào. Hãy tạo thư mục đầu tiên hoặc nạp bộ từ mẫu.
              </p>
              <button
                type="button"
                onClick={handleLoadSamplesManually}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 text-slate-600 dark:text-slate-300 hover:text-emerald-600 text-xs font-extrabold transition-colors"
              >
                <PackagePlus className="w-3.5 h-3.5" /> Nạp bộ từ mẫu
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {folders.map((folder) => {
                const folderSets = sets.filter((s) => s.folderId === folder.id);
                const isEditingThisFolder = editingFolderId === folder.id;

                return (
                  <div
                    key={folder.id}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1 px-1">
                      {isEditingThisFolder ? (
                        <div className="flex items-center gap-1 flex-1">
                          <input
                            value={editingFolderName}
                            onChange={(e) => setEditingFolderName(e.target.value)}
                            className="flex-1 px-2 py-1 text-xs rounded-lg border border-emerald-500 bg-white dark:bg-slate-900"
                            autoFocus
                          />
                          <button
                            onClick={() => {
                              if (editingFolderName.trim()) renameFolder(folder.id, editingFolderName);
                              setEditingFolderId(null);
                            }}
                            className="p-1 text-emerald-500"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setEditingFolderId(null)} className="p-1 text-slate-400">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 truncate">
                            {folder.icon} {folder.name}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              title="Thêm bộ từ mới"
                              onClick={() => {
                                setAddingSetInFolder(folder.id);
                                setNewSetName('');
                              }}
                              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              title="Đổi tên thư mục"
                              onClick={() => {
                                setEditingFolderId(folder.id);
                                setEditingFolderName(folder.name);
                              }}
                              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              title="Xóa thư mục"
                              onClick={() => {
                                if (window.confirm(`Xóa thư mục "${folder.name}" và toàn bộ từ bên trong?`)) {
                                  deleteFolder(folder.id);
                                }
                              }}
                              className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {addingSetInFolder === folder.id && (
                      <div className="flex gap-1 px-1 pt-1">
                        <input
                          value={newSetName}
                          onChange={(e) => setNewSetName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleCreateSet(folder.id)}
                          placeholder="Tên bộ từ..."
                          className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-emerald-500 bg-white dark:bg-slate-900 outline-none"
                          autoFocus
                        />
                        <button
                          onClick={() => handleCreateSet(folder.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-xs font-extrabold"
                        >
                          Lưu
                        </button>
                        <button
                          onClick={() => setAddingSetInFolder(null)}
                          className="p-1 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="space-y-1">
                      {folderSets.map((vocabSet) => {
                        const count = words.filter((w) => w.setId === vocabSet.id).length;
                        const isActive = activeSetId === vocabSet.id;
                        const isEditingThisSet = editingSetId === vocabSet.id;

                        return (
                          <div
                            key={vocabSet.id}
                            className={`group flex items-center justify-between px-2.5 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                              isActive
                                ? 'bg-emerald-500 text-white font-extrabold shadow-sm'
                                : 'hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold'
                            }`}
                            onClick={() => !isEditingThisSet && setActiveSetId(vocabSet.id)}
                          >
                            {isEditingThisSet ? (
                              <div
                                className="flex items-center gap-1 flex-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  value={editingSetName}
                                  onChange={(e) => setEditingSetName(e.target.value)}
                                  className="flex-1 px-2 py-0.5 text-xs rounded text-slate-900 bg-white border border-emerald-500"
                                  autoFocus
                                />
                                <button
                                  onClick={() => {
                                    if (editingSetName.trim()) renameSet(vocabSet.id, editingSetName);
                                    setEditingSetId(null);
                                  }}
                                  className="p-0.5"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-2 min-w-0">
                                  <Layers className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                  <span className="truncate">{vocabSet.name}</span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                                      isActive
                                        ? 'bg-white/20 text-white'
                                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                    }`}
                                  >
                                    {count}
                                  </span>
                                  <button
                                    title="Đổi tên bộ từ"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingSetId(vocabSet.id);
                                      setEditingSetName(vocabSet.name);
                                    }}
                                    className={`opacity-0 group-hover:opacity-100 p-0.5 rounded ${
                                      isActive ? 'hover:bg-white/20' : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                  <button
                                    title="Xóa bộ từ"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (window.confirm(`Xóa bộ từ "${vocabSet.name}"?`)) {
                                        deleteSet(vocabSet.id);
                                        if (activeSetId === vocabSet.id) setActiveSetId(VIRTUAL_STARRED);
                                      }
                                    }}
                                    className={`opacity-0 group-hover:opacity-100 p-0.5 rounded ${
                                      isActive ? 'hover:bg-white/20' : 'hover:text-rose-500'
                                    }`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                      {folderSets.length === 0 && (
                        <div className="text-[11px] text-slate-400 italic px-2 py-1">
                          Chưa có bộ từ nào. Nhấn + để tạo.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Small optional button to load sample sets anytime */}
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={handleLoadSamplesManually}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  <PackagePlus className="w-3.5 h-3.5" /> Nạp bộ từ mẫu
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT MAIN PANEL */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        {isWorkspaceEmpty ? (
          /* Welcoming Clean-Slate Empty State for Brand-New Accounts */
          <div className="arcade-card p-8 sm:p-10 text-center space-y-6">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-b from-emerald-400 to-teal-600 border-b-4 border-teal-800 text-white flex items-center justify-center shadow-xl">
              <BookOpen className="w-10 h-10" />
            </div>

            <div className="max-w-lg mx-auto space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Không gian học tập riêng tư
              </div>
              <h2 className="text-2xl sm:text-3xl font-black font-display text-slate-900 dark:text-white">
                Chào mừng {currentUser?.displayName || 'bạn'} đến với BeSauce VocabQuest!
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Kho từ vựng của bạn hiện đang trống hoàn toàn. Hãy tạo <strong>Bộ từ đầu tiên</strong> hoặc dán nhanh danh sách từ vựng từ Excel/Quizlet bằng <strong>Nhập hàng loạt</strong> để bắt đầu chinh phục 11 Mini-Games!
              </p>
            </div>

            <form
              onSubmit={(e) => handleQuickCreateFirstSet(e, false)}
              className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={firstSetTitle}
                onChange={(e) => setFirstSetTitle(e.target.value)}
                placeholder="Tên bộ từ đầu tiên (VD: Unit 1, IELTS)..."
                className="flex-1 min-h-[48px] px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold outline-none focus:border-emerald-500"
              />
              <button type="submit" className="btn-tactile-emerald px-5">
                <Plus className="w-4 h-4" /> Tạo bộ từ
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleQuickCreateFirstSet(undefined, true)}
                className="btn-tactile-sky text-sm"
              >
                <Upload className="w-4 h-4" /> Nhập hàng loạt (Excel / Quizlet)
              </button>
              <button
                type="button"
                onClick={handleLoadSamplesManually}
                className="btn-tactile-slate text-sm"
              >
                <PackagePlus className="w-4 h-4 text-emerald-500" /> Nạp bộ từ mẫu
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Header Card */}
            <div className="arcade-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    {isStarredView ? (
                      <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
                    ) : (
                      <BookOpen className="w-6 h-6 text-emerald-500" />
                    )}
                    <h2 className="text-2xl font-black font-display text-slate-900 dark:text-white">
                      {isStarredView ? 'Từ khó hay quên (Starred Words)' : activeSet?.name}
                    </h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {isStarredView
                      ? 'Tất cả các từ bạn đã gắn dấu sao ★ trên toàn hệ thống được tự động gom về đây.'
                      : activeSet?.description || 'Thêm từ mới bên dưới hoặc dùng Smart Bulk Import.'}
                  </p>
                </div>

                {/* Action Buttons & TTS Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 text-xs font-extrabold">
                    <button
                      onClick={() => setTTSConfig({ accent: 'en-US' })}
                      className={`min-h-[36px] px-2.5 rounded-lg transition-all ${
                        ttsConfig.accent === 'en-US'
                          ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      US
                    </button>
                    <button
                      onClick={() => setTTSConfig({ accent: 'en-GB' })}
                      className={`min-h-[36px] px-2.5 rounded-lg transition-all ${
                        ttsConfig.accent === 'en-GB'
                          ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-300 shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      UK
                    </button>
                    <select
                      aria-label="Tốc độ đọc"
                      value={ttsConfig.rate}
                      onChange={(e) => setTTSConfig({ rate: Number(e.target.value) })}
                      className="bg-transparent px-1.5 py-1 text-xs font-extrabold text-slate-600 dark:text-slate-300 outline-none cursor-pointer"
                    >
                      <option value={0.7}>0.7x</option>
                      <option value={1}>1.0x</option>
                      <option value={1.2}>1.2x</option>
                    </select>
                  </div>

                  {!isStarredView && activeSet && (
                    <button
                      onClick={() => setIsBulkOpen(true)}
                      className="btn-tactile-sky text-xs min-h-[44px] px-3.5"
                    >
                      <Upload className="w-4 h-4" /> Nhập hàng loạt
                    </button>
                  )}

                  <button
                    onClick={() =>
                      onLaunchGameWithSet(isStarredView ? ['__VIRTUAL_STARRED__'] : [activeSetId])
                    }
                    className="btn-tactile-emerald text-xs min-h-[44px] px-4"
                  >
                    <Gamepad2 className="w-4 h-4" /> Chơi game bộ này
                  </button>
                </div>
              </div>

              {/* SRS Progress Bar */}
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between text-xs font-bold gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      ● Đã thuộc: {srsStats.mastered}
                    </span>
                    <span className="text-amber-600 dark:text-amber-400">
                      ● Đang nhớ: {srsStats.learning}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      ● Mới học: {srsStats.newCount}
                    </span>
                  </div>
                  <span className="text-slate-600 dark:text-slate-300">
                    Tiến độ thuộc:{' '}
                    <strong>
                      {srsStats.total > 0 ? Math.round((srsStats.mastered / srsStats.total) * 100) : 0}%
                    </strong>
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                  {srsStats.total > 0 && (
                    <>
                      <div
                        className="bg-emerald-500 transition-all duration-500"
                        style={{ width: `${(srsStats.mastered / srsStats.total) * 100}%` }}
                      />
                      <div
                        className="bg-amber-400 transition-all duration-500"
                        style={{ width: `${(srsStats.learning / srsStats.total) * 100}%` }}
                      />
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Single Entry Word Form */}
            {!isStarredView && activeSet && (
              <form onSubmit={handleAddSingleWord} className="arcade-card p-4 sm:p-5 space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-emerald-500" />
                  Thêm từ vựng nhanh vào "{activeSet.name}"
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    required
                    value={english}
                    onChange={(e) => setEnglish(e.target.value)}
                    placeholder="Từ Tiếng Anh * (VD: accomplish)"
                    className="sm:col-span-4 min-h-[44px] px-3.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold focus:border-emerald-500 outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={vietnamese}
                    onChange={(e) => setVietnamese(e.target.value)}
                    placeholder="Nghĩa Tiếng Việt * (VD: hoàn thành)"
                    className="sm:col-span-4 min-h-[44px] px-3.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold focus:border-emerald-500 outline-none"
                  />
                  <select
                    value={partOfSpeech}
                    onChange={(e) => setPartOfSpeech(e.target.value as PartOfSpeech)}
                    className="sm:col-span-2 min-h-[44px] px-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold outline-none focus:border-emerald-500"
                  >
                    <option value="">Từ loại</option>
                    <option value="noun">noun (n)</option>
                    <option value="verb">verb (v)</option>
                    <option value="adj">adj</option>
                    <option value="adv">adv</option>
                    <option value="phrase">phrase</option>
                  </select>
                  <button type="submit" className="sm:col-span-2 btn-tactile-emerald text-sm">
                    + Thêm
                  </button>
                </div>
                <input
                  type="text"
                  value={example}
                  onChange={(e) => setExample(e.target.value)}
                  placeholder="Câu ví dụ minh họa (tùy chọn)..."
                  className="w-full min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:border-emerald-500 outline-none"
                />
              </form>
            )}

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm từ tiếng Anh, nghĩa tiếng Việt..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border-2 border-slate-200 dark:border-slate-800">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['new', 'Mới học'],
                    ['learning', 'Đang nhớ'],
                    ['mastered', 'Đã thuộc'],
                  ] as const
                ).map(([status, label]) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-extrabold transition-all ${
                      statusFilter === status
                        ? 'bg-slate-900 text-white dark:bg-emerald-500'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Words List */}
            {currentSetWords.length === 0 ? (
              <div className="arcade-card border-dashed p-10 text-center space-y-2">
                <h3 className="font-black text-base text-slate-800 dark:text-slate-100">
                  {isStarredView ? 'Chưa có từ nào được gắn sao ★' : 'Chưa có từ vựng nào trong danh sách này'}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {isStarredView
                    ? 'Hãy bấm biểu tượng ngôi sao ★ ở các từ khó nhớ để gom vào đây!'
                    : 'Hãy thêm từ mới bằng biểu mẫu phía trên hoặc nhấn "Nhập hàng loạt".'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {currentSetWords.map((word) => {
                  const status = getWordStatus(word);
                  const badge = STATUS_BADGE[status];
                  const isEditing = editingWordId === word.id;

                  return (
                    <div
                      key={word.id}
                      className="group arcade-card p-4 hover:border-emerald-400 dark:hover:border-emerald-500 transition-all flex flex-col justify-between gap-2.5"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              value={editWordDraft.english}
                              onChange={(e) => setEditWordDraft((d) => ({ ...d, english: e.target.value }))}
                              className="px-2.5 py-1.5 rounded-lg border border-emerald-500 text-sm font-bold bg-slate-50 dark:bg-slate-950"
                            />
                            <input
                              value={editWordDraft.vietnamese}
                              onChange={(e) => setEditWordDraft((d) => ({ ...d, vietnamese: e.target.value }))}
                              className="px-2.5 py-1.5 rounded-lg border border-emerald-500 text-sm bg-slate-50 dark:bg-slate-950"
                            />
                          </div>
                          <div className="flex gap-2">
                            <select
                              value={editWordDraft.partOfSpeech}
                              onChange={(e) =>
                                setEditWordDraft((d) => ({
                                  ...d,
                                  partOfSpeech: e.target.value as PartOfSpeech,
                                }))
                              }
                              className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-slate-50 dark:bg-slate-950"
                            >
                              <option value="">Từ loại</option>
                              <option value="noun">noun</option>
                              <option value="verb">verb</option>
                              <option value="adj">adj</option>
                              <option value="adv">adv</option>
                              <option value="phrase">phrase</option>
                            </select>
                            <input
                              value={editWordDraft.example}
                              onChange={(e) => setEditWordDraft((d) => ({ ...d, example: e.target.value }))}
                              placeholder="Ví dụ..."
                              className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-slate-50 dark:bg-slate-950"
                            />
                          </div>
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => setEditingWordId(null)}
                              className="px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800"
                            >
                              Hủy
                            </button>
                            <button
                              onClick={saveEditWord}
                              className="px-3 py-1 rounded-lg text-xs font-extrabold bg-emerald-500 text-white"
                            >
                              Lưu
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-lg font-black text-slate-900 dark:text-white">
                                  {word.english}
                                </span>
                                {word.partOfSpeech && (
                                  <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-300">
                                    {word.partOfSpeech}
                                  </span>
                                )}
                              </div>
                              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                                {word.vietnamese}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                title={`Phát âm (${ttsConfig.accent})`}
                                onClick={() => speakWord(word.english, ttsConfig)}
                                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-500 hover:text-white transition-colors"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                              <button
                                title={word.isStarred ? 'Bỏ gắn sao' : 'Gắn sao từ khó'}
                                onClick={() => toggleStarWord(word.id)}
                                className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-colors ${
                                  word.isStarred
                                    ? 'bg-amber-400/25 text-amber-500'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-amber-500'
                                }`}
                              >
                                <Star className={`w-4 h-4 ${word.isStarred ? 'fill-amber-400' : ''}`} />
                              </button>
                            </div>
                          </div>

                          {word.example && (
                            <p className="text-xs italic text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 rounded-xl">
                              "{word.example}"
                            </p>
                          )}

                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${badge.className}`}>
                                {badge.label}
                              </span>
                              <span className="text-[11px] text-slate-400 font-semibold">
                                ✓ {word.correctCount} • ✗ {word.wrongCount}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => startEditWord(word)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => deleteWord(word.id)}
                                className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bulk Import Modal */}
      {activeSet && (
        <BulkImportModal
          isOpen={isBulkOpen}
          setId={activeSet.id}
          setName={activeSet.name}
          onClose={() => setIsBulkOpen(false)}
          onImported={(count) => showToast(`Đã nhập thành công ${count} từ vựng!`)}
        />
      )}
    </div>
  );
};
