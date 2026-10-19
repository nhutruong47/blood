import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { useStock } from '@/shared/api/generated/inventory-controller/inventory-controller';
import { useAll } from '@/shared/api/generated/organization-controller/organization-controller';

vi.mock('@/shared/api/generated/inventory-controller/inventory-controller', () => ({ useStock: vi.fn() }));
vi.mock('@/shared/api/generated/organization-controller/organization-controller', () => ({ useAll: vi.fn() }));

describe('AnalyticsDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders live operational inventory metrics instead of hardcoded numbers', () => {
    vi.mocked(useStock).mockReturnValue({
      data: {
        data: {
          data: [
            { bloodGroup: 'O_POSITIVE', componentType: 'RBC', status: 'AVAILABLE', quantity: 15, totalVolumeMl: 5250 },
            { bloodGroup: 'A_POSITIVE', componentType: 'WHOLE_BLOOD', status: 'AVAILABLE', quantity: 5, totalVolumeMl: 2250 },
          ],
        },
      },
      isLoading: false,
      isError: false,
    } as never);

    vi.mocked(useAll).mockReturnValue({
      data: {
        data: {
          data: [{ id: 1, name: 'Cho Ray Hospital' }],
        },
      },
      isLoading: false,
      isError: false,
    } as never);

    render(<AnalyticsDashboard />);

    // Renders real operational stock count 20 (15 + 5)
    expect(screen.getByText('20')).toBeInTheDocument();
    // Does NOT render fake 1,247 donations or 892 active donors
    expect(screen.queryByText('1,247')).not.toBeInTheDocument();
    expect(screen.queryByText('892')).not.toBeInTheDocument();
    expect(screen.queryByText('498 L')).not.toBeInTheDocument();
  });
});
