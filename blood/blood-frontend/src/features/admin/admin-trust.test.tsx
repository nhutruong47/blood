import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminDashboard } from './AdminDashboard';
import { AuditLogViewer } from './AuditLogViewer';
import { useMe } from '@/shared/api/generated/auth-controller/auth-controller';
import { AXIOS_INSTANCE } from '@/shared/api/axios-instance';

vi.mock('@/shared/api/generated/auth-controller/auth-controller', () => ({ useMe: vi.fn() }));
vi.mock('@/shared/api/axios-instance', () => ({ AXIOS_INSTANCE: { get: vi.fn() } }));

const mockUseMe = vi.mocked(useMe);
const mockGet = vi.mocked(AXIOS_INSTANCE.get);
const renderDashboard = () => render(<MemoryRouter><AdminDashboard /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  mockUseMe.mockReturnValue({ data: undefined } as never);
});

describe('AuditLogViewer', () => {
  it('does not present fabricated audit records or inert controls', () => {
    render(<AuditLogViewer />);
    expect(screen.getByRole('status')).toHaveTextContent(/audit log data is not available/i);
    expect(screen.queryByText(/admin@blood\.vn|10\.0\.0\.1|ORGANIZATION_VERIFIED/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /export|filter/i })).not.toBeInTheDocument();
  });
});

describe('AdminDashboard', () => {
  it('shows a loading state and labels unsupported metrics honestly', () => {
    mockGet.mockReturnValue(new Promise(() => {}) as never);
    renderDashboard();
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
    expect(screen.queryByText('Total Users')).not.toBeInTheDocument();
    expect(screen.getByText('Not available yet')).toBeInTheDocument();
  });

  it('distinguishes a successful empty queue from request failure', async () => {
    mockGet.mockResolvedValueOnce({ data: { data: [] } } as never);
    const { unmount } = renderDashboard();
    expect(await screen.findByText(/no pending organizations/i)).toBeInTheDocument();
    unmount();

    mockGet.mockRejectedValueOnce(new Error('offline'));
    renderDashboard();
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load/i);
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('shows the returned pending count and retries a failed request', async () => {
    mockGet.mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: { data: [{ id: 1 }, { id: 2 }] } } as never);
    renderDashboard();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText(/2 organizations awaiting verification/i)).toBeInTheDocument();
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
  });
});
