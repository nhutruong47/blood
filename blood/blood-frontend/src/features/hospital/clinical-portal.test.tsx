import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HospitalDashboard } from './HospitalDashboard';
import { HospitalInventoryView } from './HospitalInventoryView';
import { MedicalCenterDashboard } from '../medicalcenter/MedicalCenterDashboard';

const mockRequests = vi.hoisted(() => vi.fn());
const mockStock = vi.hoisted(() => vi.fn());
vi.mock('@/shared/api/generated/blood-request-controller/blood-request-controller', () => ({
  useGetPendingRequests: mockRequests,
  useGetMyRequests: mockRequests,
}));
vi.mock('@/shared/api/generated/inventory-controller/inventory-controller', () => ({ useStock: mockStock }));

const wrap = (node: React.ReactNode) => render(<MemoryRouter>{node}</MemoryRouter>);

describe('clinical portal data states', () => {
  beforeEach(() => { mockRequests.mockReset(); mockStock.mockReset(); });
  it('reads paginated request content without inventing fulfilled metrics', () => {
    mockRequests.mockReturnValue({ data: { data: { data: { content: [{ id: 8, status: 'PENDING' }] } } }, isLoading: false, isError: false, refetch: vi.fn() });
    wrap(<HospitalDashboard />);
    expect(screen.getByText('#8')).toBeInTheDocument();
    expect(screen.getAllByText('--')).toHaveLength(2);
  });
  it('does not present request failures as an empty list', () => {
    mockRequests.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch: vi.fn() });
    wrap(<HospitalDashboard />);
    expect(screen.getByText(/unable to load requests/i)).toBeInTheDocument();
  });
  it('distinguishes inventory errors from a valid empty response', () => {
    mockStock.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch: vi.fn() });
    wrap(<HospitalInventoryView />);
    expect(screen.getByText(/unable to load inventory/i)).toBeInTheDocument();
  });
  it('does not label request counts as lab tests or inventory rows as units collected', () => {
    mockStock.mockReturnValue({ data: { data: { data: [{ bloodGroup: 'O_POSITIVE', quantity: 2 }] } }, isLoading: false, isError: false, refetch: vi.fn() });
    mockRequests.mockReturnValue({ data: undefined, isLoading: false, isError: false, refetch: vi.fn() });
    wrap(<MedicalCenterDashboard />);
    expect(screen.getByText('O POSITIVE')).toBeInTheDocument();
    expect(screen.getByText('2 units')).toBeInTheDocument();
    expect(screen.getAllByText('--')).toHaveLength(4);
  });
});
