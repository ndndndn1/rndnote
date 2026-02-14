# task-018
## ID: 018
## Name: Paper Summarization Service (LLM-based)
## Depends: [015]
## Priority: high
## Target: src/lib/summarize-service.ts
## Test: tests/summarize-service.test.ts

## Spec
로컬 LLM(Ollama)을 사용하여 논문을 요약하는 서비스를 구현한다.

- **입력**: Paper 객체 (title, abstract, authors)
- **출력**: 구조화된 요약 텍스트
- **세부사항**:

### Summarize Service (src/lib/summarize-service.ts)
```typescript
interface PaperSummary {
  paperId: string;
  summary: string;        // 3-5문장 요약
  keyFindings: string[];  // 핵심 발견 (bullet points)
  relevance: string;      // 연구 관련성 코멘트
  generatedAt: string;
}

// 단일 논문 요약
async function summarizePaper(paper: Paper): Promise<PaperSummary>

// 여러 논문 일괄 요약
async function summarizePapers(papers: Paper[]): Promise<PaperSummary[]>

// 요약을 마크다운 형식으로 변환
function summaryToMarkdown(summary: PaperSummary, paper: Paper): string
```

### 프롬프트 디자인
```
Summarize this academic paper concisely in Korean.

Title: {paper.title}
Authors: {paper.authors.join(', ')}
Abstract: {paper.abstract}

Provide:
1. A 3-5 sentence summary
2. Key findings (as bullet points)
3. A brief comment on potential research relevance

Format your response as JSON:
{
  "summary": "...",
  "keyFindings": ["...", "..."],
  "relevance": "..."
}
```

### Markdown 출력 형식
```markdown
## 📄 {paper.title}
**Authors**: {authors} | **Year**: {year} | **Source**: {source}

### Summary
{summary}

### Key Findings
- {keyFinding1}
- {keyFinding2}

### Relevance
{relevance}

---
```

- **엣지 케이스**:
  - LLM 응답이 JSON 파싱 불가: 원본 텍스트를 summary에 넣고 나머지는 빈 배열
  - 빈 abstract: title만으로 요약 시도
  - Ollama 서버 다운: 에러 반환 (fallback 없음)
  - 매우 긴 abstract: 처음 2000자만 사용

## Acceptance Criteria
- [x] 단일 논문 요약 생성 정상 동작
- [x] 여러 논문 일괄 요약 동작
- [x] JSON 파싱 성공 시 구조화된 PaperSummary 반환
- [x] JSON 파싱 실패 시 graceful fallback
- [x] 마크다운 변환 정상 동작
- [x] 에러 핸들링 (서버 다운, 타임아웃)
- [x] 테스트에서 Ollama 응답 모킹
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:50:00Z
- **Files Created**:
  - `src/lib/summarize-service.ts` — summarizePaper(), summarizePapers(), summaryToMarkdown(), PaperSummary interface
  - `tests/summarize-service.test.ts` — 13 tests
- **Test Summary**: 13/13 passed (summarizePaper: 8, summarizePapers: 2, summaryToMarkdown: 3)
