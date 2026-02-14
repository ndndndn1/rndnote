# task-020
## ID: 020
## Name: Enhanced Search UI (Save + Summarize to Note)
## Depends: [019]
## Priority: medium
## Target: src/components/search/save-to-note-dialog.tsx, src/app/search/page.tsx (수정), src/components/search/paper-card.tsx (수정)
## Test: tests/ui/save-to-note.test.tsx

## Spec
검색 UI에서 논문을 저장할 때 요약과 함께 노트에 반영하는 워크플로우 UI를 추가한다.

- **입력**: PaperCard의 "Save to Note" 버튼 클릭
- **출력**: 논문 요약이 포함된 노트 업데이트

### PaperCard 수정
기존 "Save" 버튼을 두 개로 분리:
- **"Save"**: 논문만 DB에 저장 (기존 동작)
- **"Save to Note"**: 다이얼로그 열어서 노트 선택 + 요약 옵션

### SaveToNoteDialog 컴포넌트
```
┌─────────────────────────────────┐
│  Save Paper to Note             │
│                                 │
│  📄 {paper.title}               │
│                                 │
│  Select Note:                   │
│  [▼ dropdown or list]           │
│  ○ Existing Note A              │
│  ○ Existing Note B              │
│  ○ Create New Note              │
│                                 │
│  ☑ Generate AI Summary          │
│                                 │
│  [Cancel] [Save to Note]        │
│                                 │
│  (로딩 시: Generating summary...)│
└─────────────────────────────────┘
```

### Props
```typescript
interface SaveToNoteDialogProps {
  paper: Paper;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (note: Note) => void;
}
```

### 동작
1. 다이얼로그 열림 → GET /api/notes로 노트 목록 로드
2. 사용자가 기존 노트 선택 또는 "Create New Note" 선택
3. "Generate AI Summary" 체크박스 (기본: 체크됨)
4. "Save to Note" 클릭 → POST /api/papers/save-to-note 호출
5. 로딩 상태 표시 (요약 생성 중이면 시간이 걸릴 수 있음)
6. 완료 시: 성공 메시지 + 다이얼로그 닫기
7. 선택적: "Open Note" 링크로 해당 노트로 이동

### Search Page 수정
- handleSave 외에 handleSaveToNote 핸들러 추가
- 상태 관리: 현재 선택된 paper, 다이얼로그 open/close

- **엣지 케이스**:
  - 노트 목록 로드 실패: 에러 메시지
  - LLM 요약 생성 중 타임아웃: 에러 메시지 + 요약 없이 저장 옵션
  - 노트 없을 때: "Create New Note" 만 표시
  - 동시에 여러 paper 저장 시도: 순차 처리

## Acceptance Criteria
- [x] PaperCard에 "Save to Note" 버튼 추가
- [x] SaveToNoteDialog 열기/닫기 동작
- [x] 노트 목록 로드 및 선택 동작
- [x] 새 노트 생성 옵션 동작
- [x] AI Summary 토글 동작
- [x] save-to-note API 호출 및 결과 처리
- [x] 로딩/에러 상태 표시
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:55:00Z
- **Files Created**:
  - `src/components/search/save-to-note-dialog.tsx` — SaveToNoteDialog with note selection, AI summary toggle
  - `tests/ui/save-to-note.test.tsx` — 13 tests
- **Files Modified**:
  - `src/components/search/paper-card.tsx` — added onSaveToNote prop and "Save to Note" button
  - `src/app/search/page.tsx` — integrated SaveToNoteDialog
- **Test Summary**: 13/13 passed
