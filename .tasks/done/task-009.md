# task-009
## ID: 009
## Name: Agent API (External Agent Interface)
## Depends: [006, 007, 008]
## Priority: medium
## Target: src/app/api/agent/route.ts, src/lib/agent-api.ts
## Test: tests/agent-api.test.ts

## Spec
외부 AI 에이전트가 연구노트 시스템과 상호작용할 수 있는 통합 API를 구현한다.
MCP(Model Context Protocol) 패턴에 친화적인 REST API.

- **입력**: HTTP 요청 (JSON)
- **출력**: ApiResponse

### Unified Agent Endpoint
`POST /api/agent` — 단일 엔드포인트에서 다양한 에이전트 명령 처리

```typescript
interface AgentRequest {
  command: 'search_papers' | 'get_note' | 'list_notes' | 'propose_action' | 'get_actions';
  params: Record<string, unknown>;
}
```

### Commands
1. **search_papers**: `{ query, source?, page?, pageSize? }` → 논문 검색 결과
2. **get_note**: `{ noteId }` → 노트 상세
3. **list_notes**: `{ tag?, search?, page? }` → 노트 목록
4. **propose_action**: `{ type, description, payload }` → AgentAction 생성 (human approval 대기)
5. **get_actions**: `{ status? }` → 에이전트 액션 목록 (승인 상태 확인용)

### 설계 원칙
- 에이전트는 직접 쓰기 작업을 수행할 수 없음 → 반드시 propose_action을 통해 human approval
- 읽기 작업(search, get, list)은 즉시 실행
- 각 command는 내부적으로 기존 서비스 함수 호출

- **엣지 케이스**:
  - 알 수 없는 command: 400 에러 + 사용 가능한 command 목록 반환
  - 필수 파라미터 누락: 400 에러 + 필요한 파라미터 안내
  - 대량 요청: rate limiting은 향후 구현 (이번 task에서는 미구현)

## Acceptance Criteria
- [x] 5개 command 모두 정상 동작
- [x] 쓰기 작업은 propose_action을 통해서만 가능
- [x] 읽기 작업은 즉시 결과 반환
- [x] 잘못된 command/params에 대한 에러 메시지
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:03:00Z
- **Test Summary**: 12/12 passed (tests/agent-api.test.ts)
- **Notes**: Unified POST /api/agent endpoint. handleAgentCommand dispatches to services. Read ops are direct, write ops require propose_action → human approval.
