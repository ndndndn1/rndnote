# Project DAG: Agent-Friendly Interactive Research Note

## Objective
논문 검색과 human-loop를 통한 agent-friendly 인터랙티브 연구노트 개발

## Architecture Overview

### Tech Stack
- **Runtime**: Node.js + TypeScript
- **Framework**: Next.js 14 (App Router)
- **Database**: better-sqlite3 (lightweight, zero-config)
- **Styling**: Tailwind CSS + shadcn/ui
- **Paper APIs**: arXiv API, Semantic Scholar API
- **Editor**: CodeMirror 6 + markdown preview
- **Agent Interface**: REST API (MCP-compatible patterns)

### Core Concepts
1. **Note**: Markdown-based research note with metadata, tags, linked papers
2. **Paper**: Academic paper metadata (title, authors, abstract, DOI, URL)
3. **AgentAction**: A proposed action by an AI agent that requires human approval
4. **Human-Loop**: Queue-based mechanism where agents propose actions, humans approve/reject

### Key Features
- Search papers from arXiv and Semantic Scholar
- Create/edit/delete research notes in markdown
- Link papers to notes as references
- Agent API: external agents can search papers, read/write notes, propose actions
- Human-in-the-loop: agent actions require human approval before execution

## Dependency Graph (Mermaid)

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

## Progress Tracker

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
