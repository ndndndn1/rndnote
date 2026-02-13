'use client';

import Link from 'next/link';
import type { Note } from '@/types';

interface NoteListProps {
  notes: Note[];
  total: number;
  onNewNote?: () => void;
}

export function NoteList({ notes, total, onNewNote }: NoteListProps) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">
          Notes ({total})
        </h2>
        {onNewNote ? (
          <button
            onClick={onNewNote}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            New Note
          </button>
        ) : (
          <Link
            href="/notes/new"
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            New Note
          </Link>
        )}
      </div>

      {notes.length === 0 ? (
        <p className="text-gray-500">No notes yet. Create your first note!</p>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <Link
              key={note.id}
              href={`/notes/${note.id}`}
              className="block rounded-lg border border-gray-200 p-4 hover:border-gray-300 hover:bg-gray-50"
            >
              <h3 className="font-medium text-gray-900">{note.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                {note.content.substring(0, 150)}
              </p>
              <div className="mt-2 flex gap-1.5">
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
