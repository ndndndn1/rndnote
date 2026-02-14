import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PaperCard } from '@/components/search/paper-card';
import { SaveToNoteDialog } from '@/components/search/save-to-note-dialog';
import type { Paper } from '@/types';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

const samplePaper: Paper = {
  id: 'paper-1',
  externalId: '2301.00001',
  source: 'arxiv',
  title: 'Deep Learning for Climate',
  authors: ['Alice Smith', 'Bob Jones'],
  abstract: 'A novel approach...',
  year: 2024,
  url: 'https://arxiv.org/abs/2301.00001',
};

beforeEach(() => {
  mockFetch.mockReset();
});

describe('PaperCard - Save to Note button', () => {
  it('should render Save button', () => {
    render(<PaperCard paper={samplePaper} />);
    expect(screen.getByText('Save')).toBeDefined();
  });

  it('should render Save to Note button', () => {
    render(
      <PaperCard
        paper={samplePaper}
        onSaveToNote={vi.fn()}
      />
    );
    expect(screen.getByText('Save to Note')).toBeDefined();
  });

  it('should call onSaveToNote when Save to Note is clicked', () => {
    const onSaveToNote = vi.fn();
    render(
      <PaperCard
        paper={samplePaper}
        onSave={vi.fn()}
        onSaveToNote={onSaveToNote}
      />
    );
    fireEvent.click(screen.getByText('Save to Note'));
    expect(onSaveToNote).toHaveBeenCalledWith(samplePaper);
  });

  it('should display paper title, authors, and year', () => {
    render(<PaperCard paper={samplePaper} />);
    expect(screen.getByText('Deep Learning for Climate')).toBeDefined();
    expect(screen.getByText(/Alice Smith, Bob Jones/)).toBeDefined();
    expect(screen.getByText(/2024/)).toBeDefined();
  });
});

describe('SaveToNoteDialog', () => {
  it('should not render when closed', () => {
    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={false}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );
    expect(screen.queryByText('Save Paper to Note')).toBeNull();
  });

  it('should render when open', () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );
    expect(screen.getByText('Save Paper to Note')).toBeDefined();
  });

  it('should load and display note list', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [
          { id: 'note-1', title: 'Research Note A', tags: [], paperIds: [], createdAt: '', updatedAt: '' },
          { id: 'note-2', title: 'Research Note B', tags: [], paperIds: [], createdAt: '', updatedAt: '' },
        ],
        total: 2,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Research Note A')).toBeDefined();
      expect(screen.getByText('Research Note B')).toBeDefined();
    });
  });

  it('should show Create New Note option', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Create New Note')).toBeDefined();
    });
  });

  it('should have AI Summary checkbox checked by default', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    await waitFor(() => {
      const checkbox = screen.getByLabelText('Generate AI Summary') as HTMLInputElement;
      expect(checkbox.checked).toBe(true);
    });
  });

  it('should call onClose when Cancel is clicked', async () => {
    const onClose = vi.fn();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={onClose}
        onComplete={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Cancel')).toBeDefined();
    });

    fireEvent.click(screen.getByText('Cancel'));
    expect(onClose).toHaveBeenCalled();
  });

  it('should call save-to-note API and onComplete on success', async () => {
    const onComplete = vi.fn();

    // Mock notes list
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={vi.fn()}
        onComplete={onComplete}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Create New Note')).toBeDefined();
    });

    // Select "Create New Note" (should be selected by default if only option)
    fireEvent.click(screen.getByText('Create New Note'));

    // Mock save-to-note API
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          note: { id: 'new-note', title: 'Deep Learning for Climate', content: '', tags: [], paperIds: ['paper-1'], createdAt: '', updatedAt: '' },
          paper: samplePaper,
        },
      }),
    });

    fireEvent.click(screen.getByText('Save to Note'));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalled();
    });
  });

  it('should show loading state while saving', async () => {
    let resolvePromise: (value: unknown) => void;
    const pendingPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Create New Note')).toBeDefined();
    });

    fireEvent.click(screen.getByText('Create New Note'));

    mockFetch.mockImplementationOnce(() => pendingPromise);

    fireEvent.click(screen.getByText('Save to Note'));

    await waitFor(() => {
      expect(screen.getByText(/saving|generating/i)).toBeDefined();
    });

    // Cleanup
    resolvePromise!({
      ok: true,
      json: async () => ({ success: true, data: { note: {}, paper: {} } }),
    });
  });

  it('should show error when API fails', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
        total: 0,
        page: 1,
        pageSize: 50,
      }),
    });

    render(
      <SaveToNoteDialog
        paper={samplePaper}
        isOpen={true}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Create New Note')).toBeDefined();
    });

    fireEvent.click(screen.getByText('Create New Note'));

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: 'Server error' }),
    });

    fireEvent.click(screen.getByText('Save to Note'));

    await waitFor(() => {
      expect(screen.getByText(/error|failed/i)).toBeDefined();
    });
  });
});
