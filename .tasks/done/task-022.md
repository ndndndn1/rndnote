# task-022
## ID: 022
## Name: Home Dashboard UI
## Depends: [021]
## Priority: medium
## Target: src/app/page.tsx (재작성)
## Test: tests/ui/dashboard.test.tsx

## Spec
홈 페이지를 대시보드로 변환하여 최근 노트, 저장된 논문, 통계를 표시한다.

- **입력**: GET /api/dashboard 응답
- **출력**: 리치 대시보드 UI

### 레이아웃
```
┌──────────────────────────────────────────────────────┐
│  Welcome to RndNote                                   │
│  Interactive Research Note                            │
├──────────────────────────────────────────────────────┤
│                                                      │
│  📊 Stats Cards (4-column grid)                      │
│  ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐            │
│  │ Notes │ │Papers │ │ Tags  │ │Actions│            │
│  │  12   │ │  34   │ │  8    │ │  2    │            │
│  └───────┘ └───────┘ └───────┘ └───────┘            │
│                                                      │
│  ┌─────────────────────┬────────────────────────┐    │
│  │ 📝 Recent Notes     │ 📄 Recent Papers        │    │
│  │ ─────────────────── │ ─────────────────────── │    │
│  │ Note A (2min ago)   │ Paper X (today)         │    │
│  │ Note B (1hr ago)    │ Paper Y (yesterday)     │    │
│  │ Note C (yesterday)  │ Paper Z (3 days ago)    │    │
│  │ ...                 │ ...                     │    │
│  │ [View All Notes →]  │ [View All Papers →]     │    │
│  └─────────────────────┴────────────────────────┘    │
│                                                      │
│  🏷️ Tag Cloud                                        │
│  [ML] [NLP] [transformer] [attention] [CV]           │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### 컴포넌트 구조
1. **StatCard**: 아이콘 + 라벨 + 숫자
2. **RecentNotesList**: 노트 제목 + 상대 시간 + 태그 미리보기 → 클릭 시 /notes/[id]
3. **RecentPapersList**: 논문 제목 + 저자 + 연도 → 클릭 시 URL 열기
4. **TagCloud**: 태그 chip 목록 (크기 비례 또는 카운트 뱃지) → 클릭 시 /notes?tag={tag}

### 데이터 페칭
- `useEffect` + `useState`로 `/api/dashboard` 호출
- 로딩 상태: 스켈레톤 UI
- 에러 상태: 재시도 버튼

### 상대 시간 표시
- "just now", "2 min ago", "1 hour ago", "yesterday", "3 days ago"
- 간단한 함수 구현 (외부 라이브러리 불필요)

- **엣지 케이스**:
  - 빈 DB: "Get started by creating a note or searching papers" 안내 메시지
  - 긴 노트 제목: truncation
  - 많은 태그: 상위 20개만 표시
  - 네트워크 에러: 에러 메시지 + 재시도

## Acceptance Criteria
- [x] 통계 카드 4개 정확한 숫자 표시
- [x] 최근 노트 5개 목록 표시 (클릭 → 노트 편집)
- [x] 최근 논문 5개 목록 표시
- [x] 태그 클라우드 표시 (클릭 → 노트 필터)
- [x] 상대 시간 표시 동작
- [x] 빈 상태 안내 메시지
- [x] 로딩/에러 상태 처리
- [x] 테스트 100% 통과, stub 없음

## Result
- **Completed**: 2026-02-13T08:58:00Z
- **Files Created**:
  - `tests/ui/dashboard.test.tsx` — 10 tests
- **Files Modified**:
  - `src/app/page.tsx` — full dashboard UI rewrite with stats, recent notes/papers, tag cloud, empty state
- **Test Summary**: 10/10 passed
