import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ChatPanel } from '@/components/chat/chat-panel';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

beforeEach(() => {
  mockFetch.mockReset();
});

describe('ChatPanel', () => {
  const defaultProps = {
    noteId: 'note-123',
    noteTitle: 'Test Note',
    noteContent: 'Some content',
  };

  describe('Toggle behavior', () => {
    it('should be collapsed by default', () => {
      render(<ChatPanel {...defaultProps} />);
      expect(screen.getByText('Chat')).toBeDefined();
      expect(screen.queryByPlaceholderText('Type a message...')).toBeNull();
    });

    it('should expand when Chat button is clicked', () => {
      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));
      expect(screen.getByPlaceholderText('Type a message...')).toBeDefined();
    });

    it('should collapse when close button is clicked', () => {
      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));
      expect(screen.getByPlaceholderText('Type a message...')).toBeDefined();

      fireEvent.click(screen.getByLabelText('Close chat'));
      expect(screen.queryByPlaceholderText('Type a message...')).toBeNull();
    });
  });

  describe('Message sending', () => {
    it('should show Send button when expanded', () => {
      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));
      expect(screen.getByText('Send')).toBeDefined();
    });

    it('should disable Send button when input is empty', () => {
      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));
      const sendButton = screen.getByText('Send');
      expect(sendButton.hasAttribute('disabled') || sendButton.closest('button')?.disabled).toBeTruthy();
    });

    it('should enable Send button when input has text', () => {
      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));
      const input = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(input, { target: { value: 'Hello' } });
      const sendButton = screen.getByText('Send').closest('button');
      expect(sendButton?.disabled).toBeFalsy();
    });

    it('should display user message after sending', async () => {
      // Mock conversation creation
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'conv-1', title: 'New Conversation', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          }),
        })
        // Mock send message
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              response: 'AI response here',
              messages: [
                { id: 'm1', conversationId: 'conv-1', role: 'user', content: 'Hello', createdAt: '2024-01-01' },
                { id: 'm2', conversationId: 'conv-1', role: 'assistant', content: 'AI response here', createdAt: '2024-01-01' },
              ],
            },
          }),
        });

      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));

      const input = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(input, { target: { value: 'Hello' } });
      fireEvent.click(screen.getByText('Send'));

      await waitFor(() => {
        expect(screen.getByText('Hello')).toBeDefined();
      });
    });

    it('should display assistant response', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'conv-1', title: 'New Conversation', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              response: 'Hello! I can help with your research.',
              messages: [
                { id: 'm1', conversationId: 'conv-1', role: 'user', content: 'Hi', createdAt: '2024-01-01' },
                { id: 'm2', conversationId: 'conv-1', role: 'assistant', content: 'Hello! I can help with your research.', createdAt: '2024-01-01' },
              ],
            },
          }),
        });

      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));

      const input = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(input, { target: { value: 'Hi' } });
      fireEvent.click(screen.getByText('Send'));

      await waitFor(() => {
        expect(screen.getByText('Hello! I can help with your research.')).toBeDefined();
      });
    });

    it('should clear input after sending', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'conv-1', title: 'New', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { response: 'ok', messages: [] },
          }),
        });

      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));

      const input = screen.getByPlaceholderText('Type a message...') as HTMLTextAreaElement;
      fireEvent.change(input, { target: { value: 'Hello' } });
      fireEvent.click(screen.getByText('Send'));

      await waitFor(() => {
        expect(input.value).toBe('');
      });
    });
  });

  describe('Message history display', () => {
    it('should differentiate user and assistant messages', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'conv-1', title: 'New', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              response: 'Response text',
              messages: [
                { id: 'm1', conversationId: 'conv-1', role: 'user', content: 'Question', createdAt: '2024-01-01' },
                { id: 'm2', conversationId: 'conv-1', role: 'assistant', content: 'Response text', createdAt: '2024-01-01' },
              ],
            },
          }),
        });

      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));

      const input = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(input, { target: { value: 'Question' } });
      fireEvent.click(screen.getByText('Send'));

      await waitFor(() => {
        expect(screen.getByText('Question')).toBeDefined();
        expect(screen.getByText('Response text')).toBeDefined();
      });
    });
  });

  describe('Insert to Note', () => {
    it('should call onInsert when Insert to Note button is clicked', async () => {
      const onInsert = vi.fn();

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'conv-1', title: 'New', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              response: 'Insert this text',
              messages: [
                { id: 'm1', conversationId: 'conv-1', role: 'user', content: 'Hi', createdAt: '2024-01-01' },
                { id: 'm2', conversationId: 'conv-1', role: 'assistant', content: 'Insert this text', createdAt: '2024-01-01' },
              ],
            },
          }),
        });

      render(<ChatPanel {...defaultProps} onInsert={onInsert} />);
      fireEvent.click(screen.getByText('Chat'));

      const input = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(input, { target: { value: 'Hi' } });
      fireEvent.click(screen.getByText('Send'));

      await waitFor(() => {
        expect(screen.getByText('Insert this text')).toBeDefined();
      });

      const insertButtons = screen.getAllByLabelText('Insert to note');
      fireEvent.click(insertButtons[0]);
      expect(onInsert).toHaveBeenCalledWith('Insert this text');
    });
  });

  describe('Error handling', () => {
    it('should display error when API fails', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'conv-1', title: 'New', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          json: async () => ({
            success: false,
            error: 'Ollama server is not reachable',
          }),
        });

      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));

      const input = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(input, { target: { value: 'Hello' } });
      fireEvent.click(screen.getByText('Send'));

      await waitFor(() => {
        expect(screen.getByText(/error|not reachable|failed/i)).toBeDefined();
      });
    });

    it('should prevent sending empty messages', () => {
      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));

      const sendButton = screen.getByText('Send').closest('button')!;
      expect(sendButton.disabled).toBe(true);
    });
  });

  describe('Loading state', () => {
    it('should disable send button while loading', async () => {
      let resolvePromise: (value: unknown) => void;
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'conv-1', title: 'New', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          }),
        })
        .mockImplementationOnce(() => pendingPromise);

      render(<ChatPanel {...defaultProps} />);
      fireEvent.click(screen.getByText('Chat'));

      const input = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(input, { target: { value: 'Hello' } });
      fireEvent.click(screen.getByText('Send'));

      await waitFor(() => {
        const sendButton = screen.getByText('Send').closest('button')!;
        expect(sendButton.disabled).toBe(true);
      });

      // Cleanup
      resolvePromise!({
        ok: true,
        json: async () => ({ success: true, data: { response: 'ok', messages: [] } }),
      });
    });
  });
});
