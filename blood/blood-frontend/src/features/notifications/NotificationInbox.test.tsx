import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationInbox } from './NotificationInbox';
import { customInstance } from '@/shared/api/axios-instance';

vi.mock('@/shared/api/axios-instance', () => ({ customInstance: vi.fn() }));

describe('NotificationInbox', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders notifications fetched from the API and marks one as read', async () => {
    vi.mocked(customInstance).mockImplementation(async (config: any) => {
      if (config.url === '/api/notifications' && config.method === 'GET') {
        return {
          data: {
            content: [
              {
                id: 12,
                title: 'Urgent Blood Needed',
                body: 'Hospital Cho Ray requested O+ blood.',
                channel: 'REALTIME',
                status: 'PENDING',
                referenceType: 'BloodRequest',
                referenceId: '5',
                createdAt: '2026-10-19T10:00:00',
                read: false,
              },
            ],
            totalElements: 1,
            totalPages: 1,
          },
        } as never;
      }
      if (config.url === '/api/notifications/12/read' && config.method === 'POST') {
        return { data: { id: 12, read: true, status: 'READ' } } as never;
      }
      return { data: {} } as never;
    });

    render(
      <MemoryRouter>
        <NotificationInbox />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Urgent Blood Needed')).toBeInTheDocument();
      expect(screen.getByText('Hospital Cho Ray requested O+ blood.')).toBeInTheDocument();
    });

    const markReadBtn = screen.getByRole('button', { name: /mark "urgent blood needed" as read/i });
    fireEvent.click(markReadBtn);

    await waitFor(() => {
      expect(customInstance).toHaveBeenCalledWith(
        expect.objectContaining({ url: '/api/notifications/12/read', method: 'POST' })
      );
    });
  });

  it('renders honest empty state when user has no notifications', async () => {
    vi.mocked(customInstance).mockResolvedValue({
      data: { content: [], totalElements: 0 },
    } as never);

    render(
      <MemoryRouter>
        <NotificationInbox />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /no notifications/i })).toBeInTheDocument();
      expect(screen.queryByText('Emergency Blood Request')).not.toBeInTheDocument();
    });
  });
});
