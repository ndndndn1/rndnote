# Project DAG: Agent-Friendly Interactive Research Note

## Objective
논문 검색과 human-loop를 통한 agent-friendly 인터랙티브 연구노트 개발

## Phase 2 Objective
로컬 LLM과 대화하며 아이디어 확장. search save한 것 요약과 함께 note에 반영. note save한 것 home dashboard에 반영

## Architecture Overview

### Tech Stack
- **Runtime**: Node.js + TypeScript
- **Framework**: Next.js 14 (App Router)
- **Database**: better-sqlite3 (lightweight, zero-config)
- **Styling**: Tailwind CSS + shadcn/ui
- **Paper APIs**: arXiv API, Semantic Scholar API
- **Local LLM**: Ollama (REST API)
- **Editor**: CodeMirror 6 + markdown preview
- **Agent Interface**: REST API (MCP-compatible patterns)

### Phase 2 New Concepts
1. **Ollama Client**: Local LLM integration via Ollama REST API
2. **Chat**: Conversational idea expansion within note context
3. **Paper Summary**: LLM-generated paper summaries
4. **Save-to-Note**: Paper search → summarize → note workflow
5. **Dashboard**: Home page with recent notes, papers, stats

## Phase 1 Dependency Graph (Completed)

```mermaid
graph TD
    T001[task-001: Project Scaffolding] --> T003[task-003: DB Setup]
    T002[task-002: Data Models] --> T003
    T002 --> T004[task-004: Paper Search Client]
    T001 --> T004
    T003 --> T006[task-006: Note CRUD API]
    T004 --> T007[task-007: Paper Search API Routes]
    T003 --> T007
    T006 --> T008[task-008: Human-Loop Mechanism]
    T006 --> T009[task-009: Agent API]
    T007 --> T009
    T008 --> T009
    T001 --> T010[task-010: UI Layout Shell]
    T007 --> T011[task-011: Paper Search UI]
    T010 --> T011
    T006 --> T012[task-012: Note Editor UI]
    T010 --> T012
    T008 --> T013[task-013: Human-Loop UI]
    T010 --> T013
    T006 --> T005[task-005: Note-Paper Linking]
    T007 --> T005
    T011 --> T014[task-014: E2E Integration]
    T012 --> T014
    T013 --> T014
    T009 --> T014
    T005 --> T014
```

## Phase 2 Dependency Graph (Current)

```mermaid
graph TD
    %% Feature 1: Local LLM Chat
    T015[task-015: Ollama Client] --> T016[task-016: Chat Service & API]
    T016 --> T017[task-017: Chat UI Panel]

    %% Feature 2: Paper → Summary → Note
    T015 --> T018[task-018: Paper Summarization]
    T018 --> T019[task-019: Save-to-Note API]
    T019 --> T020[task-020: Enhanced Search UI]

    %% Feature 3: Home Dashboard
    T021[task-021: Dashboard Data API] --> T022[task-022: Dashboard UI]

    %% Cross-feature (implicit): T017 depends on existing Note Editor (done)
    %% T020 depends on existing Search UI (done)
    %% T022 depends on existing layout (done)
```

## Progress Tracker

### Phase 1 (Completed)
| Task | Name | Status | Location |
|------|------|--------|----------|
| 001 | Project Scaffolding | done | done/ |
| 002 | Data Models & Interfaces | done | done/ |
| 003 | Database Setup & Migrations | done | done/ |
| 004 | Paper Search API Client | done | done/ |
| 005 | Note-Paper Linking Service | done | done/ |
| 006 | Note CRUD API Routes | done | done/ |
| 007 | Paper Search API Routes | done | done/ |
| 008 | Human-Loop Mechanism | done | done/ |
| 009 | Agent API | done | done/ |
| 010 | UI Layout Shell | done | done/ |
| 011 | Paper Search UI | done | done/ |
| 012 | Note Editor UI | done | done/ |
| 013 | Human-Loop UI | done | done/ |
| 014 | E2E Integration Tests | done | done/ |

### Phase 2 (Current)
| Task | Name | Status | Location |
|------|------|--------|----------|
| 015 | Ollama Client Library | queued | queue/ |
| 016 | Chat Service & API Routes | pending | pending/ |
| 017 | Chat UI Panel | pending | pending/ |
| 018 | Paper Summarization Service | pending | pending/ |
| 019 | Save-to-Note Workflow API | pending | pending/ |
| 020 | Enhanced Search UI | pending | pending/ |
| 021 | Dashboard Data API | queued | queue/ |
| 022 | Home Dashboard UI | pending | pending/ |
