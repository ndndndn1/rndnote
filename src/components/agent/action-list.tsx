'use client';

import type { AgentAction } from '@/types';
import { ActionCard } from './action-card';

interface ActionListProps {
  actions: AgentAction[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export function ActionList({ actions, onApprove, onReject }: ActionListProps) {
  if (actions.length === 0) {
    return (
      <p className="text-gray-500">No actions yet.</p>
    );
  }

  return (
    <div className="space-y-3">
      {actions.map((action) => (
        <ActionCard
          key={action.id}
          action={action}
          onApprove={onApprove}
          onReject={onReject}
        />
      ))}
    </div>
  );
}
