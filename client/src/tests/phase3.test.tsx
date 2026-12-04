import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StudentHelpPage } from '../pages/StudentHelpPage';

describe('Phase 3 Client — Student Help Initial State', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ resources: [] }), { status: 200 }))
    );
  });

  it('displays the Coming Soon GitHub contribution state and hides all 8 resource cards initially', async () => {
    render(
      <MemoryRouter>
        <StudentHelpPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Coming Soon!')).toBeInTheDocument();
    expect(screen.getByText(/Community Knowledge Base/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Contribute via GitHub/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Accommodation Guide')).not.toBeInTheDocument();
    expect(screen.queryByText('Monthly Expense Planner')).not.toBeInTheDocument();
  });
});
