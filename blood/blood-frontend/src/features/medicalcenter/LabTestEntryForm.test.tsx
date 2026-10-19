import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LabTestEntryForm } from './LabTestEntryForm';

const mockMutate = vi.hoisted(() => vi.fn());
vi.mock('@/shared/api/generated/inventory-controller/inventory-controller', () => ({ useRecordLabTest: () => ({ mutateAsync: mockMutate, isPending: false }) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('react-router-dom', async importOriginal => ({ ...await importOriginal<typeof import('react-router-dom')>(), useNavigate: () => vi.fn() }));

describe('lab test entry validation', () => {
  beforeEach(() => mockMutate.mockReset());
  it('rejects non-positive and malformed unit IDs before calling the API', () => {
    render(<MemoryRouter><LabTestEntryForm /></MemoryRouter>);
    const input = screen.getByPlaceholderText('Enter blood unit ID');
    fireEvent.change(input, { target: { value: '-3' } });
    fireEvent.submit(input.closest('form')!);
    expect(mockMutate).not.toHaveBeenCalled();
  });
  it('submits a valid positive integer unit ID', async () => {
    mockMutate.mockResolvedValue({});
    render(<MemoryRouter><LabTestEntryForm /></MemoryRouter>);
    fireEvent.change(screen.getByPlaceholderText('Enter blood unit ID'), { target: { value: '42' } });
    fireEvent.submit(screen.getByPlaceholderText('Enter blood unit ID').closest('form')!);
    expect(mockMutate).toHaveBeenCalledWith({ id: 42, data: { testType: 'HIV', result: 'PASSED', notes: '' } });
  });
});
