'use client';

import type { Paper } from '@/types';

interface PaperCardProps {
  paper: Paper;
  onSave?: (paper: Paper) => void;
  onSaveToNote?: (paper: Paper) => void;
}

export function PaperCard({ paper, onSave, onSaveToNote }: PaperCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{paper.title}</h3>
          <p className="mt-1 text-sm text-gray-600">
            {paper.authors.join(', ')} ({paper.year})
          </p>
        </div>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
          {paper.source === 'arxiv' ? 'arXiv' : 'Semantic Scholar'}
        </span>
      </div>
      <p className="mt-2 line-clamp-3 text-sm text-gray-700">
        {paper.abstract}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => onSave?.(paper)}
          className="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
        >
          Save
        </button>
        {onSaveToNote && (
          <button
            onClick={() => onSaveToNote(paper)}
            className="rounded-md bg-blue-100 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-200"
          >
            Save to Note
          </button>
        )}
        {paper.pdfUrl && (
          <a
            href={paper.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
          >
            PDF
          </a>
        )}
      </div>
    </div>
  );
}
