import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DailyOperationsBoard } from './DailyOperationsBoard';
import { customInstance } from '@/shared/api/axios-instance';

vi.mock('@/shared/api/axios-instance', () => ({ customInstance: vi.fn() }));
const { toastSuccess } = vi.hoisted(() => ({ toastSuccess: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: vi.fn() } }));

describe('DailyOperationsBoard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders queue from API and allows checking in a donor', async () => {
    vi.mocked(customInstance).mockImplementation(async (config: any) => {
      if (config.url === '/api/donate/queue' && config.method === 'GET') {
        return {
          data: [
            {
              id: 42,
              donorName: 'Hoang Van E',
              bloodGroup: 'O_POSITIVE',
              appointmentDate: '2026-10-19T09:30:00',
              status: 'SUBMITTED',
            },
          ],
        } as never;
      }
      if (config.url === '/api/donate/registrations/42/check-in' && config.method === 'POST') {
        return { data: { id: 42, status: 'CHECKED_IN' } } as never;
      }
      return { data: {} } as never;
    });

    render(<DailyOperationsBoard />);

    await waitFor(() => {
      expect(screen.getByText('#42')).toBeInTheDocument();
      expect(screen.getByText('Hoang Van E')).toBeInTheDocument();
      expect(screen.getByText('O POSITIVE')).toBeInTheDocument();
    });

    const checkInBtn = screen.getByRole('button', { name: /check in/i });
    fireEvent.click(checkInBtn);

    await waitFor(() => {
      expect(customInstance).toHaveBeenCalledWith(
        expect.objectContaining({ url: '/api/donate/registrations/42/check-in', method: 'POST' })
      );
      expect(toastSuccess).toHaveBeenCalledWith('Donor checked in successfully');
      expect(screen.getByText('CHECKED_IN')).toBeInTheDocument();
    });
  });

  it('renders honest empty state when no appointments exist today', async () => {
    vi.mocked(customInstance).mockResolvedValue({ data: [] } as never);

    render(<DailyOperationsBoard />);

    await waitFor(() => {
      expect(screen.getByText(/no donor appointments scheduled for today/i)).toBeInTheDocument();
      expect(screen.queryByText(/Tran Thi B|Le Van C/)).not.toBeInTheDocument();
    });
  });
});
