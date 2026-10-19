import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SettingsPage } from './SettingsPage';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile, useUpdateProfile } from '@/shared/api/generated/user-profile-controller/user-profile-controller';
import { useMe } from '@/shared/api/generated/auth-controller/auth-controller';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/shared/api/generated/auth-controller/auth-controller', () => ({ useMe: vi.fn() }));
vi.mock('@/shared/api/generated/user-profile-controller/user-profile-controller', () => ({ useGetProfile: vi.fn(), useUpdateProfile: vi.fn() }));
const updateProfile = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAuth).mockReturnValue({ user: { firstName: 'Test', lastName: 'Donor', email: 'donor@example.test' } } as never);
  vi.mocked(useMe).mockReturnValue({ data: { data: { firstName: 'Test', lastName: 'Donor', phone: '111', address: 'Old address' } } } as never);
  vi.mocked(useGetProfile).mockReturnValue({ data: { data: { data: { phone: '111', address: 'Old address', emergencyAlertOptIn: false } }, isLoading: false, isError: false } } as never);
  updateProfile.mockResolvedValue({ data: { data: { phone: '222', address: 'New address', emergencyAlertOptIn: false } } });
  vi.mocked(useUpdateProfile).mockReturnValue({ mutateAsync: updateProfile, isPending: false } as never);
});

describe('SettingsPage', () => {
  it('does not offer unsupported SMS preferences as saved settings', () => {
    render(<SettingsPage />);
    fireEvent.click(screen.getByRole('tab', { name: /notifications/i }));
    expect(screen.getByText(/delivery preferences are unavailable/i)).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /sms notifications/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save preferences/i })).not.toBeInTheDocument();
  });

  it('persists supported profile changes while preserving hidden server-owned profile fields', async () => {
    vi.mocked(useGetProfile).mockReturnValue({ data: { data: { data: { phone: '111', address: 'Old address', birthDate: '1990-01-01', gender: 'FEMALE', latitude: 10, longitude: 106, emergencyAlertOptIn: true } } } } as never);
    render(<SettingsPage />);
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '222' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({ data: expect.objectContaining({ phone: '222', address: 'Old address', birthDate: '1990-01-01', gender: 'FEMALE', latitude: 10, longitude: 106, emergencyAlertOptIn: true }) }));
  });

  it('preserves hidden profile fields when saving emergency opt-in', async () => {
    vi.mocked(useGetProfile).mockReturnValue({ data: { data: { data: { phone: '111', address: 'Old address', birthDate: '1990-01-01', gender: 'FEMALE', latitude: 10, longitude: 106, emergencyAlertOptIn: false } } } } as never);
    render(<SettingsPage />);
    fireEvent.click(screen.getByRole('tab', { name: /notifications/i }));
    fireEvent.click(screen.getByLabelText(/allow emergency matching/i));
    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({ data: expect.objectContaining({ phone: '111', address: 'Old address', birthDate: '1990-01-01', gender: 'FEMALE', latitude: 10, longitude: 106, emergencyAlertOptIn: true }) }));
  });

  it('does not present a fake password-change form without a backend endpoint', () => {
    render(<SettingsPage />);
    fireEvent.click(screen.getByRole('tab', { name: /security/i }));
    expect(screen.getByText(/password changes are unavailable/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/current password/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /update password/i })).not.toBeInTheDocument();
  });
});
