export interface PromptTemplate {
  id: string;
  title: string;
  category: string;
  tags: string[];
  content: string;
  variables: string[];
  isFavorite: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

/** 생성/수정 폼에서 사용자가 입력하는 필드만 모은 타입 */
export type PromptDraft = Pick<
  PromptTemplate,
  "title" | "category" | "tags" | "content"
>;
