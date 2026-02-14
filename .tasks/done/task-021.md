# task-021
## ID: 021
## Name: Dashboard Data API (Recent Notes, Stats, Activity)
## Depends: []
## Priority: high
## Target: src/lib/dashboard-service.ts, src/app/api/dashboard/route.ts
## Test: tests/dashboard-service.test.ts

## Spec
홈 대시보드에 필요한 데이터를 제공하는 API를 구현한다.

- **입력**: 없음 (또는 필터 옵션)
- **출력**: 대시보드 데이터 (최근 노트, 통계, 활동)
- **세부사항**:

### Dashboard Service (src/lib/dashboard-service.ts)
```typescript
interface DashboardData {
  recentNotes: Note[];       // 최근 수정된 노트 5개
  recentPapers: Paper[];     // 최근 저장된 논문 5개
  stats: {
    totalNotes: number;
    totalPapers: number;
    totalTags: number;        // 고유 태그 수
    pendingActions: number;   // 대기 중인 에이전트 액션 수
  };
  tagCloud: { tag: string; count: number }[];  // 태그별 노트 수
}

async function getDashboardData(): Promise<DashboardData>
```

### API Route
`GET /api/dashboard`
- Response: `ApiResponse<DashboardData>`

### 쿼리 구현
1. **recentNotes**: `SELECT * FROM notes ORDER BY updated_at DESC LIMIT 5`
2. **recentPapers**: `SELECT * FROM papers ORDER BY rowid DESC LIMIT 5`
3. **stats**:
   - `SELECT COUNT(*) FROM notes`
   - `SELECT COUNT(*) FROM papers`
   - 태그: 모든 노트의 tags JSON 배열에서 고유 태그 추출 후 카운트
   - `SELECT COUNT(*) FROM agent_actions WHERE status = 'pending'`
4. **tagCloud**: 모든 노트의 tags를 집계하여 태그별 카운트

### 태그 집계 로직
SQLite에서 JSON 배열 내 태그를 집계하는 것은 복잡하므로:
- 모든 노트의 tags 컬럼을 가져와 JS에서 처리
- 또는 `json_each()`로 SQL 레벨에서 처리 (SQLite 3.38+)

- **엣지 케이스**:
  - 빈 DB (노트/논문 없음): 빈 배열 + 0 카운트
  - 태그 없는 노트만 있을 때: tagCloud 빈 배열
  - 대량 데이터: 쿼리 성능 (인덱스 불필요, 소규모 DB)

## Acceptance Criteria
- [x] getDashboardData() 호출 시 모든 데이터 반환
- [x] recentNotes: 최근 수정 5개 정렬
- [x] recentPapers: 최근 저장 5개
- [x] stats: 정확한 카운트
- [x] tagCloud: 태그별 카운트 정확
- [x] 빈 DB에서 에러 없이 동작
- [x] API 라우트 정상 동작
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:56:00Z
- **Files Created**:
  - `src/lib/dashboard-service.ts` — DashboardService with getDashboardData()
  - `src/app/api/dashboard/route.ts` — GET API route
  - `tests/dashboard-service.test.ts` — 11 tests
- **Test Summary**: 11/11 passed
