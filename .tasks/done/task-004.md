# task-004
## ID: 004
## Name: Paper Search API Client (arXiv + Semantic Scholar)
## Depends: [001, 002]
## Priority: high
## Target: src/lib/paper-search.ts, src/lib/arxiv-client.ts, src/lib/semantic-scholar-client.ts
## Test: tests/paper-search.test.ts

## Spec
arXiv API와 Semantic Scholar API를 통합하는 논문 검색 클라이언트를 구현한다.

- **입력**: 검색 쿼리 문자열, 옵션 (source, page, pageSize)
- **출력**: Paper[] (task-002의 Paper 인터페이스)
- **세부사항**:

### arXiv Client
- API: `http://export.arxiv.org/api/query`
- XML 응답 파싱 (fast-xml-parser 사용)
- 쿼리 매핑: `search_query=all:{query}&start={offset}&max_results={limit}`
- arXiv ID → Paper 인터페이스 변환

### Semantic Scholar Client
- API: `https://api.semanticscholar.org/graph/v1/paper/search`
- JSON 응답
- 쿼리 매핑: `query={query}&offset={offset}&limit={limit}&fields=title,authors,abstract,year,externalIds,url`
- S2 paper → Paper 인터페이스 변환

### Unified Search Function
```typescript
async function searchPapers(
  query: string,
  options?: {
    source?: 'arxiv' | 'semantic_scholar' | 'all';
    page?: number;
    pageSize?: number;
  }
): Promise<{ papers: Paper[]; total: number }>
```
- `source: 'all'`일 때 두 API 병렬 호출 후 결과 병합

- **엣지 케이스**:
  - API 타임아웃 (5초): 에러 반환, 다른 소스 결과는 유지
  - 빈 검색 결과: 빈 배열 반환
  - rate limit: 재시도 없이 에러 반환
  - 잘못된 XML/JSON: 파싱 에러 처리

## Acceptance Criteria
- [x] arXiv API 호출 및 XML 파싱 정상 동작
- [x] Semantic Scholar API 호출 및 JSON 파싱 정상 동작
- [x] 통합 검색 함수 `searchPapers()` 동작 확인
- [x] 타임아웃 및 에러 핸들링
- [x] 테스트에서 HTTP 모킹 (vitest mock fetch) 사용
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T07:56:00Z
- **Test Summary**: 15/15 passed (tests/paper-search.test.ts)
- **Notes**: Unified in src/lib/paper-search.ts. Uses fast-xml-parser for arXiv. AbortSignal.timeout for 5s timeouts. Partial results returned on source failure.
