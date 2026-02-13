'use client';

import { useState, useEffect, useCallback } from 'react';
import { ActionList } from '@/components/agent/action-list';
import type { AgentAction, AgentActionStatus } from '@/types';

const TABS: { label: string; status: AgentActionStatus | 'all' }[] = [
  { label: 'Pending', status: 'pending' },
  { label: 'Approved', status: 'approved' },
  { label: 'Rejected', status: 'rejected' },
  { label: 'Executed', status: 'executed' },
  { label: 'All', status: 'all' },
];

export default function AgentPage() {
  const [actions, setActions] = useState<AgentAction[]>([]);
  const [activeTab, setActiveTab] = useState<AgentActionStatus | 'all'>(
    'pending'
  );
  const [isLoading, setIsLoading] = useState(true);

  const fetchActions = useCallback(async () => {
    const params = new URLSearchParams();
    if (activeTab !== 'all') {
      params.set('status', activeTab);
    }
    const res = await fetch(`/api/agent/actions?${params}`);
    const json = await res.json();
    if (json.success) {
      setActions(json.data ?? []);
    }
    setIsLoading(false);
  }, [activeTab]);

  useEffect(() => {
    fetchActions();
  }, [fetchActions]);

  async function handleApprove(id: string) {
    await fetch(`/api/agent/actions/${id}/approve`, { method: 'POST' });
    fetchActions();
  }

  async function handleReject(id: string) {
    await fetch(`/api/agent/actions/${id}/reject`, { method: 'POST' });
    fetchActions();
  }

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900">Agent Dashboard</h1>

      <div className="mt-4 flex gap-2 border-b">
        {TABS.map((tab) => (
          <button
            key={tab.status}
            onClick={() => {
              setActiveTab(tab.status);
              setIsLoading(true);
            }}
            className={`px-3 py-2 text-sm font-medium ${
              activeTab === tab.status
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {isLoading ? (
          <div className="animate-pulse text-gray-400">Loading...</div>
        ) : (
          <ActionList
            actions={actions}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
      </div>
    </div>
  );
}
