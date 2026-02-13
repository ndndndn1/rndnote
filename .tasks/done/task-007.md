# task-007
## ID: 007
## Name: Paper Search API Routes
## Depends: [003, 004]
## Priority: high
## Target: src/app/api/papers/search/route.ts, src/app/api/papers/[id]/route.ts, src/app/api/papers/route.ts
## Test: tests/paper-api.test.ts

## Spec
논문 검색 및 저장을 위한 API 라우트를 구현한다.

- **입력**: HTTP 요청
- **출력**: ApiResponse<Paper> 또는 검색 결과

### API Routes
- `GET /api/papers/search?q={query}&source={source}&page={page}&pageSize={pageSize}`
  - task-004의 searchPapers() 호출
  - 결과 반환 (논문은 아직 DB에 저장하지 않음)
- `POST /api/papers` → 논문을 DB에 저장 (검색 결과에서 선택 시)
  - body: Paper 객체
  - 이미 같은 externalId+source 조합이 있으면 기존 레코드 반환
- `GET /api/papers/:id` → 저장된 논문 조회
- `GET /api/papers` → 저장된 논문 목록

- **엣지 케이스**:
  - 빈 쿼리: 400 에러
  - 외부 API 실패: 500 에러 + 메시지
  - 중복 저장: upsert 패턴 (externalId + source 기준)

## Acceptance Criteria
- [x] 검색 API가 arXiv/Semantic Scholar 결과 반환
- [x] 논문 저장(POST) 정상 동작
- [x] 중복 저장 시 upsert 동작
- [x] 저장된 논문 조회/목록 동작
- [x] 에러 핸들링 (빈 쿼리, API 실패)
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T07:59:00Z
- **Test Summary**: 8/8 passed (tests/paper-api.test.ts)
- **Notes**: PaperService with upsert on externalId+source. API routes: /api/papers/search, /api/papers, /api/papers/[id].
