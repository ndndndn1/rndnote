# task-003
## ID: 003
## Name: SQLite Database Setup & Migrations
## Depends: [001, 002]
## Priority: high
## Target: src/lib/db.ts, src/lib/migrations.ts
## Test: tests/db.test.ts

## Spec
better-sqlite3를 사용하여 SQLite 데이터베이스를 설정하고 마이그레이션을 수행한다.

- **입력**: task-002의 데이터 모델 인터페이스
- **출력**: 초기화된 SQLite DB, CRUD 헬퍼 함수
- **세부사항**:
  - DB 파일 위치: `data/rndnote.db` (gitignore에 추가)
  - 테이블 스키마:
    ```sql
    CREATE TABLE notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',  -- JSON array
      paper_ids TEXT NOT NULL DEFAULT '[]',  -- JSON array
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE papers (
      id TEXT PRIMARY KEY,
      external_id TEXT NOT NULL,
      source TEXT NOT NULL CHECK(source IN ('arxiv', 'semantic_scholar')),
      title TEXT NOT NULL,
      authors TEXT NOT NULL DEFAULT '[]',  -- JSON array
      abstract TEXT NOT NULL DEFAULT '',
      year INTEGER NOT NULL,
      doi TEXT,
      url TEXT NOT NULL,
      pdf_url TEXT
    );

    CREATE TABLE agent_actions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      description TEXT NOT NULL,
      payload TEXT NOT NULL DEFAULT '{}',  -- JSON
      result TEXT,  -- JSON, nullable
      created_at TEXT NOT NULL,
      resolved_at TEXT
    );
    ```
  - `getDb()`: 싱글톤 패턴으로 DB 인스턴스 반환
  - `runMigrations()`: 앱 시작 시 테이블 생성 (IF NOT EXISTS)
  - snake_case ↔ camelCase 변환 유틸리티

- **엣지 케이스**:
  - DB 파일 없을 때 자동 생성
  - 이미 존재하는 테이블에 migration 재실행 시 에러 없음

## Acceptance Criteria
- [x] `getDb()` 호출 시 SQLite DB 인스턴스 반환
- [x] `runMigrations()` 실행 시 3개 테이블 생성
- [x] 재실행 시 에러 없음 (idempotent)
- [x] snake_case ↔ camelCase 변환 정상 동작
- [x] 테스트에서 in-memory DB 사용하여 격리
- [x] 테스트 100% 통과, stub 없음

## Result
- **Status**: DONE
- **Completed**: 2026-02-13T07:54:00Z
- **Test Summary**: 21/21 passed (tests/db.test.ts)
- **Notes**: DB + migrations in src/lib/db.ts (combined for simplicity). Row ↔ Model converters handle JSON serialization of arrays/objects. data/ added to .gitignore.
