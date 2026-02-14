import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Dashboard from '@/app/page';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

const mockDashboardData = {
  recentNotes: [
    { id: 'n1', title: 'Research on Transformers', content: '', tags: ['ML', 'NLP'], paperIds: [], createdAt: '2024-01-01T10:00:00Z', updatedAt: '2024-01-01T12:00:00Z' },
    { id: 'n2', title: 'CV Literature Review', content: '', tags: ['CV'], paperIds: [], createdAt: '2024-01-01T08:00:00Z', updatedAt: '2024-01-01T09:00:00Z' },
  ],
  recentPapers: [
    { id: 'p1', externalId: 'ext1', source: 'arxiv', title: 'Attention Is All You Need', authors: ['Vaswani'], abstract: '', year: 2017, url: 'https://arxiv.org/abs/1706.03762' },
  ],
  stats: {
    totalNotes: 12,
    totalPapers: 34,
    totalTags: 8,
    pendingActions: 2,
  },
  tagCloud: [
    { tag: 'ML', count: 5 },
    { tag: 'NLP', count: 3 },
    { tag: 'CV', count: 2 },
  ],
};

beforeEach(() => {
  mockFetch.mockReset();
});

describe('Dashboard', () => {
  it('should show loading state initially', () => {
    mockFetch.mockImplementation(() => new Promise(() => {}));
    render(<Dashboard />);
    expect(screen.getByText(/loading/i)).toBeDefined();
  });

  it('should display stat cards with correct numbers', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockDashboardData }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('12')).toBeDefined();
      expect(screen.getByText('34')).toBeDefined();
      expect(screen.getByText('8')).toBeDefined();
      expect(screen.getByText('2')).toBeDefined();
    });
  });

  it('should display stat card labels', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockDashboardData }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Notes')).toBeDefined();
      expect(screen.getByText('Papers')).toBeDefined();
      expect(screen.getByText('Tags')).toBeDefined();
      expect(screen.getByText('Pending Actions')).toBeDefined();
    });
  });

  it('should display recent notes', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockDashboardData }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Research on Transformers')).toBeDefined();
      expect(screen.getByText('CV Literature Review')).toBeDefined();
    });
  });

  it('should display recent papers', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockDashboardData }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Attention Is All You Need')).toBeDefined();
    });
  });

  it('should display tag cloud', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockDashboardData }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Tag Cloud')).toBeDefined();
      // Tags appear in multiple places (tag preview and tag cloud), use getAllByText
      expect(screen.getAllByText(/ML/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/NLP/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/CV/).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('should show empty state when no data', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          recentNotes: [],
          recentPapers: [],
          stats: { totalNotes: 0, totalPapers: 0, totalTags: 0, pendingActions: 0 },
          tagCloud: [],
        },
      }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText(/get started/i)).toBeDefined();
    });
  });

  it('should show error state and retry button', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText(/error|failed/i)).toBeDefined();
      expect(screen.getByText(/retry/i)).toBeDefined();
    });
  });

  it('should display relative time for notes', async () => {
    // Use a very recent date
    const now = new Date().toISOString();
    const data = {
      ...mockDashboardData,
      recentNotes: [
        { id: 'n1', title: 'Just Now Note', content: '', tags: [], paperIds: [], createdAt: now, updatedAt: now },
      ],
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Just Now Note')).toBeDefined();
      // Should have "just now" time indicator next to the note
      expect(screen.getByText('just now')).toBeDefined();
    });
  });

  it('should link notes to their edit pages', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockDashboardData }),
    });

    render(<Dashboard />);

    await waitFor(() => {
      const link = screen.getByText('Research on Transformers').closest('a');
      expect(link).toBeDefined();
      expect(link?.getAttribute('href')).toBe('/notes/n1');
    });
  });
});
