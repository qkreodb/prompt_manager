# 프롬프트 템플릿 매니저

자주 쓰는 클로드 프롬프트를 저장하고, `{{변수}}`만 바꿔서 클릭 한 번으로 복사하는 개인용 도구.
설계 문서: [prompt_manager_system_design.md](./prompt_manager_system_design.md)

## 실행

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 타입 체크 + 프로덕션 빌드 (dist/)
```

## 기술 스택

- React 19 + TypeScript + Vite
- Tailwind CSS v4 (`@tailwindcss/vite` 플러그인, 클래스 기반 다크모드)
- 저장소: localStorage (key: `prompt-templates`), 외부 상태관리 라이브러리 없음

## 구조

```
src/
  types.ts                      # PromptTemplate / PromptDraft 타입
  lib/storage.ts                # localStorage CRUD, 변수 추출/치환, JSON import/export, 시드
  App.tsx                       # 상태 관리, 검색(디바운스)/필터/정렬, 모달 오케스트레이션
  components/
    PromptTable.tsx             # 테이블 뷰 (정렬 헤더, 태그 칩 필터, 즐겨찾기 별)
    PromptFormModal.tsx         # 생성/수정 공용 모달 (실시간 변수 감지, 2단계 삭제)
    UsePromptModal.tsx          # 변수 입력 → 실시간 미리보기 → 클립보드 복사
    Modal.tsx / Toast.tsx       # 공용 UI
```

## 기능

- 프롬프트 CRUD + 카테고리/태그 분류 (새 카테고리 인라인 추가)
- `{{변수명}}` 자동 추출(`/\{\{(\w+)\}\}/g`) → 사용 모달에서 입력 폼 동적 생성
- 미입력 변수는 `{{name}}` 그대로 두고 채워진 것만 치환해서 복사
- 제목/본문 검색(250ms 디바운스), 카테고리·태그·즐겨찾기 필터, 컬럼 정렬(제목/카테고리/사용횟수/수정일)
- 복사 성공 시 usageCount 증가, clipboard API 실패 시 수동 복사용 textarea 폴백
- JSON 내보내기/가져오기(병합·교체 선택, 형식 검증 후 거부 메시지)
- 다크모드 토글(localStorage `prompt-manager-theme`에 저장)
- 첫 실행 시 예시 프롬프트 3개 시드 (모두 삭제해도 다시 생기지 않음 — 키 존재 여부로 판단)
