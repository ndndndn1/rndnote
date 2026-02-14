# task-017
## ID: 017
## Name: Chat UI Panel (Note Editor Integration)
## Depends: [016]
## Priority: medium
## Target: src/components/chat/chat-panel.tsx, src/app/notes/[id]/page.tsx (수정)
## Test: tests/ui/chat-panel.test.tsx

## Spec
노트 편집기 옆에 LLM 채팅 패널을 추가하여 아이디어를 대화로 확장할 수 있게 한다.

- **입력**: 사용자 채팅 메시지
- **출력**: LLM 응답 (스트리밍), 채팅 UI

### 레이아웃 변경 (notes/[id]/page.tsx)
```
┌──────────────────────────────────────────────────────┐
│  Note Title + Tags + Save Button                      │
├───────────────────────────┬──────────────────────────┤
│  Editor  │  Preview       │  Chat Panel              │
│          │                │  ┌──────────────────────┐│
│          │                │  │ 💬 Message History    ││
│          │                │  │ ...                   ││
│          │                │  │ Assistant: ...        ││
│          │                │  ├──────────────────────┤│
│          │                │  │ [input] [Send] [📋]  ││
│          │                │  └──────────────────────┘│
└───────────────────────────┴──────────────────────────┘
```
- 채팅 패널은 토글 가능 (접기/펼치기 버튼)
- 기본: 접혀있음. "Chat" 버튼으로 열기

### ChatPanel 컴포넌트
```typescript
interface ChatPanelProps {
  noteId: string;
  noteTitle: string;
  noteContent: string;
}
```

### 기능
1. **메시지 입력/전송**: textarea + Enter 또는 Send 버튼
2. **스트리밍 응답 표시**: SSE로 실시간 글자 표시
3. **메시지 히스토리**: 스크롤 가능한 대화 기록
4. **노트에 삽입 버튼 (📋)**: 어시스턴트 응답을 클립보드에 복사 또는 노트 content에 직접 삽입
5. **대화 이력 관리**: 대화 선택/새 대화 생성
6. **자동 스크롤**: 새 메시지 시 하단으로 스크롤

### "노트에 삽입" 기능
- 각 어시스턴트 메시지 옆에 "Insert to Note" 버튼
- 클릭 시 메시지 내용을 노트의 content 끝에 추가
- 구분자: `\n\n---\n\n💬 AI Suggestion:\n{message}\n`
- onInsert 콜백을 통해 부모 컴포넌트(NoteEditor)에 전달

- **엣지 케이스**:
  - Ollama 미실행 시: "LLM 서버에 연결할 수 없습니다" 에러 표시
  - 빈 메시지 전송 방지
  - 스트리밍 중 새 메시지 전송 방지 (전송 버튼 비활성화)
  - 매우 긴 메시지: 스크롤 처리

## Acceptance Criteria
- [x] 채팅 패널 토글 (열기/닫기) 동작
- [x] 메시지 전송 및 LLM 응답 스트리밍 표시
- [x] 메시지 히스토리 표시 (user/assistant 구분)
- [x] "Insert to Note" 버튼으로 응답을 노트에 삽입
- [x] 대화 이력 저장/불러오기
- [x] 에러 상태 (LLM 서버 다운) 표시
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:49:00Z
- **Files Created**:
  - `src/components/chat/chat-panel.tsx` — ChatPanel component with toggle, message sending, history, insert-to-note
  - `tests/ui/chat-panel.test.tsx` — 14 tests
- **Files Modified**:
  - `src/app/notes/[id]/page.tsx` — integrated ChatPanel with onInsert callback
- **Test Summary**: 14/14 passed
