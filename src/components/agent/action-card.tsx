'use client';

import type { AgentAction } from '@/types';

interface ActionCardProps {
  action: AgentAction;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  executed: 'bg-blue-100 text-blue-800',
};

export function ActionCard({ action, onApprove, onReject }: ActionCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-500">
              {action.type}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[action.status] ?? 'bg-gray-100 text-gray-800'}`}
            >
              {action.status}
            </span>
          </div>
          <p className="mt-1 font-medium text-gray-900">
            {action.description}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {new Date(action.createdAt).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-md bg-gray-50 p-2">
        <pre className="text-xs text-gray-600">
          {JSON.stringify(action.payload, null, 2)}
        </pre>
      </div>

      {action.result && (
        <div className="mt-2 rounded-md bg-blue-50 p-2">
          <pre className="text-xs text-blue-700">
            {JSON.stringify(action.result, null, 2)}
          </pre>
        </div>
      )}

      {action.status === 'pending' && (
        <div className="mt-3 flex gap-2">
          <button
            onClick={() => onApprove(action.id)}
            className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
          >
            Approve
          </button>
          <button
            onClick={() => onReject(action.id)}
            className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
          >
            Reject
          </button>
        </div>
      )}
    </div>
  );
}
