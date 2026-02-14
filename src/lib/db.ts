import Database from 'better-sqlite3';
import path from 'path';
import type { Note, Paper, AgentAction, Conversation, Message } from '@/types';

const DB_PATH = path.join(process.cwd(), 'data', 'rndnote.db');

let instance: Database.Database | null = null;

export function createDb(dbPath: string = DB_PATH): Database.Database {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

export function getDb(): Database.Database {
  if (!instance) {
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    instance = createDb(DB_PATH);
    runMigrations(instance);
  }
  return instance;
}

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      paper_ids TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS papers (
      id TEXT PRIMARY KEY,
      external_id TEXT NOT NULL,
      source TEXT NOT NULL CHECK(source IN ('arxiv', 'semantic_scholar')),
      title TEXT NOT NULL,
      authors TEXT NOT NULL DEFAULT '[]',
      abstract TEXT NOT NULL DEFAULT '',
      year INTEGER NOT NULL,
      doi TEXT,
      url TEXT NOT NULL,
      pdf_url TEXT
    );

    CREATE TABLE IF NOT EXISTS agent_actions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      description TEXT NOT NULL,
      payload TEXT NOT NULL DEFAULT '{}',
      result TEXT,
      created_at TEXT NOT NULL,
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      note_id TEXT,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('system', 'user', 'assistant')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );
  `);
}

// snake_case ↔ camelCase conversion

export function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

export function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

// Row ↔ Model converters

export interface NoteRow {
  [key: string]: unknown;
  id: string;
  title: string;
  content: string;
  tags: string;
  paper_ids: string;
  created_at: string;
  updated_at: string;
}

export function noteToRow(note: Note): NoteRow {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    tags: JSON.stringify(note.tags),
    paper_ids: JSON.stringify(note.paperIds),
    created_at: note.createdAt,
    updated_at: note.updatedAt,
  };
}

export function rowToNote(row: Record<string, unknown>): Note {
  return {
    id: row.id as string,
    title: row.title as string,
    content: row.content as string,
    tags: JSON.parse(row.tags as string),
    paperIds: JSON.parse(row.paper_ids as string),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export interface PaperRow {
  [key: string]: unknown;
  id: string;
  external_id: string;
  source: string;
  title: string;
  authors: string;
  abstract: string;
  year: number;
  doi?: string;
  url: string;
  pdf_url?: string;
}

export function paperToRow(paper: Paper): PaperRow {
  return {
    id: paper.id,
    external_id: paper.externalId,
    source: paper.source,
    title: paper.title,
    authors: JSON.stringify(paper.authors),
    abstract: paper.abstract,
    year: paper.year,
    doi: paper.doi,
    url: paper.url,
    pdf_url: paper.pdfUrl,
  };
}

export function rowToPaper(row: Record<string, unknown>): Paper {
  const paper: Paper = {
    id: row.id as string,
    externalId: row.external_id as string,
    source: row.source as 'arxiv' | 'semantic_scholar',
    title: row.title as string,
    authors: JSON.parse(row.authors as string),
    abstract: row.abstract as string,
    year: row.year as number,
    url: row.url as string,
  };
  if (row.doi != null) paper.doi = row.doi as string;
  if (row.pdf_url != null) paper.pdfUrl = row.pdf_url as string;
  return paper;
}

export interface AgentActionRow {
  [key: string]: unknown;
  id: string;
  type: string;
  status: string;
  description: string;
  payload: string;
  result?: string;
  created_at: string;
  resolved_at?: string;
}

export function agentActionToRow(action: AgentAction): AgentActionRow {
  return {
    id: action.id,
    type: action.type,
    status: action.status,
    description: action.description,
    payload: JSON.stringify(action.payload),
    result: action.result ? JSON.stringify(action.result) : undefined,
    created_at: action.createdAt,
    resolved_at: action.resolvedAt,
  };
}

export function rowToAgentAction(row: Record<string, unknown>): AgentAction {
  const action: AgentAction = {
    id: row.id as string,
    type: row.type as AgentAction['type'],
    status: row.status as AgentAction['status'],
    description: row.description as string,
    payload: JSON.parse(row.payload as string),
    createdAt: row.created_at as string,
  };
  if (row.result != null) action.result = JSON.parse(row.result as string);
  if (row.resolved_at != null) action.resolvedAt = row.resolved_at as string;
  return action;
}

// Conversation row converters

export interface ConversationRow {
  [key: string]: unknown;
  id: string;
  note_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export function rowToConversation(row: Record<string, unknown>): Conversation {
  const conv: Conversation = {
    id: row.id as string,
    title: row.title as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
  if (row.note_id != null) conv.noteId = row.note_id as string;
  return conv;
}

// Message row converters

export interface MessageRow {
  [key: string]: unknown;
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  created_at: string;
}

export function rowToMessage(row: Record<string, unknown>): Message {
  return {
    id: row.id as string,
    conversationId: row.conversation_id as string,
    role: row.role as Message['role'],
    content: row.content as string,
    createdAt: row.created_at as string,
  };
}
