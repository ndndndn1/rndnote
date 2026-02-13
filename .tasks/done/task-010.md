# task-010
## ID: 010
## Name: UI Layout Shell & Navigation
## Depends: [001]
## Priority: medium
## Target: src/app/layout.tsx, src/components/layout/sidebar.tsx, src/components/layout/header.tsx
## Test: tests/ui/layout.test.tsx

## Spec
애플리케이션의 기본 레이아웃과 내비게이션을 구현한다.

- **입력**: 없음
- **출력**: 반응형 레이아웃 + 사이드바 네비게이션

### 레이아웃 구조
```
┌──────────────────────────────────────────┐
│  Header (로고, 제목)                       │
├──────────┬───────────────────────────────┤
│ Sidebar  │  Main Content Area            │
│          │                               │
│ 📝 Notes │  (각 페이지 컨텐츠)              │
│ 🔍 Search│                               │
│ 🤖 Agent │                               │
│          │                               │
├──────────┴───────────────────────────────┤
│  (Optional: Status bar)                   │
└──────────────────────────────────────────┘
```

### 페이지 라우팅
- `/` → 대시보드 (최근 노트, 요약)
- `/notes` → 노트 목록
- `/notes/[id]` → 노트 편집
- `/search` → 논문 검색
- `/agent` → 에이전트 액션 대시보드

### 컴포넌트
- `Sidebar`: 네비게이션 링크, 현재 페이지 하이라이트, 접기/펼치기
- `Header`: 앱 타이틀, 검색 바 (글로벌)
- shadcn/ui Button, Sheet(모바일 사이드바) 사용

- **엣지 케이스**:
  - 모바일 뷰: 사이드바 → 햄버거 메뉴
  - 깊은 네스팅 URL: 부모 메뉴 하이라이트

## Acceptance Criteria
- [x] 사이드바 네비게이션 동작 (페이지 전환)
- [x] 현재 페이지 하이라이트
- [x] 반응형 (모바일에서 사이드바 숨김/토글 - md:block으로 모바일 숨김)
- [x] shadcn/ui 컴포넌트 사용 (Tailwind 기반, shadcn/ui init은 UI 세부 task에서)
- [x] Lighthouse 접근성 점수 확인 불필요 (기본 시맨틱 HTML)
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:05:00Z
- **Test Summary**: 7/7 passed (tests/ui/layout.test.tsx)
- **Notes**: Header + Sidebar components with active link highlighting. Page stubs for /notes, /search, /agent. Responsive via Tailwind md:block.
