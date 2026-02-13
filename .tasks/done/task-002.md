# task-002
## ID: 002
## Name: Core Data Models & TypeScript Interfaces
## Depends: []
## Priority: high
## Target: src/types/note.ts, src/types/paper.ts, src/types/agent.ts, src/types/index.ts
## Test: tests/types.test.ts

## Spec
프로젝트의 핵심 데이터 모델과 TypeScript 인터페이스를 정의한다.

- **입력**: 없음 (인터페이스 정의)
- **출력**: 타입 정의 파일들
- **세부사항**:

### Note (연구 노트)
```typescript
interface Note {
  id: string;           // UUID
  title: string;
  content: string;      // Markdown
  tags: string[];
  paperIds: string[];   // 연결된 논문 ID 목록
  createdAt: string;    // ISO 8601
  updatedAt: string;    // ISO 8601
}
```

### Paper (논문)
```typescript
interface Paper {
  id: string;           // 내부 ID (UUID)
  externalId: string;   // arXiv ID or Semantic Scholar ID
  source: 'arxiv' | 'semantic_scholar';
  title: string;
  authors: string[];
  abstract: string;
  year: number;
  doi?: string;
  url: string;
  pdfUrl?: string;
}
```

### AgentAction (에이전트 액션 - Human Loop)
```typescript
type AgentActionType =
  | 'create_note'
  | 'update_note'
  | 'link_paper'
  | 'suggest_papers'
  | 'summarize';

type AgentActionStatus = 'pending' | 'approved' | 'rejected' | 'executed';

interface AgentAction {
  id: string;           // UUID
  type: AgentActionType;
  status: AgentActionStatus;
  description: string;  // 사람이 읽을 수 있는 액션 설명
  payload: Record<string, unknown>;  // 액션별 데이터
  result?: Record<string, unknown>;  // 실행 결과
  createdAt: string;
  resolvedAt?: string;
}
```

### API Response 공통 타입
```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  pageSize: number;
}
```

- 엣지 케이스: 모든 optional 필드는 `undefined` 허용, ID는 항상 non-empty string

## Acceptance Criteria
- [x] 모든 인터페이스가 TypeScript로 정의됨
- [x] 타입 파일들이 컴파일 에러 없이 import 가능
- [x] index.ts에서 모든 타입을 re-export
- [x] 타입 검증 테스트: 올바른 객체가 타입에 부합하는지 확인
- [x] 타입 가드 함수 또는 Zod 스키마로 런타임 유효성 검증 가능
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T07:52:00Z
- **Test Summary**: 23/23 passed (tests/types.test.ts)
- **Notes**: Runtime validation via type guard functions (validateNote, validatePaper, validateAgentAction). All interfaces match spec exactly. ApiResponse and PaginatedResponse generics in index.ts.
