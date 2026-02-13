# task-013
## ID: 013
## Name: Human-Loop UI (Agent Action Dashboard)
## Depends: [008, 010]
## Priority: medium
## Target: src/app/agent/page.tsx, src/components/agent/action-card.tsx, src/components/agent/action-list.tsx
## Test: tests/ui/agent.test.tsx

## Spec
에이전트가 제안한 액션을 사람이 검토하고 승인/거절할 수 있는 대시보드 UI를 구현한다.

- **입력**: AgentAction 목록 (API에서 가져옴)
- **출력**: 인터랙티브 승인/거절 UI

### 페이지 구조 (`/agent`)
- 탭 또는 필터: Pending | Approved | Rejected | All
- Pending 탭이 기본 (승인 대기 중인 액션)
- 배지: 각 탭의 카운트 표시

### ActionCard 컴포넌트
```
┌──────────────────────────────────────────┐
│ 🤖 [액션 타입] - [설명]                    │
│ 시간: 2024-01-15 14:30                    │
│                                          │
│ 📋 Payload:                              │
│   { noteId: "xxx", title: "..." }        │
│                                          │
│ [✅ Approve] [❌ Reject]                  │
│                                          │
│ (승인 후) [▶ Execute]                     │
└──────────────────────────────────────────┘
```

### 동작
- Approve 클릭 → POST /api/agent/actions/:id/approve
- Reject 클릭 → POST /api/agent/actions/:id/reject
- Execute 클릭 → POST /api/agent/actions/:id/execute (향후)
- 목록 자동 새로고침 (polling 5초 또는 수동 새로고침 버튼)

### 상태 표시
- pending: 노란색 뱃지
- approved: 초록색 뱃지
- rejected: 빨간색 뱃지
- executed: 파란색 뱃지

- **엣지 케이스**:
  - 액션 목록 비어있을 때: 안내 메시지
  - 승인/거절 실패 시: 에러 토스트
  - 이미 처리된 액션에 다시 시도: 에러 메시지

## Acceptance Criteria
- [x] Pending 액션 목록 표시
- [x] 상태별 필터링/탭 동작
- [x] Approve/Reject 버튼 동작
- [x] 상태별 색상 뱃지
- [x] 에러 핸들링 (네트워크 실패, 잘못된 상태 전이)
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:10:00Z
- **Test Summary**: 12/12 passed (tests/ui/agent.test.tsx)
- **Notes**: ActionCard with status badges (yellow/green/red/blue). ActionList with empty state. Agent page with tab filtering (Pending/Approved/Rejected/Executed/All).
