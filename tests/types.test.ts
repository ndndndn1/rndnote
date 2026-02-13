import { describe, it, expect } from 'vitest';
import {
  type Note,
  type Paper,
  type AgentAction,
  type AgentActionType,
  type AgentActionStatus,
  type ApiResponse,
  type PaginatedResponse,
  validateNote,
  validatePaper,
  validateAgentAction,
} from '@/types';

describe('Core Data Models & TypeScript Interfaces', () => {
  describe('Note interface', () => {
    const validNote: Note = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Research on Transformers',
      content: '# Transformers\n\nAttention is all you need.',
      tags: ['nlp', 'deep-learning'],
      paperIds: ['paper-1', 'paper-2'],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
    };

    it('should accept a valid note object', () => {
      expect(validateNote(validNote)).toBe(true);
    });

    it('should reject note with empty id', () => {
      expect(validateNote({ ...validNote, id: '' })).toBe(false);
    });

    it('should reject note with missing title', () => {
      const { title, ...rest } = validNote;
      expect(validateNote(rest as Note)).toBe(false);
    });

    it('should accept note with empty tags and paperIds', () => {
      expect(validateNote({ ...validNote, tags: [], paperIds: [] })).toBe(true);
    });

    it('should reject non-object values', () => {
      expect(validateNote(null)).toBe(false);
      expect(validateNote(undefined)).toBe(false);
      expect(validateNote('string')).toBe(false);
      expect(validateNote(42)).toBe(false);
    });
  });

  describe('Paper interface', () => {
    const validPaper: Paper = {
      id: '660e8400-e29b-41d4-a716-446655440000',
      externalId: '2106.09685',
      source: 'arxiv',
      title: 'Attention Is All You Need',
      authors: ['Vaswani, A.', 'Shazeer, N.'],
      abstract: 'The dominant sequence transduction models...',
      year: 2017,
      url: 'https://arxiv.org/abs/1706.03762',
    };

    it('should accept a valid paper object', () => {
      expect(validatePaper(validPaper)).toBe(true);
    });

    it('should accept paper with optional fields', () => {
      expect(
        validatePaper({
          ...validPaper,
          doi: '10.1234/test',
          pdfUrl: 'https://arxiv.org/pdf/1706.03762',
        })
      ).toBe(true);
    });

    it('should reject paper with invalid source', () => {
      expect(validatePaper({ ...validPaper, source: 'google' })).toBe(false);
    });

    it('should reject paper with empty id', () => {
      expect(validatePaper({ ...validPaper, id: '' })).toBe(false);
    });

    it('should reject paper with empty authors array', () => {
      expect(validatePaper({ ...validPaper, authors: [] })).toBe(false);
    });

    it('should accept semantic_scholar source', () => {
      expect(
        validatePaper({ ...validPaper, source: 'semantic_scholar' })
      ).toBe(true);
    });

    it('should reject non-object values', () => {
      expect(validatePaper(null)).toBe(false);
      expect(validatePaper(undefined)).toBe(false);
    });
  });

  describe('AgentAction interface', () => {
    const validAction: AgentAction = {
      id: '770e8400-e29b-41d4-a716-446655440000',
      type: 'create_note',
      status: 'pending',
      description: 'Create a new research note about transformers',
      payload: { title: 'Transformers', content: '# Intro' },
      createdAt: '2026-01-01T00:00:00Z',
    };

    it('should accept a valid agent action', () => {
      expect(validateAgentAction(validAction)).toBe(true);
    });

    it('should accept action with optional result and resolvedAt', () => {
      expect(
        validateAgentAction({
          ...validAction,
          status: 'executed',
          result: { noteId: 'abc' },
          resolvedAt: '2026-01-01T01:00:00Z',
        })
      ).toBe(true);
    });

    it('should reject action with invalid type', () => {
      expect(
        validateAgentAction({ ...validAction, type: 'invalid_type' })
      ).toBe(false);
    });

    it('should reject action with invalid status', () => {
      expect(
        validateAgentAction({ ...validAction, status: 'unknown' })
      ).toBe(false);
    });

    it('should validate all AgentActionType values', () => {
      const types: AgentActionType[] = [
        'create_note',
        'update_note',
        'link_paper',
        'suggest_papers',
        'summarize',
      ];
      for (const type of types) {
        expect(validateAgentAction({ ...validAction, type })).toBe(true);
      }
    });

    it('should validate all AgentActionStatus values', () => {
      const statuses: AgentActionStatus[] = [
        'pending',
        'approved',
        'rejected',
        'executed',
      ];
      for (const status of statuses) {
        expect(validateAgentAction({ ...validAction, status })).toBe(true);
      }
    });

    it('should reject non-object values', () => {
      expect(validateAgentAction(null)).toBe(false);
      expect(validateAgentAction(undefined)).toBe(false);
    });
  });

  describe('ApiResponse type', () => {
    it('should allow success response with data', () => {
      const response: ApiResponse<string> = {
        success: true,
        data: 'hello',
      };
      expect(response.success).toBe(true);
      expect(response.data).toBe('hello');
    });

    it('should allow error response', () => {
      const response: ApiResponse<string> = {
        success: false,
        error: 'Not found',
      };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Not found');
    });
  });

  describe('PaginatedResponse type', () => {
    it('should include pagination fields', () => {
      const response: PaginatedResponse<Note> = {
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 10,
      };
      expect(response.total).toBe(0);
      expect(response.page).toBe(1);
      expect(response.pageSize).toBe(10);
    });
  });

  describe('Type exports', () => {
    it('should re-export all types from index.ts', () => {
      const fs = require('fs');
      const path = require('path');
      const indexContent = fs.readFileSync(
        path.resolve(__dirname, '../src/types/index.ts'),
        'utf-8'
      );
      expect(indexContent).toContain("from './note'");
      expect(indexContent).toContain("from './paper'");
      expect(indexContent).toContain("from './agent'");
    });
  });
});
