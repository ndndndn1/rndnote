'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { NoteList } from '@/components/notes/note-list';
import type { Note } from '@/types';

export default function NotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/notes')
      .then((r) => r.json())
      .then((json) => {
        setNotes(json.data ?? []);
        setTotal(json.total ?? 0);
      })
      .finally(() => setIsLoading(false));
  }, []);

  async function handleNewNote() {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Untitled Note' }),
    });
    const json = await res.json();
    if (json.success) {
      router.push(`/notes/${json.data.id}`);
    }
  }

  if (isLoading) {
    return <div className="animate-pulse text-gray-400">Loading notes...</div>;
  }

  return (
    <div className="max-w-4xl">
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Notes</h1>
      <NoteList notes={notes} total={total} onNewNote={handleNewNote} />
    </div>
  );
}
