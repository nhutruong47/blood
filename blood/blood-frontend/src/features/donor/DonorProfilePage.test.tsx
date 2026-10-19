import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DonorProfilePage } from './DonorProfilePage';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile, useUpdateProfile } from '@/shared/api/generated/user-profile-controller/user-profile-controller';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/shared/api/generated/user-profile-controller/user-profile-controller', () => ({
  useGetProfile: vi.fn(),
  useUpdateProfile: vi.fn(),
}));
const { toastSuccess } = vi.hoisted(() => ({ toastSuccess: vi.fn() }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: toastSuccess, error: vi.fn() } }));

const updateProfile = vi.fn();

describe('DonorProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { firstName: 'Nguyen', lastName: 'Van A', email: 'donor@example.com', bloodGroup: 'O_POSITIVE' }
    } as never);
    vi.mocked(useGetProfile).mockReturnValue({
      data: {
        data: {
          data: {
            emergencyAlertOptIn: false,
            phone: '0901234567',
            address: '123 Le Loi',
            nextEligibleDate: '2026-12-01'
          }
        }
      },
      refetch: vi.fn()
    } as never);
    updateProfile.mockResolvedValue({ data: { success: true } });
    vi.mocked(useUpdateProfile).mockReturnValue({ mutateAsync: updateProfile, isPending: false } as never);
  });

  it('toggles emergency alert opt-in and persists via profile API', async () => {
    render(
      <MemoryRouter>
        <DonorProfilePage />
      </MemoryRouter>
    );

    const toggle = screen.getByRole('switch', { name: /emergency matching opt-in/i });
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(toggle);

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledWith({
        data: expect.objectContaining({
          emergencyAlertOptIn: true,
          phone: '0901234567',
          address: '123 Le Loi'
        })
      });
    });
  });

  it('indicates that email and SMS delivery channels are unavailable', () => {
    render(
      <MemoryRouter>
        <DonorProfilePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/email and sms delivery are currently unavailable/i)).toBeInTheDocument();
  });
});
