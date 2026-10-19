import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DonorDashboard } from './DonorDashboard';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile } from '@/shared/api/generated/user-profile-controller/user-profile-controller';
import { customInstance } from '@/shared/api/axios-instance';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/shared/api/generated/user-profile-controller/user-profile-controller', () => ({ useGetProfile: vi.fn() }));
vi.mock('@/shared/api/axios-instance', () => ({ customInstance: vi.fn() }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

describe('DonorDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { firstName: 'Nguyen', lastName: 'Van A', bloodGroup: 'O_POSITIVE' }
    } as never);
    vi.mocked(useGetProfile).mockReturnValue({
      data: { data: { data: { nextEligibleDate: '2026-12-01', lastDonationDate: '2026-09-01' } } }
    } as never);
  });

  it('renders upcoming appointments fetched from the API', async () => {
    vi.mocked(customInstance).mockResolvedValue({
      data: [
        {
          id: 101,
          locationName: 'Cho Ray Blood Bank',
          medicalCenterName: 'Cho Ray Blood Bank',
          appointmentDate: '2026-11-15T09:00:00',
          status: 'SUBMITTED',
          bloodGroup: 'O_POSITIVE'
        }
      ]
    } as never);

    render(
      <MemoryRouter>
        <DonorDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Cho Ray Blood Bank/i)).toBeInTheDocument();
      expect(screen.getByText(/SUBMITTED/i)).toBeInTheDocument();
    });
  });

  it('renders honest empty state when no appointments exist', async () => {
    vi.mocked(customInstance).mockResolvedValue({ data: [] } as never);

    render(
      <MemoryRouter>
        <DonorDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/No upcoming appointments/i)).toBeInTheDocument();
    });
  });
});
