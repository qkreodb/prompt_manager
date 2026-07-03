import { useEffect, useMemo, useRef, useState } from "react";
import type { PromptDraft, PromptTemplate } from "./types";
import {
  createPrompt,
  deletePrompt,
  exportPromptsAsJson,
  getAllPrompts,
  importPromptsFromJson,
  incrementUsage,
  toggleFavorite,
  updatePrompt,
  type ImportMode,
} from "./lib/storage";
import PromptTable, { type SortDirection, type SortKey } from "./components/PromptTable";
import PromptFormModal from "./components/PromptFormModal";
import UsePromptModal from "./components/UsePromptModal";
import Modal from "./components/Modal";
import Toast, { type ToastState } from "./components/Toast";

const THEME_KEY = "prompt-manager-theme";

export default function App() {
  const [prompts, setPrompts] = useState<PromptTemplate[]>(() => getAllPrompts());

  // 검색(디바운스) / 필터 / 정렬
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("updatedAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  // 모달
  const [formModal, setFormModal] = useState<{ open: boolean; prompt: PromptTemplate | null }>({
    open: false,
    prompt: null,
  });
  const [usePromptTarget, setUsePromptTarget] = useState<PromptTemplate | null>(null);
  const [pendingImport, setPendingImport] = useState<{ raw: string; error?: string } | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(THEME_KEY) === "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchInput), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const showToast = (message: string, tone: ToastState["tone"] = "success") => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 2000);
  };

  const refresh = () => setPrompts(getAllPrompts());

  const categories = useMemo(
    () => [...new Set(prompts.map((p) => p.category))].sort((a, b) => a.localeCompare(b, "ko")),
    [prompts],
  );

  const visiblePrompts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = prompts.filter((p) => {
      if (favoritesOnly && !p.isFavorite) return false;
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (tagFilter && !p.tags.includes(tagFilter)) return false;
      if (query) {
        const haystack = `${p.title}\n${p.content}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const direction = sortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "title":
          return a.title.localeCompare(b.title, "ko") * direction;
        case "category":
          return a.category.localeCompare(b.category, "ko") * direction;
        case "usageCount":
          return (a.usageCount - b.usageCount) * direction;
        case "updatedAt":
          return a.updatedAt.localeCompare(b.updatedAt) * direction;
      }
    });
  }, [prompts, searchQuery, categoryFilter, tagFilter, favoritesOnly, sortKey, sortDirection]);

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDirection(key === "updatedAt" || key === "usageCount" ? "desc" : "asc");
    }
  };

  const handleSave = (draft: PromptDraft) => {
    if (formModal.prompt) {
      updatePrompt(formModal.prompt.id, draft);
      showToast("저장되었습니다.");
    } else {
      createPrompt(draft);
      showToast("프롬프트가 생성되었습니다.");
    }
    setFormModal({ open: false, prompt: null });
    refresh();
  };

  const handleDelete = (id: string) => {
    deletePrompt(id);
    setFormModal({ open: false, prompt: null });
    refresh();
    showToast("삭제되었습니다.");
  };

  const handleCopied = (id: string) => {
    incrementUsage(id);
    refresh();
    showToast("복사됨! 📋");
  };

  const handleExport = () => {
    const blob = new Blob([exportPromptsAsJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `prompt-templates-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("JSON 파일로 내보냈습니다.");
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPendingImport({ raw: String(reader.result) });
    reader.readAsText(file);
  };

  const handleImport = (mode: ImportMode) => {
    if (!pendingImport) return;
    try {
      const count = importPromptsFromJson(pendingImport.raw, mode);
      setPendingImport(null);
      refresh();
      showToast(`${count}개 프롬프트를 가져왔습니다.`);
    } catch (e) {
      setPendingImport({ ...pendingImport, error: e instanceof Error ? e.message : "알 수 없는 오류" });
    }
  };

  const toolbarButtonClass =
    "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">프롬프트 템플릿 매니저</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              자주 쓰는 프롬프트를 저장하고, 변수만 바꿔 바로 복사하세요.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className={toolbarButtonClass}
              aria-label="다크모드 토글"
            >
              {darkMode ? "☀️ 라이트" : "🌙 다크"}
            </button>
            <button type="button" onClick={handleExport} className={toolbarButtonClass}>
              내보내기
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={toolbarButtonClass}
            >
              가져오기
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                handleFileSelected(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => setFormModal({ open: true, prompt: null })}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
            >
              + 새 프롬프트
            </button>
          </div>
        </header>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="제목·본문 검색…"
            className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
          >
            <option value="">전체 카테고리</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium ${
              favoritesOnly
                ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/50 dark:bg-amber-900/30 dark:text-amber-300"
                : "border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            ★ 즐겨찾기만
          </button>
          {tagFilter && (
            <button
              type="button"
              onClick={() => setTagFilter("")}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              #{tagFilter} <span aria-hidden>✕</span>
            </button>
          )}
          <span className="ml-auto text-sm text-slate-400 dark:text-slate-500">
            {visiblePrompts.length} / {prompts.length}개
          </span>
        </div>

        <PromptTable
          prompts={visiblePrompts}
          totalCount={prompts.length}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleSort}
          onRowClick={(p) => setFormModal({ open: true, prompt: p })}
          onUse={setUsePromptTarget}
          onToggleFavorite={(id) => {
            toggleFavorite(id);
            refresh();
          }}
          onTagClick={setTagFilter}
        />
      </div>

      {formModal.open && (
        <PromptFormModal
          initial={formModal.prompt}
          categories={categories}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setFormModal({ open: false, prompt: null })}
        />
      )}

      {usePromptTarget && (
        <UsePromptModal
          prompt={usePromptTarget}
          onCopied={handleCopied}
          onClose={() => setUsePromptTarget(null)}
        />
      )}

      {pendingImport && (
        <Modal title="프롬프트 가져오기" onClose={() => setPendingImport(null)} widthClass="max-w-md">
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              기존 프롬프트와 어떻게 합칠까요?
            </p>
            {pendingImport.error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                {pendingImport.error}
              </p>
            )}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleImport("merge")}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                병합 — 같은 ID는 덮어쓰고 새 항목은 추가
              </button>
              <button
                type="button"
                onClick={() => handleImport("replace")}
                className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-500/50 dark:text-red-400 dark:hover:bg-red-900/30"
              >
                전체 교체 — 기존 프롬프트를 모두 삭제하고 교체
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
              >
                취소
              </button>
            </div>
          </div>
        </Modal>
      )}

      <Toast toast={toast} />
    </div>
  );
}
