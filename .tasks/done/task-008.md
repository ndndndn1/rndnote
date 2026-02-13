# task-008
## ID: 008
## Name: Human-Loop Mechanism (Agent Action Queue)
## Depends: [003, 006]
## Priority: high
## Target: src/lib/agent-action-service.ts, src/app/api/agent/actions/route.ts, src/app/api/agent/actions/[id]/route.ts
## Test: tests/agent-action.test.ts

## Spec
AI 에이전트가 제안한 액션을 사람이 승인/거절하는 Human-in-the-Loop 메커니즘을 구현한다.

- **입력**: AgentAction 데이터 (task-002 인터페이스)
- **출력**: 승인/거절 상태의 AgentAction

### Service Layer
```typescript
createAction(data: {
  type: AgentActionType;
  description: string;
  payload: Record<string, unknown>;
}): AgentAction

listActions(options?: {
  status?: AgentActionStatus;
  page?: number;
  pageSize?: number;
}): { actions: AgentAction[]; total: number }

getAction(id: string): AgentAction | null

approveAction(id: string): AgentAction  // status → 'approved'
rejectAction(id: string): AgentAction   // status → 'rejected'
executeAction(id: string): AgentAction  // approved → executed, 실제 작업 수행
```

### API Routes
- `POST /api/agent/actions` → 에이전트가 새 액션 제안
- `GET /api/agent/actions` → 액션 목록 (status 필터)
- `GET /api/agent/actions/:id` → 액션 상세
- `POST /api/agent/actions/:id/approve` → 승인
- `POST /api/agent/actions/:id/reject` → 거절

### Action Execution Logic
승인된 액션을 실행하는 로직:
- `create_note`: note-service의 createNote 호출
- `update_note`: note-service의 updateNote 호출
- `link_paper`: payload의 noteId, paperId로 연결 (task-005 이후)
- `suggest_papers`: payload의 검색어로 검색 결과를 result에 저장
- `summarize`: payload의 content를 result에 저장 (placeholder, 실제 LLM 호출은 미래 task)

- **엣지 케이스**:
  - pending이 아닌 액션에 approve/reject 시도: 400 에러
  - approved가 아닌 액션에 execute 시도: 400 에러
  - 존재하지 않는 action ID: 404

## Acceptance Criteria
- [x] 액션 생성/조회/목록 정상 동작
- [x] 승인/거절 상태 전이 정상 동작
- [x] 잘못된 상태 전이 시 에러 반환
- [x] create_note, update_note 액션 실행 정상 동작
- [x] 상태 필터링 동작
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:02:00Z
- **Test Summary**: 15/15 passed (tests/agent-action.test.ts)
- **Notes**: AgentActionService with state machine (pending→approved/rejected, approved→executed). Auto-execute on approve via API. API routes at /api/agent/actions/*.
