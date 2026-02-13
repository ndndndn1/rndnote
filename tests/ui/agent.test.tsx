import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ActionCard } from '@/components/agent/action-card';
import { ActionList } from '@/components/agent/action-list';
import type { AgentAction } from '@/types';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/agent',
}));

const pendingAction: AgentAction = {
  id: 'action-1',
  type: 'create_note',
  status: 'pending',
  description: 'Create a note about transformers',
  payload: { title: 'Transformers', content: '# Intro' },
  createdAt: '2026-01-01T12:00:00Z',
};

const approvedAction: AgentAction = {
  id: 'action-2',
  type: 'update_note',
  status: 'approved',
  description: 'Update note title',
  payload: { noteId: 'note-1', title: 'Updated Title' },
  createdAt: '2026-01-01T13:00:00Z',
  resolvedAt: '2026-01-01T14:00:00Z',
};

const rejectedAction: AgentAction = {
  id: 'action-3',
  type: 'link_paper',
  status: 'rejected',
  description: 'Link paper to note',
  payload: { noteId: 'note-1', paperId: 'paper-1' },
  createdAt: '2026-01-01T15:00:00Z',
  resolvedAt: '2026-01-01T16:00:00Z',
};

describe('Human-Loop UI', () => {
  describe('ActionCard', () => {
    it('should render action description', () => {
      render(
        <ActionCard action={pendingAction} onApprove={vi.fn()} onReject={vi.fn()} />
      );
      expect(screen.getByText(/Create a note about transformers/)).toBeTruthy();
    });

    it('should render action type', () => {
      render(
        <ActionCard action={pendingAction} onApprove={vi.fn()} onReject={vi.fn()} />
      );
      expect(screen.getByText(/create_note/)).toBeTruthy();
    });

    it('should render status badge for pending', () => {
      render(
        <ActionCard action={pendingAction} onApprove={vi.fn()} onReject={vi.fn()} />
      );
      const badge = screen.getByText('pending');
      expect(badge.className).toContain('yellow');
    });

    it('should render Approve and Reject buttons for pending actions', () => {
      render(
        <ActionCard action={pendingAction} onApprove={vi.fn()} onReject={vi.fn()} />
      );
      expect(screen.getByRole('button', { name: /approve/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /reject/i })).toBeTruthy();
    });

    it('should not render Approve/Reject for non-pending actions', () => {
      render(
        <ActionCard
          action={approvedAction}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      );
      expect(screen.queryByRole('button', { name: /approve/i })).toBeNull();
      expect(screen.queryByRole('button', { name: /reject/i })).toBeNull();
    });

    it('should call onApprove when Approve is clicked', () => {
      const onApprove = vi.fn();
      render(
        <ActionCard action={pendingAction} onApprove={onApprove} onReject={vi.fn()} />
      );
      fireEvent.click(screen.getByRole('button', { name: /approve/i }));
      expect(onApprove).toHaveBeenCalledWith('action-1');
    });

    it('should call onReject when Reject is clicked', () => {
      const onReject = vi.fn();
      render(
        <ActionCard action={pendingAction} onApprove={vi.fn()} onReject={onReject} />
      );
      fireEvent.click(screen.getByRole('button', { name: /reject/i }));
      expect(onReject).toHaveBeenCalledWith('action-1');
    });

    it('should render approved status badge in green', () => {
      render(
        <ActionCard
          action={approvedAction}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      );
      const badge = screen.getByText('approved');
      expect(badge.className).toContain('green');
    });

    it('should render rejected status badge in red', () => {
      render(
        <ActionCard
          action={rejectedAction}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      );
      const badge = screen.getByText('rejected');
      expect(badge.className).toContain('red');
    });

    it('should render payload data', () => {
      render(
        <ActionCard action={pendingAction} onApprove={vi.fn()} onReject={vi.fn()} />
      );
      expect(screen.getByText(/Transformers/)).toBeTruthy();
    });
  });

  describe('ActionList', () => {
    const allActions = [pendingAction, approvedAction, rejectedAction];

    it('should render all actions', () => {
      render(
        <ActionList
          actions={allActions}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      );
      expect(screen.getByText(/Create a note about transformers/)).toBeTruthy();
      expect(screen.getByText(/Update note title/)).toBeTruthy();
      expect(screen.getByText(/Link paper to note/)).toBeTruthy();
    });

    it('should show empty message when no actions', () => {
      render(
        <ActionList actions={[]} onApprove={vi.fn()} onReject={vi.fn()} />
      );
      expect(screen.getByText(/no actions/i)).toBeTruthy();
    });
  });
});
