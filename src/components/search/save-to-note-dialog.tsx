'use client';

import { useState, useEffect } from 'react';
import type { Paper, Note } from '@/types';

interface SaveToNoteDialogProps {
  paper: Paper;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (note: Note) => void;
}

export function SaveToNoteDialog({
  paper,
  isOpen,
  onClose,
  onComplete,
}: SaveToNoteDialogProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [createNew, setCreateNew] = useState(false);
  const [summarize, setSummarize] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      setError(null);
      setSelectedNoteId(null);
      setCreateNew(false);

      fetch('/api/notes?pageSize=50')
        .then((r) => r.json())
        .then((json) => {
          if (json.success) {
            setNotes(json.data);
          }
        })
        .catch(() => setError('Failed to load notes'))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen]);

  async function handleSave() {
    setIsSaving(true);
    setError(null);

    try {
      const body: Record<string, unknown> = {
        paper,
        summarize,
      };

      if (selectedNoteId && !createNew) {
        body.noteId = selectedNoteId;
      }

      const res = await fetch('/api/papers/save-to-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to save');
      }

      onComplete(json.data.note);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSaving(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <h2 className="text-lg font-semibold text-gray-900">Save Paper to Note</h2>
        <p className="mt-1 text-sm text-gray-600 line-clamp-2">{paper.title}</p>

        {isLoading ? (
          <div className="mt-4 animate-pulse text-gray-400">Loading notes...</div>
        ) : (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-medium text-gray-700">Select Note:</p>
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {notes.map((note) => (
                <label
                  key={note.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm ${
                    selectedNoteId === note.id && !createNew
                      ? 'bg-blue-50 text-blue-900'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="note-selection"
                    checked={selectedNoteId === note.id && !createNew}
                    onChange={() => {
                      setSelectedNoteId(note.id);
                      setCreateNew(false);
                    }}
                    className="text-blue-600"
                  />
                  {note.title}
                </label>
              ))}
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
                  createNew ? 'bg-blue-50 text-blue-900' : 'hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="note-selection"
                  checked={createNew}
                  onChange={() => {
                    setCreateNew(true);
                    setSelectedNoteId(null);
                  }}
                  className="text-blue-600"
                />
                Create New Note
              </label>
            </div>

            <div className="mt-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={summarize}
                  onChange={(e) => setSummarize(e.target.checked)}
                  aria-label="Generate AI Summary"
                  className="rounded text-blue-600"
                />
                Generate AI Summary
              </label>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-600">
            Error: {error}
          </div>
        )}

        {isSaving && (
          <div className="mt-3 text-sm text-blue-600">
            Saving and generating summary...
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || (!createNew && !selectedNoteId)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save to Note
          </button>
        </div>
      </div>
    </div>
  );
}
