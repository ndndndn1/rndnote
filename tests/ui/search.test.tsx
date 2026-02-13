import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SearchForm } from '@/components/search/search-form';
import { PaperCard } from '@/components/search/paper-card';
import type { Paper } from '@/types';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/search',
}));

const samplePaper: Paper = {
  id: 'paper-1',
  externalId: '1706.03762',
  source: 'arxiv',
  title: 'Attention Is All You Need',
  authors: ['Vaswani, A.', 'Shazeer, N.', 'Parmar, N.'],
  abstract:
    'The dominant sequence transduction models are based on complex recurrent or convolutional neural networks.',
  year: 2017,
  url: 'http://arxiv.org/abs/1706.03762',
  pdfUrl: 'http://arxiv.org/pdf/1706.03762',
};

describe('Paper Search UI', () => {
  describe('SearchForm', () => {
    it('should render search input and button', () => {
      render(<SearchForm onSearch={vi.fn()} />);
      expect(screen.getByPlaceholderText(/search/i)).toBeTruthy();
      expect(screen.getByRole('button', { name: /search/i })).toBeTruthy();
    });

    it('should render source selector', () => {
      render(<SearchForm onSearch={vi.fn()} />);
      expect(screen.getByText('All')).toBeTruthy();
      expect(screen.getByText('arXiv')).toBeTruthy();
      expect(screen.getByText('Semantic Scholar')).toBeTruthy();
    });

    it('should call onSearch with query and source', () => {
      const onSearch = vi.fn();
      render(<SearchForm onSearch={onSearch} />);

      const input = screen.getByPlaceholderText(/search/i);
      fireEvent.change(input, { target: { value: 'transformer' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      expect(onSearch).toHaveBeenCalledWith('transformer', 'all');
    });

    it('should not submit with empty query', () => {
      const onSearch = vi.fn();
      render(<SearchForm onSearch={onSearch} />);
      fireEvent.click(screen.getByRole('button', { name: /search/i }));
      expect(onSearch).not.toHaveBeenCalled();
    });

    it('should allow changing source', () => {
      const onSearch = vi.fn();
      render(<SearchForm onSearch={onSearch} />);

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: 'arxiv' } });

      const input = screen.getByPlaceholderText(/search/i);
      fireEvent.change(input, { target: { value: 'test' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      expect(onSearch).toHaveBeenCalledWith('test', 'arxiv');
    });
  });

  describe('PaperCard', () => {
    it('should render paper title', () => {
      render(<PaperCard paper={samplePaper} />);
      expect(screen.getByText('Attention Is All You Need')).toBeTruthy();
    });

    it('should render authors', () => {
      render(<PaperCard paper={samplePaper} />);
      expect(screen.getByText(/Vaswani/)).toBeTruthy();
    });

    it('should render year', () => {
      render(<PaperCard paper={samplePaper} />);
      expect(screen.getByText(/2017/)).toBeTruthy();
    });

    it('should render source badge', () => {
      render(<PaperCard paper={samplePaper} />);
      expect(screen.getByText(/arxiv/i)).toBeTruthy();
    });

    it('should render abstract preview', () => {
      render(<PaperCard paper={samplePaper} />);
      expect(screen.getByText(/dominant sequence/)).toBeTruthy();
    });

    it('should render PDF link when pdfUrl exists', () => {
      render(<PaperCard paper={samplePaper} />);
      const pdfLink = screen.getByText(/PDF/i);
      expect(pdfLink).toBeTruthy();
      expect(pdfLink.closest('a')?.getAttribute('href')).toBe(
        'http://arxiv.org/pdf/1706.03762'
      );
    });

    it('should not render PDF link when pdfUrl is absent', () => {
      const { pdfUrl, ...paperNoPdf } = samplePaper;
      render(<PaperCard paper={paperNoPdf as Paper} />);
      expect(screen.queryByText(/PDF/i)).toBeNull();
    });

    it('should render Save button', () => {
      render(<PaperCard paper={samplePaper} />);
      expect(screen.getByRole('button', { name: /save/i })).toBeTruthy();
    });
  });
});
