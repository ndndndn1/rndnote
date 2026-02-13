# task-006
## ID: 006
## Name: Note CRUD API Routes
## Depends: [003]
## Priority: high
## Target: src/app/api/notes/route.ts, src/app/api/notes/[id]/route.ts, src/lib/note-service.ts
## Test: tests/note-api.test.ts

## Spec
노트의 CRUD 작업을 위한 API 라우트와 서비스 레이어를 구현한다.

- **입력**: HTTP 요청 (JSON body)
- **출력**: ApiResponse<Note> 또는 PaginatedResponse<Note>
- **세부사항**:

### Service Layer (src/lib/note-service.ts)
```typescript
createNote(data: { title: string; content?: string; tags?: string[] }): Note
getNote(id: string): Note | null
listNotes(options?: { page?: number; pageSize?: number; tag?: string; search?: string }): { notes: Note[]; total: number }
updateNote(id: string, data: Partial<Pick<Note, 'title' | 'content' | 'tags'>>): Note
deleteNote(id: string): boolean
```

### API Routes
- `GET /api/notes` → 노트 목록 (pagination, tag filter, search)
- `POST /api/notes` → 노트 생성
- `GET /api/notes/:id` → 노트 조회
- `PUT /api/notes/:id` → 노트 수정
- `DELETE /api/notes/:id` → 노트 삭제

### 검색
- `search` 파라미터: title과 content에서 LIKE 검색
- `tag` 파라미터: tags JSON 배열에서 포함 여부 확인

- **엣지 케이스**:
  - 존재하지 않는 ID로 GET/PUT/DELETE: 404
  - 빈 title로 생성: 400
  - 매우 긴 content (10MB+): 정상 저장
  - 동시 업데이트: 마지막 쓰기 우선

## Acceptance Criteria
- [x] CRUD 5개 엔드포인트 모두 정상 동작
- [x] pagination, tag filter, search 동작 확인
- [x] 에러 케이스에 적절한 HTTP 상태 코드 반환
- [x] Service 레이어 단위 테스트 + API 통합 테스트
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T07:57:00Z
- **Test Summary**: 18/18 passed (tests/note-api.test.ts)
- **Notes**: Service layer (createNoteService) with dependency injection for DB. API routes at /api/notes and /api/notes/[id]. LIKE search on title+content, JSON array tag filtering.
