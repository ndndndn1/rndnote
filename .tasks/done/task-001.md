# task-001
## ID: 001
## Name: Project Scaffolding (Next.js + TypeScript + Tailwind)
## Depends: []
## Priority: high
## Target: package.json, tsconfig.json, next.config.ts, tailwind.config.ts, src/app/layout.tsx, src/app/page.tsx
## Test: tests/setup.test.ts

## Spec
Next.js 14 프로젝트를 App Router 기반으로 초기화한다.

- **입력**: 없음 (초기 스캐폴딩)
- **출력**: 실행 가능한 Next.js 프로젝트
- **세부사항**:
  - `npx create-next-app@latest` 또는 수동 설정 (TypeScript, App Router, Tailwind CSS, ESLint)
  - shadcn/ui 초기화 (`npx shadcn-ui@latest init`)
  - 기본 디렉토리 구조 생성:
    ```
    src/
      app/           # Next.js App Router pages
        layout.tsx
        page.tsx
      lib/           # Utility functions, DB, API clients
      components/    # React components
      types/         # TypeScript type definitions
    tests/           # Test files
    ```
  - `better-sqlite3` 패키지 설치
  - Jest 또는 Vitest 테스트 프레임워크 설정
  - `npm run dev`로 개발 서버 시작 확인

## Acceptance Criteria
- [x] `npm run dev` 실행 시 localhost:3000에서 페이지 로드 성공
- [x] TypeScript 컴파일 에러 없음
- [x] Tailwind CSS 스타일 적용 확인
- [x] `npm test` 실행 가능 (기본 테스트 통과)
- [x] 디렉토리 구조가 명세대로 생성됨
- [x] better-sqlite3, 테스트 프레임워크 등 핵심 의존성 설치 완료
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T07:51:00Z
- **Test Summary**: 27/27 passed (tests/setup.test.ts)
- **Notes**: Manual scaffolding used (create-next-app conflicts with existing files). shadcn/ui deferred to UI tasks. All directories, core files, dependencies, and configuration verified.
