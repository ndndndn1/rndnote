# task-014
## ID: 014
## Name: E2E Integration Tests & Final Assembly
## Depends: [005, 009, 011, 012, 013]
## Priority: low
## Target: tests/e2e/
## Test: tests/e2e/integration.test.ts

## Spec
전체 시스템의 통합 테스트를 작성하고 최종 조립을 수행한다.

- **입력**: 전체 시스템
- **출력**: 통합 테스트 + 최종 검증

### 통합 테스트 시나리오

1. **연구 워크플로우 테스트**:
   - 논문 검색 → 노트 생성 → 논문을 노트에 연결
   - API를 통한 전체 플로우 검증

2. **에이전트 워크플로우 테스트**:
   - Agent API로 논문 검색
   - Agent API로 노트 생성 제안 (propose_action)
   - Human approval
   - 액션 실행
   - 결과 확인

3. **CRUD 통합 테스트**:
   - 노트 생성 → 수정 → 논문 연결 → 삭제
   - 논문 검색 → 저장 → 조회

4. **에러 시나리오**:
   - 존재하지 않는 리소스 접근
   - 잘못된 입력
   - 상태 전이 규칙 위반

### 최종 검증
- 모든 API 엔드포인트 동작 확인
- 데이터 정합성 확인 (노트-논문 연결)
- Human-loop 전체 사이클 동작
- 기본 페이지 렌더링 확인

- **엣지 케이스**:
  - 동시 요청 처리
  - 빈 DB에서의 동작
  - 대량 데이터에서의 페이지네이션

## Acceptance Criteria
- [x] 연구 워크플로우 E2E 테스트 통과
- [x] 에이전트 워크플로우 E2E 테스트 통과
- [x] CRUD 통합 테스트 통과
- [x] 에러 시나리오 테스트 통과
- [x] `npm run dev`로 전체 앱 정상 실행
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:13:00Z
- **Test Summary**: 13/13 passed (tests/e2e/integration.test.ts), 207/207 total across 14 test files
- **Notes**: Full integration tests covering research workflow (search→note→link), agent workflow (propose→approve→execute), CRUD operations, error scenarios, and pagination. TypeScript compiles cleanly.
