'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import type { Note, Paper } from '@/types';

interface DashboardData {
  recentNotes: Note[];
  recentPapers: Paper[];
  stats: {
    totalNotes: number;
    totalPapers: number;
    totalTags: number;
    pendingActions: number;
  };
  tagCloud: { tag: string; count: number }[];
}

function relativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return `${diffMin} min ago`;
  if (diffHr < 24) return `${diffHr} hour${diffHr > 1 ? 's' : ''} ago`;
  if (diffDay === 1) return 'yesterday';
  return `${diffDay} days ago`;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function loadData() {
    setIsLoading(true);
    setError(null);
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setData(json.data);
        } else {
          setError(json.error || 'Failed to load dashboard');
        }
      })
      .catch(() => setError('Failed to load dashboard data'))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900">RndNote</h1>
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900">RndNote</h1>
        <p className="mt-2 text-red-600">Error: {error}</p>
        <button
          onClick={loadData}
          className="mt-2 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const isEmpty = data.stats.totalNotes === 0 && data.stats.totalPapers === 0;

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="text-2xl font-bold text-gray-900">Welcome to RndNote</h1>
      <p className="text-gray-600">Interactive Research Note</p>

      {/* Stats Cards */}
      <div className="mt-6 grid grid-cols-4 gap-4">
        <StatCard label="Notes" value={data.stats.totalNotes} />
        <StatCard label="Papers" value={data.stats.totalPapers} />
        <StatCard label="Tags" value={data.stats.totalTags} />
        <StatCard label="Pending Actions" value={data.stats.pendingActions} />
      </div>

      {isEmpty ? (
        <div className="mt-8 rounded-lg border border-dashed border-gray-300 p-8 text-center">
          <p className="text-gray-500">
            Get started by creating a note or searching for papers.
          </p>
          <div className="mt-4 flex justify-center gap-4">
            <Link
              href="/notes"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Create Note
            </Link>
            <Link
              href="/search"
              className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              Search Papers
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Recent Notes & Papers */}
          <div className="mt-6 grid grid-cols-2 gap-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Recent Notes</h2>
              <div className="mt-3 space-y-2">
                {data.recentNotes.map((note) => (
                  <Link
                    key={note.id}
                    href={`/notes/${note.id}`}
                    className="flex items-center justify-between rounded-md border border-gray-200 px-3 py-2 hover:bg-gray-50"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {note.title}
                      </p>
                      {note.tags.length > 0 && (
                        <div className="mt-0.5 flex gap-1">
                          {note.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="ml-2 text-xs text-gray-400 whitespace-nowrap">
                      {relativeTime(note.updatedAt)}
                    </span>
                  </Link>
                ))}
              </div>
              <Link
                href="/notes"
                className="mt-2 inline-block text-sm text-blue-600 hover:underline"
              >
                View All Notes
              </Link>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-900">Recent Papers</h2>
              <div className="mt-3 space-y-2">
                {data.recentPapers.map((paper) => (
                  <a
                    key={paper.id}
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-md border border-gray-200 px-3 py-2 hover:bg-gray-50"
                  >
                    <p className="truncate text-sm font-medium text-gray-900">
                      {paper.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {paper.authors.slice(0, 3).join(', ')}
                      {paper.authors.length > 3 ? ' et al.' : ''} ({paper.year})
                    </p>
                  </a>
                ))}
              </div>
              <Link
                href="/search"
                className="mt-2 inline-block text-sm text-blue-600 hover:underline"
              >
                View All Papers
              </Link>
            </div>
          </div>

          {/* Tag Cloud */}
          {data.tagCloud.length > 0 && (
            <div className="mt-6">
              <h2 className="text-lg font-semibold text-gray-900">Tag Cloud</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.tagCloud.slice(0, 20).map(({ tag, count }) => (
                  <Link
                    key={tag}
                    href={`/notes?tag=${encodeURIComponent(tag)}`}
                    className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-gray-200"
                  >
                    {tag} <span className="text-xs text-gray-400">({count})</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-gray-200 p-4 text-center">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-600">{label}</p>
    </div>
  );
}
