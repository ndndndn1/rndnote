'use client';

import { useState, useEffect } from 'react';
import { NoteEditor } from '@/components/notes/note-editor';
import type { Note } from '@/types';

export default function NoteEditPage({ params }: { params: { id: string } }) {
  const [note, setNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/notes/${params.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setNote(json.data);
        } else {
          setError(json.error || 'Note not found');
        }
      })
      .catch(() => setError('Failed to load note'))
      .finally(() => setIsLoading(false));
  }, [params.id]);

  async function handleSave(data: {
    title: string;
    content: string;
    tags: string[];
  }) {
    const res = await fetch(`/api/notes/${params.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (json.success) {
      setNote(json.data);
    }
  }

  if (isLoading) {
    return <div className="animate-pulse text-gray-400">Loading...</div>;
  }

  if (error || !note) {
    return (
      <div className="text-red-600">{error || 'Note not found'}</div>
    );
  }

  return (
    <div className="max-w-6xl">
      <NoteEditor note={note} onSave={handleSave} />
    </div>
  );
}
