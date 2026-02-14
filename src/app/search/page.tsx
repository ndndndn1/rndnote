'use client';

import { useState } from 'react';
import { SearchForm } from '@/components/search/search-form';
import { PaperCard } from '@/components/search/paper-card';
import { SaveToNoteDialog } from '@/components/search/save-to-note-dialog';
import type { Paper } from '@/types';

export default function SearchPage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastQuery, setLastQuery] = useState('');
  const [lastSource, setLastSource] = useState('all');
  const [dialogPaper, setDialogPaper] = useState<Paper | null>(null);
  const pageSize = 10;

  async function handleSearch(query: string, source: string, p = 1) {
    setIsLoading(true);
    setError(null);
    setLastQuery(query);
    setLastSource(source);
    setPage(p);

    try {
      const params = new URLSearchParams({
        q: query,
        source,
        page: String(p),
        pageSize: String(pageSize),
      });
      const res = await fetch(`/api/papers/search?${params}`);
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Search failed');
        setPapers([]);
        setTotal(0);
      } else {
        setPapers(json.data);
        setTotal(json.total);
      }
    } catch {
      setError('Network error. Please try again.');
      setPapers([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSave(paper: Paper) {
    try {
      await fetch('/api/papers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paper),
      });
    } catch {
      // Silently fail save
    }
  }

  function handleSaveToNote(paper: Paper) {
    setDialogPaper(paper);
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900">Paper Search</h1>
      <div className="mt-4">
        <SearchForm onSearch={handleSearch} isLoading={isLoading} />
      </div>

      {isLoading && (
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-md bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            onClick={() => handleSearch(lastQuery, lastSource)}
            className="mt-2 text-sm font-medium text-red-700 underline"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && papers.length === 0 && lastQuery && (
        <p className="mt-6 text-gray-500">No results found.</p>
      )}

      {!isLoading && papers.length > 0 && (
        <div className="mt-6 space-y-4">
          {papers.map((paper) => (
            <PaperCard
              key={paper.id}
              paper={paper}
              onSave={handleSave}
              onSaveToNote={handleSaveToNote}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center gap-4">
          <button
            onClick={() => handleSearch(lastQuery, lastSource, page - 1)}
            disabled={page <= 1}
            className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => handleSearch(lastQuery, lastSource, page + 1)}
            disabled={page >= totalPages}
            className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {dialogPaper && (
        <SaveToNoteDialog
          paper={dialogPaper}
          isOpen={true}
          onClose={() => setDialogPaper(null)}
          onComplete={() => setDialogPaper(null)}
        />
      )}
    </div>
  );
}
