'use client';

import { useState } from 'react';

interface SearchFormProps {
  onSearch: (query: string, source: string) => void;
  isLoading?: boolean;
}

export function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('all');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim() === '') return;
    onSearch(query.trim(), source);
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-3">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search papers..."
        className="flex-1 rounded-md border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      <select
        value={source}
        onChange={(e) => setSource(e.target.value)}
        className="rounded-md border border-gray-300 px-3 py-2 text-sm"
      >
        <option value="all">All</option>
        <option value="arxiv">arXiv</option>
        <option value="semantic_scholar">Semantic Scholar</option>
      </select>
      <button
        type="submit"
        disabled={isLoading}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        Search
      </button>
    </form>
  );
}
