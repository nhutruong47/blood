import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const navigate = vi.fn();
vi.mock('react-router-dom', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigate };
});
import { BookAppointmentPage } from './BookAppointmentPage';
import { useAuth } from '@/contexts/AuthContext';
import { usePublicLocations } from '@/shared/api/generated/donation-location-controller/donation-location-controller';
import { useCreateAppointment } from '@/shared/api/generated/donation-controller/donation-controller';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/shared/api/generated/donation-location-controller/donation-location-controller', () => ({ usePublicLocations: vi.fn() }));
vi.mock('@/shared/api/generated/donation-controller/donation-controller', () => ({ useCreateAppointment: vi.fn() }));
const { toastSuccess } = vi.hoisted(() => ({ toastSuccess: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: toastSuccess } }));

const createAppointment = vi.fn();
const slot = { id: 33, donationTime: '2030-05-12T09:00:00' };
const location = { id: 7, name: 'Central Center', address: '1 Main St', schedules: [slot] };
const publicLocationsResult = (overrides = {}) => ({ data: { data: { data: [location] } }, isLoading: false, isError: false, ...overrides });

function renderBooking(path = '/donor/book') {
  return render(<MemoryRouter initialEntries={[path]}><BookAppointmentPage /></MemoryRouter>);
}
function goToConfirm() {
  fireEvent.click(screen.getByRole('button', { name: /next: select location/i }));
  fireEvent.click(screen.getByRole('button', { name: /central center/i }));
  fireEvent.click(screen.getByRole('button', { name: /next: select appointment/i }));
  fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: '33' } });
}

afterEach(() => vi.useRealTimers());

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAuth).mockReturnValue({ user: { bloodGroup: 'O_POSITIVE' } } as never);
  vi.mocked(usePublicLocations).mockReturnValue(publicLocationsResult() as never);
  createAppointment.mockResolvedValue({ data: { success: true } });
  vi.mocked(useCreateAppointment).mockReturnValue({ mutateAsync: createAppointment, isPending: false, isError: false } as never);
});

describe('BookAppointmentPage', () => {
  it('submits the actual selected schedule and navigates only after success', async () => {
    renderBooking();
    goToConfirm();
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => expect(createAppointment).toHaveBeenCalledWith({ data: { scheduleId: 33, donorNotes: 'Blood group: O POSITIVE' } }));
    expect(toastSuccess).toHaveBeenCalledWith("Appointment booked successfully.");
    expect(navigate).toHaveBeenCalledWith("/donor/dashboard");
  });

  it('filters expired schedules from available options', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2031-01-01T00:00:00'));
    const expired = { id: 44, donationTime: '2030-05-12T09:00:00' };
    vi.mocked(usePublicLocations).mockReturnValue(publicLocationsResult({ data: { data: { data: [{ ...location, schedules: [expired] }] } } }) as never);
    renderBooking();
    fireEvent.click(screen.getByRole('button', { name: /next: select location/i }));
    fireEvent.click(screen.getByRole('button', { name: /central center/i }));
    fireEvent.click(screen.getByRole('button', { name: /next: select appointment/i }));
    expect(screen.getByRole('option', { name: /select an available slot/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /2030/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('shows distinct public-location loading and error states', () => {
    vi.mocked(usePublicLocations).mockReturnValue(publicLocationsResult({ data: undefined, isLoading: true }) as never);
    const { rerender } = renderBooking();
    fireEvent.click(screen.getByRole('button', { name: /next: select location/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/loading donation centers/i);

    vi.mocked(usePublicLocations).mockReturnValue(publicLocationsResult({ data: undefined, isLoading: false, isError: true }) as never);
    rerender(<MemoryRouter initialEntries={['/donor/book']}><BookAppointmentPage /></MemoryRouter>);
    expect(screen.getByRole('alert')).toHaveTextContent(/unable to load donation centers/i);
  });

  it('disables confirmation until an available schedule is selected', () => {
    renderBooking();
    fireEvent.click(screen.getByRole('button', { name: /next: select location/i }));
    fireEvent.click(screen.getByRole('button', { name: /central center/i }));
    fireEvent.click(screen.getByRole('button', { name: /next: select appointment/i }));
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: '33' } });
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeEnabled();
  });

  it('preserves the selection and reports a server failure without claiming success', async () => {
    createAppointment.mockRejectedValueOnce(new Error('offline'));
    renderBooking();
    goToConfirm();
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => expect(createAppointment).toHaveBeenCalled());
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByText(/central center/i)).toBeInTheDocument();
    expect(toastSuccess).not.toHaveBeenCalled();
  });
});
