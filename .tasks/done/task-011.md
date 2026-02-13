# task-011
## ID: 011
## Name: Paper Search UI Page
## Depends: [007, 010]
## Priority: medium
## Target: src/app/search/page.tsx, src/components/search/search-form.tsx, src/components/search/paper-card.tsx
## Test: tests/ui/search.test.tsx

## Spec
논문 검색 페이지 UI를 구현한다.

- **입력**: 사용자 검색어
- **출력**: 논문 검색 결과 목록 UI

### 컴포넌트
1. **SearchForm**: 검색어 입력, 소스 선택 (All/arXiv/Semantic Scholar), 검색 버튼
2. **PaperCard**: 논문 카드 (제목, 저자, 연도, 초록 미리보기, 소스 뱃지)
   - "노트에 추가" 버튼 → 논문을 DB에 저장하고 노트에 연결
   - "PDF 열기" 링크 (있을 경우)
3. **SearchResults**: PaperCard 목록 + 페이지네이션 + 로딩/에러 상태

### 동작
- 검색어 입력 → Enter 또는 버튼 클릭 → GET /api/papers/search 호출
- 로딩 중: 스켈레톤 UI
- 결과 없음: "검색 결과가 없습니다" 메시지
- 에러: 에러 메시지 표시 + 재시도 버튼

### 상태 관리
- React useState/useEffect 또는 SWR/React Query 사용
- URL 쿼리 파라미터와 동기화 (`/search?q=transformer&source=arxiv`)

- **엣지 케이스**:
  - 빈 검색어로 제출 시 방지
  - 긴 제목/초록 truncation
  - 검색 중 새 검색 시 이전 요청 취소

## Acceptance Criteria
- [x] 검색 폼 입력 및 제출 동작
- [x] 소스 선택 (All/arXiv/Semantic Scholar)
- [x] 검색 결과 카드 표시 (제목, 저자, 연도, 초록)
- [x] 로딩/에러/빈 결과 상태 처리
- [x] 페이지네이션 동작
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T08:07:00Z
- **Test Summary**: 13/13 passed (tests/ui/search.test.tsx)
- **Notes**: SearchForm and PaperCard components. Full search page with loading, error, empty, and pagination states.
