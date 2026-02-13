# RndNote

Agent-friendly interactive research note for paper search and human-in-the-loop workflow.

## Features

- **Research Notes** — Create, edit, and manage research notes with tagging and paper linking
- **Paper Search** — Search papers from arXiv and Semantic Scholar with unified API
- **Agent Actions** — Human-in-the-loop agent system supporting create/update notes, link papers, suggest papers, and summarize actions with approve/reject workflow
- **Note-Paper Linking** — Associate papers with notes for organized research tracking

## Setup

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
git clone <repository-url>
cd rndnote
npm install
```

### Run

```bash
# Development server (http://localhost:3000)
npm run dev

# Production build & start
npm run build
npm start
```

SQLite DB 파일(`data/rndnote.db`)은 첫 실행 시 자동 생성되며, 별도 DB 설치가 필요 없습니다.

### Test

```bash
npm test            # 전체 테스트 실행
npm run test:watch  # watch 모드
```

## Usage

### Web UI

| 페이지 | 경로 | 설명 |
|--------|------|------|
| Home | `/` | 메인 대시보드 |
| Notes | `/notes` | 노트 목록 조회, 새 노트 작성 |
| Note Detail | `/notes/:id` | 노트 편집, 연결된 논문 확인 |
| Paper Search | `/search` | arXiv / Semantic Scholar 논문 검색 |
| Agent | `/agent` | 에이전트 액션 목록, 승인/거절 처리 |

### API 사용 예시

**노트 생성**
```bash
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title": "Transformer 정리", "content": "Attention is all you need...", "tags": ["nlp", "transformer"]}'
```

**논문 검색**
```bash
# arXiv에서 검색
curl "http://localhost:3000/api/papers/search?q=attention+mechanism&source=arxiv"

# Semantic Scholar에서 검색
curl "http://localhost:3000/api/papers/search?q=attention+mechanism&source=semantic_scholar"

# 전체 소스 통합 검색
curl "http://localhost:3000/api/papers/search?q=attention+mechanism"
```

**에이전트 커맨드 (Agent API)**
```bash
# 논문 검색
curl -X POST http://localhost:3000/api/agent \
  -H "Content-Type: application/json" \
  -d '{"command": "search_papers", "params": {"query": "LLM reasoning", "source": "arxiv"}}'

# 노트 목록 조회
curl -X POST http://localhost:3000/api/agent \
  -H "Content-Type: application/json" \
  -d '{"command": "list_notes", "params": {}}'

# 액션 제안 (Human-in-the-loop)
curl -X POST http://localhost:3000/api/agent \
  -H "Content-Type: application/json" \
  -d '{"command": "propose_action", "params": {"type": "create_note", "description": "LLM 논문 요약 노트 생성", "payload": {"title": "LLM Survey"}}}'

# 액션 승인 / 거절
curl -X POST http://localhost:3000/api/agent/actions/<action-id>/approve
curl -X POST http://localhost:3000/api/agent/actions/<action-id>/reject
```

**Agent Commands**: `search_papers`, `get_note`, `list_notes`, `propose_action`, `get_actions`

**Agent Action Types**: `create_note`, `update_note`, `link_paper`, `suggest_papers`, `summarize`

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: SQLite (better-sqlite3, WAL mode)
- **Styling**: Tailwind CSS
- **Testing**: Vitest + Testing Library

## Project Structure

```
src/
├── app/                    # Next.js App Router pages & API routes
│   ├── api/
│   │   ├── notes/          # Notes CRUD API
│   │   ├── papers/         # Papers CRUD & search API
│   │   └── agent/          # Agent actions & approve/reject API
│   ├── notes/              # Notes UI pages
│   ├── search/             # Paper search page
│   └── agent/              # Agent action dashboard
├── components/
│   ├── layout/             # Header, Sidebar
│   ├── notes/              # NoteList, NoteEditor
│   ├── search/             # SearchForm, PaperCard
│   └── agent/              # ActionCard, ActionList
├── lib/
│   ├── db.ts               # SQLite connection & migrations
│   ├── note-service.ts     # Note CRUD operations
│   ├── paper-service.ts    # Paper CRUD operations
│   ├── paper-search.ts     # arXiv & Semantic Scholar search
│   ├── note-paper-link.ts  # Note-Paper association logic
│   ├── agent-action-service.ts  # Agent action CRUD
│   └── agent-api.ts        # Agent API integration
└── types/                  # TypeScript type definitions
    ├── note.ts
    ├── paper.ts
    └── agent.ts
tests/
├── *.test.ts               # Unit & integration tests
├── ui/                     # Component tests
└── e2e/                    # End-to-end tests
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET/POST | `/api/notes` | List / Create notes |
| GET/PUT/DELETE | `/api/notes/:id` | Get / Update / Delete note |
| GET/POST | `/api/papers` | List / Save papers |
| GET/DELETE | `/api/papers/:id` | Get / Delete paper |
| GET | `/api/papers/search` | Search papers (arXiv, Semantic Scholar) |
| POST | `/api/agent` | Submit agent request |
| GET/POST | `/api/agent/actions` | List / Create agent actions |
| GET | `/api/agent/actions/:id` | Get agent action detail |
| POST | `/api/agent/actions/:id/approve` | Approve agent action |
| POST | `/api/agent/actions/:id/reject` | Reject agent action |
