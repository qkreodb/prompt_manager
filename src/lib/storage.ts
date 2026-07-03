import type { PromptDraft, PromptTemplate } from "../types";

const STORAGE_KEY = "prompt-templates";

const VARIABLE_PATTERN = /\{\{(\w+)\}\}/g;

/** content 안의 {{variableName}} 패턴을 중복 없이 순서대로 추출 */
export function extractVariables(content: string): string[] {
  const names: string[] = [];
  for (const match of content.matchAll(VARIABLE_PATTERN)) {
    if (!names.includes(match[1])) names.push(match[1]);
  }
  return names;
}

/** 입력된 값이 있는 변수만 치환하고, 비어 있는 변수는 {{name}} 그대로 남긴다 */
export function substituteVariables(
  content: string,
  values: Record<string, string>,
): string {
  return content.replace(VARIABLE_PATTERN, (raw, name: string) => {
    const value = values[name];
    return value ? value : raw;
  });
}

function loadAll(): PromptTemplate[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    const seeded = createSeedPrompts();
    saveAll(seeded);
    return seeded;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PromptTemplate[]) : [];
  } catch {
    return [];
  }
}

function saveAll(prompts: PromptTemplate[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prompts));
}

export function getAllPrompts(): PromptTemplate[] {
  return loadAll();
}

export function getPromptById(id: string): PromptTemplate | undefined {
  return loadAll().find((p) => p.id === id);
}

export function createPrompt(draft: PromptDraft): PromptTemplate {
  const now = new Date().toISOString();
  const prompt: PromptTemplate = {
    id: crypto.randomUUID(),
    title: draft.title,
    category: draft.category,
    tags: draft.tags,
    content: draft.content,
    variables: extractVariables(draft.content),
    isFavorite: false,
    usageCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  saveAll([...loadAll(), prompt]);
  return prompt;
}

export function updatePrompt(
  id: string,
  patch: Partial<PromptDraft> & Partial<Pick<PromptTemplate, "isFavorite" | "usageCount">>,
): PromptTemplate | undefined {
  const prompts = loadAll();
  const index = prompts.findIndex((p) => p.id === id);
  if (index === -1) return undefined;

  const updated: PromptTemplate = {
    ...prompts[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if (patch.content !== undefined) {
    updated.variables = extractVariables(patch.content);
  }
  prompts[index] = updated;
  saveAll(prompts);
  return updated;
}

export function deletePrompt(id: string): void {
  saveAll(loadAll().filter((p) => p.id !== id));
}

export function toggleFavorite(id: string): PromptTemplate | undefined {
  const prompts = loadAll();
  const index = prompts.findIndex((p) => p.id === id);
  if (index === -1) return undefined;
  // 즐겨찾기 토글은 내용 수정이 아니므로 updatedAt을 건드리지 않는다
  prompts[index] = { ...prompts[index], isFavorite: !prompts[index].isFavorite };
  saveAll(prompts);
  return prompts[index];
}

export function incrementUsage(id: string): void {
  const prompts = loadAll();
  const index = prompts.findIndex((p) => p.id === id);
  if (index === -1) return;
  prompts[index] = { ...prompts[index], usageCount: prompts[index].usageCount + 1 };
  saveAll(prompts);
}

export function exportPromptsAsJson(): string {
  return JSON.stringify(loadAll(), null, 2);
}

export type ImportMode = "merge" | "replace";

/**
 * JSON 문자열을 검증 후 가져온다. 형식이 맞지 않으면 한국어 메시지와 함께 throw.
 * merge: 같은 id는 덮어쓰고 새 항목은 추가 / replace: 전체 교체
 * @returns 가져온 프롬프트 개수
 */
export function importPromptsFromJson(raw: string, mode: ImportMode): number {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("JSON 파일을 해석할 수 없습니다. 올바른 JSON 형식인지 확인해주세요.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("최상위가 배열인 JSON이어야 합니다. (내보내기로 생성된 파일을 사용해주세요)");
  }

  const imported: PromptTemplate[] = parsed.map((item, i) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`${i + 1}번째 항목이 객체가 아닙니다.`);
    }
    const record = item as Record<string, unknown>;
    if (typeof record.title !== "string" || typeof record.content !== "string") {
      throw new Error(`${i + 1}번째 항목에 title/content 문자열 필드가 없습니다.`);
    }
    const now = new Date().toISOString();
    return {
      id: typeof record.id === "string" && record.id ? record.id : crypto.randomUUID(),
      title: record.title,
      category: typeof record.category === "string" && record.category ? record.category : "기타",
      tags: Array.isArray(record.tags)
        ? record.tags.filter((t): t is string => typeof t === "string")
        : [],
      content: record.content,
      variables: extractVariables(record.content),
      isFavorite: record.isFavorite === true,
      usageCount:
        typeof record.usageCount === "number" && record.usageCount >= 0
          ? Math.floor(record.usageCount)
          : 0,
      createdAt: typeof record.createdAt === "string" ? record.createdAt : now,
      updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : now,
    };
  });

  if (mode === "replace") {
    saveAll(imported);
  } else {
    const existing = loadAll();
    const merged = [...existing];
    for (const item of imported) {
      const index = merged.findIndex((p) => p.id === item.id);
      if (index === -1) merged.push(item);
      else merged[index] = item;
    }
    saveAll(merged);
  }
  return imported.length;
}

function createSeedPrompts(): PromptTemplate[] {
  const now = new Date().toISOString();
  const seeds: Array<Omit<PromptTemplate, "id" | "variables" | "isFavorite" | "usageCount" | "createdAt" | "updatedAt">> = [
    {
      title: "코드 리뷰 요청",
      category: "코드리뷰",
      tags: ["개발", "리팩토링"],
      content:
        "다음 {{language}} 코드를 리뷰해줘.\n\n- 버그나 엣지 케이스 위주로 지적\n- 리팩토링 제안은 코드 예시와 함께\n\n```\n{{code}}\n```",
    },
    {
      title: "긴 글 요약",
      category: "요약",
      tags: ["문서"],
      content:
        "다음 글을 {{length}}줄 이내로 요약해줘. 핵심 논점과 결론을 빠뜨리지 말 것.\n\n{{text}}",
    },
    {
      title: "한↔영 번역",
      category: "번역",
      tags: ["영어"],
      content:
        "다음 텍스트를 {{targetLanguage}}로 자연스럽게 번역해줘. 직역보다 의미 전달을 우선할 것.\n\n{{text}}",
    },
  ];
  return seeds.map((seed) => ({
    ...seed,
    id: crypto.randomUUID(),
    variables: extractVariables(seed.content),
    isFavorite: false,
    usageCount: 0,
    createdAt: now,
    updatedAt: now,
  }));
}
