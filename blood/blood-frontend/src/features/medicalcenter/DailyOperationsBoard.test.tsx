import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DailyOperationsBoard } from './DailyOperationsBoard';

describe('DailyOperationsBoard', () => {
  it('does not show fabricated queue entries or unsupported metrics/actions', () => {
    render(<DailyOperationsBoard />);

    expect(screen.getByRole('status')).toHaveTextContent(/donor queue is not available yet/i);
    expect(screen.getAllByText('Not available yet')).toHaveLength(4);
    expect(screen.queryByText(/Nguyen Van A|Tran Thi B|Le Van C/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /check in|approve|defer/i })).not.toBeInTheDocument();
  });
});
