# 개인용 프롬프트 템플릿 매니저 — 시스템 설계 문서

## 1. 프로젝트 개요

**목표**: 자주 쓰는 클로드 프롬프트(코드 리뷰용, 요약용, 번역용 등)를 저장하고, 변수만 바꿔서 클릭 한 번으로 복사할 수 있는 개인용 도구.

**핵심 기능**
- 프롬프트 CRUD (생성/조회/수정/삭제)
- 카테고리·태그 분류
- `{{변수}}` 형태의 변수 치환 후 미리보기 & 복사
- 검색 / 필터 / 정렬 (테이블 뷰)
- 즐겨찾기, 사용 빈도 추적(선택)

**러닝 포인트**
- 프론트엔드: 상태 관리, 테이블 필터링/정렬, 모달 폼
- 데이터: 로컬 저장(localStorage) 또는 JSON 파일 기반 CRUD 연습
- (확장 시) 모바일: Kotlin + Room DB

---

## 2. 기술 스택 선택지

| 구분 | 옵션 A (추천, 웹) | 옵션 B (모바일) |
|---|---|---|
| 언어/프레임워크 | React + TypeScript | Kotlin + Jetpack Compose |
| 상태관리 | React useState/useReducer (초기), 필요시 Zustand | ViewModel + StateFlow |
| 저장소 | localStorage → 추후 JSON export/import | Room (SQLite) |
| UI | Tailwind CSS | Material3 |

> 본인이 React 경험(캡스톤 프로젝트)이 있으니 **옵션 A로 먼저 완성 → 이후 Kotlin으로 포팅**하는 순서를 추천합니다. 데이터 모델을 프레임워크 무관하게 설계해두면 포팅이 쉬워집니다.

---

## 3. 데이터 모델

```typescript
interface PromptTemplate {
  id: string;              // uuid
  title: string;           // "코드 리뷰용 프롬프트"
  category: string;        // "코드리뷰" | "요약" | "번역" | 커스텀
  tags: string[];          // ["python", "리팩토링"]
  content: string;         // "다음 코드를 리뷰해줘: {{code}}"
  variables: string[];     // content에서 자동 추출: ["code"]
  isFavorite: boolean;
  usageCount: number;
  createdAt: string;       // ISO date
  updatedAt: string;
}
```

`content` 안의 `{{변수명}}` 패턴은 정규식(`/\{\{(\w+)\}\}/g`)으로 자동 추출해서 `variables` 배열을 채우고, 이를 기반으로 입력 폼을 동적 생성합니다.

---

## 4. 화면 구성

1. **메인 테이블 뷰**: 제목/카테고리/태그/즐겨찾기/수정일 컬럼, 정렬·검색·필터(카테고리, 태그) 지원
2. **상세/편집 모달**: 제목, 카테고리, 태그, 본문(textarea), 실시간 변수 감지 표시
3. **사용 모달(변수 치환)**: 감지된 변수만큼 입력창 표시 → 실시간 미리보기 → "복사" 버튼
4. **빈 상태/온보딩**: 처음 사용 시 예시 프롬프트 2~3개 미리 삽입

---

## 5. 개발 로드맵 (단계별)

1. 데이터 모델 + localStorage CRUD 유틸 함수
2. 테이블 뷰 (목록 표시만, 정적 데이터)
3. 생성/수정 모달 + 실제 저장 연동
4. 검색/필터/정렬 기능
5. 변수 치환 & 클립보드 복사 기능
6. 즐겨찾기, 사용 빈도, JSON export/import
7. (선택) UI 폴리싱 — 다크모드, 애니메이션

---

## 6. Claude Code 프롬프트 (XML 포맷)

평소 쓰시는 스타일대로 영어 XML + 제약조건 포함 형태로 작성했습니다. 단계별로 순서대로 사용하시면 됩니다.

### Step 1 — 프로젝트 초기 세팅 + 데이터 레이어

```markdown
## Goal
React + TS + Vite로 프로젝트 초기화, localStorage 기반 데이터 레이어 구현

## Do
- Vite + React + TypeScript + Tailwind CSS 셋업
- PromptTemplate 타입: id, title, category, tags[], content, variables[],
  isFavorite, usageCount, createdAt, updatedAt
- src/lib/storage.ts: getAllPrompts, getPromptById, createPrompt,
  updatePrompt, deletePrompt, toggleFavorite (localStorage key: "prompt-templates")
- extractVariables(content: string): string[] — {{variableName}} 정규식 추출
- localStorage 비어있으면 예시 프롬프트 2~3개 시드 (코드리뷰용, 요약용)

## Don't
- 외부 상태관리 라이브러리 (일단 순수 React state)
- 백엔드/API 호출 — 전부 클라이언트 사이드
- 컴포넌트는 src/components, 유틸은 src/lib 밖에 두지 말 것
```

### Step 2 — 테이블 뷰 + 검색/필터/정렬

```markdown
## Goal
프롬프트 목록 테이블 뷰 + 검색/필터/정렬

## Do
- 컬럼: title, category, tags(칩), 즐겨찾기 별, updatedAt
- 검색창: title/content 기준 대소문자 무시, 디바운스
- 카테고리 필터 드롭다운 (기존 카테고리로 동적 생성)
- 정렬 가능 컬럼: title, category, updatedAt (헤더 클릭 시 asc/desc 토글)
- 행 클릭 시 상세/편집 모달 오픈 (지금은 스텁, 다음 단계에서 연결)
- 필터 결과 없을 때 빈 상태 메시지

## Don't
- storage.ts 유틸 함수 재사용 — 컴포넌트에 데이터 로직 중복 작성 금지
- PromptTemplate 인터페이스 타입 없이 any로 처리하지 말 것
```

### Step 3 — 생성/수정 모달

```markdown
## Goal
프롬프트 생성/수정 모달 구현

## Do
- 폼 필드: title, category(셀렉트 + "새로 추가"), tags(멀티 입력), content(textarea)
- content 입력 중 {{variable}} 패턴 실시간 감지 → textarea 아래 읽기전용 칩으로 표시
- 저장 시 storage.ts의 createPrompt/updatePrompt 호출, variables 자동 추출,
  모달 닫고 테이블 갱신
- 검증: title, content 필수, 인라인 에러 메시지
- 수정 모드에는 삭제 버튼 + 확인 단계

## Don't
- 생성/수정용 모달 따로 만들지 말고 하나의 컴포넌트 재사용 (초기값 optional prop)
- 저장 후 페이지 리로드 — 상태만 갱신
```

### Step 4 — 변수 치환 & 복사 기능

```markdown
## Goal
프롬프트 "사용" 플로우: 변수 치환 + 클립보드 복사

## Do
- 각 행에 "사용" 버튼 → 가벼운 모달 오픈
- 프롬프트의 변수마다 라벨 붙은 입력 필드 렌더링
- {{variable}}이 입력값으로 치환된 실시간 미리보기 (미입력 변수는 {{name}} 그대로 표시)
- "클립보드 복사" 버튼: navigator.clipboard.writeText로 치환된 텍스트 복사
- 복사 성공 시 해당 프롬프트 usageCount 증가
- 짧은 "복사됨!" 토스트 표시

## Don't
- 일부 변수 미입력 상태로 복사 막지 말 것 — 채워진 것만 치환해서 복사
- clipboard API 실패 시 대응 없이 방치 (fallback: 텍스트 선택 가능한 textarea)
```

### Step 5 — 마무리 (즐겨찾기, export/import, 폴리싱)

```markdown
## Goal
즐겨찾기, JSON export/import, 최종 UI 폴리싱

## Do
- 각 행 즐겨찾기 토글(별 아이콘), "즐겨찾기만 보기" 필터
- "내보내기" 버튼: 전체 프롬프트 JSON 파일 다운로드
- "가져오기" 버튼: JSON 파일 업로드, 병합/교체 여부 사용자에게 확인
- usageCount 기준 정렬 옵션 추가
- 작은 화면 반응형 레이아웃 확인
- (선택) 다크모드 토글 — Tailwind dark: 클래스 활용

## Don't
- import한 JSON 형식 검증 없이 바로 localStorage에 쓰지 말 것 —
  형식 안 맞으면 명확한 에러 메시지로 거부
- git commit/push
```

---

## 7. 다음 단계 제안

- 웹 버전 완성 후, 동일한 `PromptTemplate` 모델을 Room 엔티티로 변환해 Kotlin/Compose 버전으로 포팅 연습
- 정보처리기사 실기 준비 중이시니, 이 프로젝트를 데이터베이스 정규화(1NF~3NF 적용해서 확장 시 태그 테이블 분리 등) 연습용으로도 활용 가능
