import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NoteList } from '@/components/notes/note-list';
import { NoteEditor } from '@/components/notes/note-editor';
import type { Note } from '@/types';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/notes',
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const sampleNotes: Note[] = [
  {
    id: 'note-1',
    title: 'Transformer Research',
    content: '# Transformers\n\nAttention is all you need.',
    tags: ['nlp', 'deep-learning'],
    paperIds: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-02T00:00:00Z',
  },
  {
    id: 'note-2',
    title: 'Vision Models',
    content: '# Vision\n\nViT and beyond.',
    tags: ['cv'],
    paperIds: [],
    createdAt: '2026-01-03T00:00:00Z',
    updatedAt: '2026-01-04T00:00:00Z',
  },
];

describe('Note UI', () => {
  describe('NoteList', () => {
    it('should render note titles', () => {
      render(<NoteList notes={sampleNotes} total={2} />);
      expect(screen.getByText('Transformer Research')).toBeTruthy();
      expect(screen.getByText('Vision Models')).toBeTruthy();
    });

    it('should render tags as badges', () => {
      render(<NoteList notes={sampleNotes} total={2} />);
      expect(screen.getByText('nlp')).toBeTruthy();
      expect(screen.getByText('deep-learning')).toBeTruthy();
      expect(screen.getByText('cv')).toBeTruthy();
    });

    it('should render links to each note', () => {
      const { container } = render(
        <NoteList notes={sampleNotes} total={2} />
      );
      const links = container.querySelectorAll('a');
      const hrefs = Array.from(links).map((l) => l.getAttribute('href'));
      expect(hrefs).toContain('/notes/note-1');
      expect(hrefs).toContain('/notes/note-2');
    });

    it('should show empty message when no notes', () => {
      render(<NoteList notes={[]} total={0} />);
      expect(screen.getByText(/no notes/i)).toBeTruthy();
    });

    it('should have New Note button', () => {
      render(<NoteList notes={sampleNotes} total={2} />);
      expect(screen.getByText(/new note/i)).toBeTruthy();
    });
  });

  describe('NoteEditor', () => {
    const sampleNote = sampleNotes[0];

    it('should render title input with note title', () => {
      render(<NoteEditor note={sampleNote} onSave={vi.fn()} />);
      const titleInput = screen.getByDisplayValue('Transformer Research');
      expect(titleInput).toBeTruthy();
    });

    it('should render markdown textarea with content', () => {
      render(<NoteEditor note={sampleNote} onSave={vi.fn()} />);
      const textarea = screen.getByRole('textbox', { name: /content/i });
      expect(textarea).toBeTruthy();
    });

    it('should render save button', () => {
      render(<NoteEditor note={sampleNote} onSave={vi.fn()} />);
      expect(screen.getByRole('button', { name: /save/i })).toBeTruthy();
    });

    it('should call onSave with updated data when save is clicked', () => {
      const onSave = vi.fn();
      render(<NoteEditor note={sampleNote} onSave={onSave} />);

      const titleInput = screen.getByDisplayValue('Transformer Research');
      fireEvent.change(titleInput, { target: { value: 'Updated Title' } });
      fireEvent.click(screen.getByRole('button', { name: /save/i }));

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Updated Title' })
      );
    });

    it('should render tags', () => {
      render(<NoteEditor note={sampleNote} onSave={vi.fn()} />);
      expect(screen.getByText('nlp')).toBeTruthy();
      expect(screen.getByText('deep-learning')).toBeTruthy();
    });
  });
});
