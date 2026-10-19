import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SchedulePage } from './SchedulePage';

describe('SchedulePage', () => {
  it('redirects to canonical booking instead of presenting fabricated slots as bookable', async () => {
    render(
      <MemoryRouter initialEntries={['/schedule']}>
        <Routes>
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/donor/book" element={<div>Canonical booking</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Canonical booking')).toBeTruthy();
  });
});
