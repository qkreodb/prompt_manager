import { useMemo, useState } from "react";
import type { PromptDraft, PromptTemplate } from "../types";
import { extractVariables } from "../lib/storage";
import Modal from "./Modal";

const NEW_CATEGORY = "__new__";

interface PromptFormModalProps {
  /** 있으면 수정 모드, 없으면 생성 모드 */
  initial?: PromptTemplate | null;
  categories: string[];
  onSave: (draft: PromptDraft) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export default function PromptFormModal({
  initial,
  categories,
  onSave,
  onDelete,
  onClose,
}: PromptFormModalProps) {
  const isEdit = !!initial;

  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [categorySelect, setCategorySelect] = useState(() => {
    if (initial && categories.includes(initial.category)) return initial.category;
    if (initial) return NEW_CATEGORY;
    return categories[0] ?? NEW_CATEGORY;
  });
  const [newCategory, setNewCategory] = useState(
    initial && !categories.includes(initial.category) ? initial.category : "",
  );
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const [errors, setErrors] = useState<{ title?: string; content?: string; category?: string }>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const detectedVariables = useMemo(() => extractVariables(content), [content]);

  const addTag = () => {
    const tag = tagDraft.trim().replace(/^#/, "");
    if (tag && !tags.includes(tag)) setTags([...tags, tag]);
    setTagDraft("");
  };

  const handleSubmit = () => {
    const nextErrors: typeof errors = {};
    if (!title.trim()) nextErrors.title = "제목을 입력해주세요.";
    if (!content.trim()) nextErrors.content = "프롬프트 본문을 입력해주세요.";
    const category =
      categorySelect === NEW_CATEGORY ? newCategory.trim() : categorySelect;
    if (!category) nextErrors.category = "카테고리 이름을 입력해주세요.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({ title: title.trim(), category, tags, content });
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100";
  const labelClass = "mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300";
  const errorClass = "mt-1 text-xs text-red-600 dark:text-red-400";

  return (
    <Modal title={isEdit ? "프롬프트 수정" : "새 프롬프트"} onClose={onClose}>
      <div className="space-y-5">
        <div>
          <label className={labelClass} htmlFor="prompt-title">제목 *</label>
          <input
            id="prompt-title"
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 코드 리뷰 요청"
            autoFocus
          />
          {errors.title && <p className={errorClass}>{errors.title}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="prompt-category">카테고리</label>
            <select
              id="prompt-category"
              className={inputClass}
              value={categorySelect}
              onChange={(e) => setCategorySelect(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value={NEW_CATEGORY}>+ 새 카테고리</option>
            </select>
            {categorySelect === NEW_CATEGORY && (
              <input
                className={`${inputClass} mt-2`}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="새 카테고리 이름"
              />
            )}
            {errors.category && <p className={errorClass}>{errors.category}</p>}
          </div>

          <div>
            <label className={labelClass} htmlFor="prompt-tags">태그</label>
            <input
              id="prompt-tags"
              className={inputClass}
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }}
              onBlur={addTag}
              placeholder="입력 후 Enter (쉼표로도 구분)"
            />
            {tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => setTags(tags.filter((t) => t !== tag))}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      aria-label={`${tag} 태그 삭제`}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="prompt-content">
            본문 * <span className="font-normal text-slate-400">— {"{{변수명}}"} 형태로 변수를 넣을 수 있어요</span>
          </label>
          <textarea
            id="prompt-content"
            className={`${inputClass} min-h-40 font-mono text-[13px] leading-relaxed`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={"다음 코드를 리뷰해줘:\n\n{{code}}"}
          />
          {errors.content && <p className={errorClass}>{errors.content}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 dark:text-slate-400">감지된 변수:</span>
            {detectedVariables.length === 0 ? (
              <span className="text-xs text-slate-400 dark:text-slate-500">없음</span>
            ) : (
              detectedVariables.map((v) => (
                <span
                  key={v}
                  className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                >
                  {`{{${v}}}`}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-700">
          <div>
            {isEdit &&
              (confirmingDelete ? (
                <span className="flex items-center gap-2 text-sm">
                  <span className="text-red-600 dark:text-red-400">정말 삭제할까요?</span>
                  <button
                    type="button"
                    onClick={() => onDelete(initial!.id)}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    삭제 확인
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    취소
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                >
                  삭제
                </button>
              ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              {isEdit ? "저장" : "만들기"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
