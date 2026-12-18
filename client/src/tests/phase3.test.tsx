import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StudentHelpPage } from '../pages/StudentHelpPage';

describe('Phase 3 Client — Student Help Knowledge Base', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('displays the Coming Soon GitHub contribution state when no guides are published', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ resources: [] }), { status: 200 }))
    );

    render(
      <MemoryRouter>
        <StudentHelpPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Coming Soon!')).toBeInTheDocument();
    expect(screen.getByText(/Community Knowledge Base/i)).toBeInTheDocument();
    expect(screen.getByText(/Contribute via GitHub/i)).toBeInTheDocument();
    expect(screen.queryByText('Monthly Expense Planner')).not.toBeInTheDocument();
  });

  it('renders published guide card, opens the guide, and shifts open-source contribution callout to footer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/api/resources/hyderabad-accommodation')) {
          return new Response(
            JSON.stringify({
              resource: {
                slug: 'hyderabad-accommodation',
                title: 'Hyderabad Accommodation Guide (Sattva & Gowra)',
                description: 'PG options and contact details.',
                category: 'accommodation',
                city: 'Hyderabad',
                githubUrl: '',
                markdownContent: '## Quick Price & Area Overview\n- 3 Sharing: 10-12k',
              },
            }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({
            resources: [
              {
                slug: 'hyderabad-accommodation',
                title: 'Hyderabad Accommodation Guide (Sattva & Gowra)',
                description: 'PG options and contact details.',
                category: 'accommodation',
                city: 'Hyderabad',
                githubUrl: '',
              },
            ],
          }),
          { status: 200 }
        );
      })
    );

    render(
      <MemoryRouter>
        <StudentHelpPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByText('Quick Price & Area Overview')
    ).toBeInTheDocument();
    expect(screen.getByText(/Open-source contributions welcome/i)).toBeInTheDocument();
    expect(screen.getByText(/Contribute via GitHub/i)).toBeInTheDocument();
    expect(screen.queryByText('Coming Soon!')).not.toBeInTheDocument();
  });
});
