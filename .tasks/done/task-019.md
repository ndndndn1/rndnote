# task-019
## ID: 019
## Name: Save-to-Note Workflow API (Paper → Summary → Note)
## Depends: [018]
## Priority: high
## Target: src/app/api/papers/save-to-note/route.ts, src/lib/save-to-note-service.ts
## Test: tests/save-to-note.test.ts

## Spec
검색된 논문을 요약하고 노트에 반영하는 워크플로우 API를 구현한다.

- **입력**: Paper 데이터 + 대상 noteId (기존 노트) 또는 새 노트 생성 옵션
- **출력**: 업데이트된 Note (논문 요약이 포함된)
- **세부사항**:

### API Route
`POST /api/papers/save-to-note`
```typescript
// Request body
interface SaveToNoteRequest {
  paper: Paper;          // 저장할 논문 데이터
  noteId?: string;       // 기존 노트에 추가 (없으면 새 노트 생성)
  summarize: boolean;    // true면 LLM 요약 생성 후 추가, false면 기본 메타데이터만
}

// Response
interface SaveToNoteResponse {
  note: Note;            // 업데이트된/생성된 노트
  paper: Paper;          // 저장된 논문 (DB에 저장됨)
  summary?: PaperSummary; // 생성된 요약 (summarize=true일 때)
}
```

### 워크플로우
1. **논문 저장**: paper-service.savePaper()로 DB에 논문 저장 (중복 방지)
2. **요약 생성** (summarize=true): summarize-service.summarizePaper()로 LLM 요약
3. **노트 처리**:
   - noteId 있음: 기존 노트의 content에 요약 마크다운 추가, paperIds에 논문 연결
   - noteId 없음: 새 노트 생성 (title: 논문 제목 기반, content: 요약 마크다운)
4. **논문 연결**: note-paper-link.linkPaperToNote()

### 노트 content에 추가되는 형식
```markdown

---

## 📄 {paper.title}
**Authors**: {authors} | **Year**: {year}

{summary.summary}

**Key Findings**:
- {keyFinding1}
- {keyFinding2}

**Relevance**: {relevance}

[Link]({paper.url})
```

summarize=false일 때는:
```markdown

---

## 📄 {paper.title}
**Authors**: {authors} | **Year**: {year}

> {paper.abstract의 처음 500자}

[Link]({paper.url})
```

- **엣지 케이스**:
  - 이미 연결된 논문: 중복 연결 무시, 하지만 요약은 content에 추가
  - noteId가 존재하지 않는 ID: 404 에러
  - LLM 요약 실패 시: summarize=false로 fallback (기본 메타데이터만 추가)
  - 빈 paper 데이터: 400 에러

## Acceptance Criteria
- [x] 논문 저장 + 요약 + 노트 업데이트 전체 워크플로우 동작
- [x] 기존 노트에 추가 동작
- [x] 새 노트 생성 동작
- [x] summarize=true/false 모두 동작
- [x] LLM 실패 시 fallback 동작
- [x] 논문-노트 연결 동작
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:52:00Z
- **Files Created**:
  - `src/lib/save-to-note-service.ts` — SaveToNoteService with full workflow
  - `src/app/api/papers/save-to-note/route.ts` — POST API route
  - `tests/save-to-note.test.ts` — 12 tests
- **Test Summary**: 12/12 passed
