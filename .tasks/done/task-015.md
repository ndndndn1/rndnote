# task-015
## ID: 015
## Name: Ollama Client Library (Local LLM Integration)
## Depends: []
## Priority: high
## Target: src/lib/ollama-client.ts, src/types/chat.ts
## Test: tests/ollama-client.test.ts

## Spec
Ollama REST API와 통신하는 클라이언트 라이브러리를 구현한다.

- **입력**: 프롬프트, 모델명, 옵션
- **출력**: LLM 응답 텍스트 (일반 + 스트리밍)
- **세부사항**:

### 타입 정의 (src/types/chat.ts)
```typescript
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
}

interface ChatResponse {
  model: string;
  message: ChatMessage;
  done: boolean;
}

interface OllamaConfig {
  baseUrl: string;  // default: 'http://localhost:11434'
  model: string;    // default: 'llama3.2' 또는 환경변수 OLLAMA_MODEL
  timeout: number;  // default: 30000ms
}
```

### Ollama Client (src/lib/ollama-client.ts)
```typescript
// 기본 채팅 완성
async function chat(
  messages: ChatMessage[],
  config?: Partial<OllamaConfig>
): Promise<ChatResponse>

// 스트리밍 채팅 (ReadableStream 반환)
function chatStream(
  messages: ChatMessage[],
  config?: Partial<OllamaConfig>
): ReadableStream<string>

// Ollama 서버 상태 확인
async function checkHealth(): Promise<boolean>

// 사용 가능한 모델 목록
async function listModels(): Promise<string[]>
```

### 환경 변수
- `OLLAMA_BASE_URL`: Ollama API base URL (default: `http://localhost:11434`)
- `OLLAMA_MODEL`: 기본 모델 (default: `llama3.2`)

- **엣지 케이스**:
  - Ollama 서버 미실행: 연결 에러 반환 (명확한 에러 메시지)
  - 타임아웃: AbortController로 30초 타임아웃
  - 빈 messages 배열: 에러 반환
  - 스트리밍 중단: ReadableStream cancel 처리
  - 모델 미설치: 적절한 에러 메시지

## Acceptance Criteria
- [x] Ollama API `/api/chat` 엔드포인트 호출 정상 동작
- [x] 스트리밍 응답 ReadableStream 반환
- [x] `/api/tags` 로 모델 목록 조회
- [x] 서버 헬스 체크 동작
- [x] 환경 변수 기반 설정
- [x] 에러 핸들링 (서버 다운, 타임아웃, 잘못된 모델)
- [x] 테스트에서 fetch 모킹 사용
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:43:00Z
- **Files Created**:
  - `src/types/chat.ts` — ChatMessage, ChatRequest, ChatResponse, OllamaConfig types + DEFAULT_OLLAMA_CONFIG
  - `src/lib/ollama-client.ts` — chat(), chatStream(), checkHealth(), listModels()
  - `tests/ollama-client.test.ts` — 19 tests
- **Files Modified**:
  - `src/types/index.ts` — re-exports chat types
- **Test Summary**: 19/19 passed (chat: 8, chatStream: 4, checkHealth: 3, listModels: 4)
