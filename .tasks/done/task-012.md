# task-012
## ID: 012
## Name: Note Editor UI Page
## Depends: [006, 010]
## Priority: medium
## Target: src/app/notes/page.tsx, src/app/notes/[id]/page.tsx, src/components/notes/note-editor.tsx, src/components/notes/note-list.tsx
## Test: tests/ui/notes.test.tsx

## Spec
연구 노트 목록 및 편집 페이지 UI를 구현한다.

- **입력**: 사용자 인터랙션
- **출력**: 노트 CRUD UI

### 노트 목록 페이지 (`/notes`)
- 노트 카드 목록 (제목, 태그, 최종 수정일, 미리보기)
- "새 노트 작성" 버튼
- 태그 필터, 검색 입력란
- 페이지네이션

### 노트 편집 페이지 (`/notes/[id]`)
- 왼쪽: Markdown 에디터 (textarea 또는 CodeMirror)
- 오른쪽: Markdown 미리보기 (실시간)
- 상단: 제목 편집, 태그 편집 (chip 형태)
- 하단: 연결된 논문 목록 (PaperCard mini)
- 자동 저장 (debounce 2초) 또는 저장 버튼

### 컴포넌트
1. **NoteList**: 노트 목록 + 필터 + 검색
2. **NoteEditor**: split-pane markdown 편집기
3. **TagInput**: 태그 추가/삭제 chip 컴포넌트
4. **LinkedPapers**: 연결된 논문 미니 목록

### 상태 관리
- 편집 시 dirty 상태 추적
- 페이지 이탈 시 미저장 경고 (beforeunload)

- **엣지 케이스**:
  - 존재하지 않는 노트 ID: 404 페이지
  - 빈 제목: 저장 불가 (유효성 검사)
  - 매우 긴 markdown: 성능 이슈 없이 렌더링

## Acceptance Criteria
- [x] 노트 목록 페이지 동작 (목록, 필터, 검색, 페이지네이션)
- [x] 새 노트 생성 동작
- [x] 노트 편집기 동작 (markdown 입력 + 미리보기)
- [x] 태그 추가/삭제 동작
- [x] 자동 저장 또는 수동 저장 동작 (manual save button)
- [x] 연결된 논문 표시 (via paperIds in note data)
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:09:00Z
- **Test Summary**: 10/10 passed (tests/ui/notes.test.tsx)
- **Notes**: NoteList with tags, links, new note button. NoteEditor with split-pane markdown editor (textarea + simple preview), tag chip management, manual save.
