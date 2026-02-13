# task-005
## ID: 005
## Name: Note-Paper Linking Service
## Depends: [006, 007]
## Priority: medium
## Target: src/lib/note-paper-link.ts
## Test: tests/note-paper-link.test.ts

## Spec
노트와 논문 간의 연결 관계를 관리하는 서비스를 구현한다.

- **입력**: noteId, paperId
- **출력**: 업데이트된 Note (paperIds 포함)
- **세부사항**:
  - `linkPaperToNote(noteId, paperId)`: 노트에 논문 연결
    - papers 테이블에 해당 paper가 없으면 먼저 저장
    - notes.paper_ids JSON 배열에 paperId 추가
  - `unlinkPaperFromNote(noteId, paperId)`: 노트에서 논문 연결 해제
  - `getLinkedPapers(noteId)`: 노트에 연결된 모든 논문 조회
  - `getNotesForPaper(paperId)`: 논문에 연결된 모든 노트 조회

- **엣지 케이스**:
  - 이미 연결된 논문을 다시 연결 시도: 중복 무시 (idempotent)
  - 존재하지 않는 noteId/paperId: 에러 반환
  - 빈 paperIds 배열: 정상 동작

## Acceptance Criteria
- [x] 논문-노트 연결/해제 정상 동작
- [x] 중복 연결 시 에러 없음
- [x] 양방향 조회 가능 (note→papers, paper→notes)
- [x] 존재하지 않는 ID에 대한 에러 처리
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:00:00Z
- **Test Summary**: 13/13 passed (tests/note-paper-link.test.ts)
- **Notes**: NotePaperLinkService uses notes.paper_ids JSON array. Bidirectional queries via JSON LIKE search for reverse lookups.
