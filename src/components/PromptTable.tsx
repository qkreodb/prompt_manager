import type { PromptTemplate } from "../types";

export type SortKey = "title" | "category" | "updatedAt" | "usageCount";
export type SortDirection = "asc" | "desc";

interface PromptTableProps {
  prompts: PromptTemplate[];
  totalCount: number;
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSort: (key: SortKey) => void;
  onRowClick: (prompt: PromptTemplate) => void;
  onUse: (prompt: PromptTemplate) => void;
  onToggleFavorite: (id: string) => void;
  onTagClick: (tag: string) => void;
}

const HEADERS: Array<{ key: SortKey | null; label: string; className?: string }> = [
  { key: null, label: "", className: "w-10" },
  { key: "title", label: "제목" },
  { key: "category", label: "카테고리", className: "w-28" },
  { key: null, label: "태그" },
  { key: "usageCount", label: "사용", className: "w-16 text-right" },
  { key: "updatedAt", label: "수정일", className: "w-28" },
  { key: null, label: "", className: "w-20" },
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export default function PromptTable({
  prompts,
  totalCount,
  sortKey,
  sortDirection,
  onSort,
  onRowClick,
  onUse,
  onToggleFavorite,
  onTagClick,
}: PromptTableProps) {
  if (prompts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center dark:border-slate-600">
        <p className="text-slate-500 dark:text-slate-400">
          {totalCount === 0
            ? "아직 프롬프트가 없습니다. \"새 프롬프트\" 버튼으로 첫 템플릿을 만들어보세요."
            : "검색/필터 조건에 맞는 프롬프트가 없습니다."}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm dark:border-slate-700">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
            {HEADERS.map((h, i) => (
              <th key={i} className={`px-4 py-3 font-medium ${h.className ?? ""}`}>
                {h.key ? (
                  <button
                    type="button"
                    onClick={() => onSort(h.key!)}
                    className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    {h.label}
                    {sortKey === h.key && <span>{sortDirection === "asc" ? "▲" : "▼"}</span>}
                  </button>
                ) : (
                  h.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
          {prompts.map((p) => (
            <tr
              key={p.id}
              onClick={() => onRowClick(p)}
              className="cursor-pointer bg-white transition-colors hover:bg-indigo-50/60 dark:bg-slate-800 dark:hover:bg-slate-700/60"
            >
              <td className="px-4 py-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(p.id);
                  }}
                  className={`text-lg leading-none ${
                    p.isFavorite
                      ? "text-amber-400"
                      : "text-slate-300 hover:text-amber-300 dark:text-slate-600"
                  }`}
                  aria-label={p.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
                >
                  {p.isFavorite ? "★" : "☆"}
                </button>
              </td>
              <td className="max-w-[240px] px-4 py-3">
                <div className="truncate font-medium text-slate-900 dark:text-slate-100">{p.title}</div>
                <div className="truncate text-xs text-slate-400 dark:text-slate-500">{p.content}</div>
              </td>
              <td className="px-4 py-3">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                  {p.category}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {p.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTagClick(tag);
                      }}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                {p.usageCount}
              </td>
              <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{formatDate(p.updatedAt)}</td>
              <td className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUse(p);
                  }}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  사용
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
