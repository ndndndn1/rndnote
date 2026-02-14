# task-016
## ID: 016
## Name: Chat Service & API Routes (Conversation Management)
## Depends: [015]
## Priority: high
## Target: src/lib/chat-service.ts, src/app/api/chat/route.ts
## Test: tests/chat-service.test.ts, tests/chat-api.test.ts

## Spec
LLM과의 대화를 관리하는 서비스와 API 라우트를 구현한다. 대화는 노트 컨텍스트 내에서 이루어진다.

- **입력**: 사용자 메시지, noteId (선택), 대화 이력
- **출력**: LLM 응답 (스트리밍)
- **세부사항**:

### DB 마이그레이션 추가
```sql
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  note_id TEXT,               -- 연결된 노트 (nullable)
  title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('system', 'user', 'assistant')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
```

### Chat Service (src/lib/chat-service.ts)
```typescript
createConversation(data: { noteId?: string; title?: string }): Conversation
getConversation(id: string): Conversation | null
listConversations(noteId?: string): Conversation[]
deleteConversation(id: string): boolean

addMessage(conversationId: string, role: string, content: string): Message
getMessages(conversationId: string): Message[]

// LLM에 메시지 전송 + 응답 저장
sendMessage(conversationId: string, content: string, noteContext?: string): Promise<string>
```

### System Prompt 전략
노트 컨텍스트가 있으면 시스템 프롬프트에 포함:
```
You are a research assistant helping expand ideas in a research note.

Current note context:
Title: {note.title}
Content: {note.content}
Linked papers: {paper summaries}

Help the user brainstorm, refine, and expand their research ideas.
```

### API Routes
- `POST /api/chat` → 새 메시지 전송 (스트리밍 응답)
  - body: `{ conversationId, message, noteId? }`
  - response: text/event-stream (SSE)
- `GET /api/chat?noteId={noteId}` → 대화 목록 조회
- `POST /api/chat/conversations` → 새 대화 생성
- `DELETE /api/chat/conversations/:id` → 대화 삭제

- **엣지 케이스**:
  - Ollama 서버 다운 시: 에러 메시지 반환 (SSE error event)
  - 존재하지 않는 conversationId: 404
  - 매우 긴 대화 이력: 최근 N개 메시지만 LLM에 전송 (context window 관리)
  - 노트 컨텍스트 변경 시: 시스템 프롬프트 자동 갱신

## Acceptance Criteria
- [x] 대화 CRUD 정상 동작
- [x] 메시지 전송 시 Ollama LLM 호출
- [x] SSE 스트리밍 응답 동작
- [x] 노트 컨텍스트가 시스템 프롬프트에 포함
- [x] 대화 이력 관리 (저장/조회)
- [x] DB 마이그레이션 (conversations, messages 테이블)
- [x] 에러 핸들링 (서버 다운, 타임아웃)
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:47:00Z
- **Files Created**:
  - `src/types/conversation.ts` — Conversation, Message interfaces
  - `src/lib/chat-service.ts` — ChatService with CRUD, sendMessage, LLM integration
  - `src/app/api/chat/route.ts` — GET (list), POST (send message, SSE streaming)
  - `src/app/api/chat/conversations/route.ts` — POST (create conversation)
  - `src/app/api/chat/conversations/[id]/route.ts` — GET, DELETE
  - `tests/chat-service.test.ts` — 23 tests
  - `tests/chat-api.test.ts` — 11 tests
- **Files Modified**:
  - `src/types/index.ts` — re-exports Conversation, Message
  - `src/lib/db.ts` — added conversations/messages tables, row converters
- **Test Summary**: 34/34 passed
