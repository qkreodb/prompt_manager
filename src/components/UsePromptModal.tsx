import { useMemo, useState } from "react";
import type { PromptTemplate } from "../types";
import { substituteVariables } from "../lib/storage";
import Modal from "./Modal";

interface UsePromptModalProps {
  prompt: PromptTemplate;
  /** 클립보드 복사 성공 시 호출 — usageCount 증가 + 토스트 표시 */
  onCopied: (id: string) => void;
  onClose: () => void;
}

export default function UsePromptModal({ prompt, onCopied, onClose }: UsePromptModalProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [clipboardFailed, setClipboardFailed] = useState(false);

  const preview = useMemo(
    () => substituteVariables(prompt.content, values),
    [prompt.content, values],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(preview);
      onCopied(prompt.id);
    } catch {
      // clipboard API를 못 쓰는 환경(권한 거부 등) — 직접 복사할 수 있게 전환
      setClipboardFailed(true);
    }
  };

  return (
    <Modal title={`사용: ${prompt.title}`} onClose={onClose}>
      <div className="space-y-5">
        {prompt.variables.length > 0 ? (
          <div className="space-y-3">
            {prompt.variables.map((name) => (
              <div key={name}>
                <label
                  className="mb-1 block font-mono text-xs font-medium text-emerald-700 dark:text-emerald-300"
                  htmlFor={`var-${name}`}
                >
                  {`{{${name}}}`}
                </label>
                <textarea
                  id={`var-${name}`}
                  rows={name === prompt.variables[0] ? 2 : 1}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  value={values[name] ?? ""}
                  onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                  placeholder={`${name} 값 입력`}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            이 프롬프트에는 변수가 없습니다. 바로 복사할 수 있어요.
          </p>
        )}

        <div>
          <div className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">미리보기</div>
          {clipboardFailed ? (
            <>
              <p className="mb-2 text-xs text-red-600 dark:text-red-400">
                자동 복사에 실패했습니다. 아래 텍스트를 직접 선택해 복사해주세요. (Ctrl+C)
              </p>
              <textarea
                readOnly
                className="min-h-40 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-[13px] leading-relaxed text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                value={preview}
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
              />
            </>
          ) : (
            <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-[13px] leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              {preview}
            </pre>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            클립보드에 복사
          </button>
        </div>
      </div>
    </Modal>
  );
}
