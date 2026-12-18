import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '../pages/LandingPage';
import { RegisterPage } from '../pages/RegisterPage';
import { AuthProvider } from '../context/AuthContext';

describe('Phase 1 Client — Landing Page & Auth Shell', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/api/stats/public')) {
          return new Response(
            JSON.stringify({
              stats: { registeredStudents: 12, sharedProfiles: 5, activeLocations: 4 },
              locations: [
                {
                  slug: 'hyderabad_sattva',
                  name: 'Hyderabad – Sattva',
                  city: 'Hyderabad',
                  officeCode: 'Office location 01',
                  description: 'Sattva Knowledge City campus',
                  addressHint: 'HITEC City',
                  sharedCount: 3,
                },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
      })
    );
  });

  it('renders hero copy, tagline, and joining locations', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LandingPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Starting your EPAM journey soon\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Connect before you join\. Grow together\./i)).toBeInTheDocument();
    expect(await screen.findByText('Hyderabad – Sattva')).toBeInTheDocument();
  });

  it('shows the two offer-letter role radio options only when Yes is selected on registration', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Have you received the Offer Letter\?/i)).toBeInTheDocument();
    expect(screen.queryByText('Junior Software Engineer')).not.toBeInTheDocument();
    expect(screen.queryByText('Junior Software Test Automation Engineer')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Yes'));
    expect(screen.getByText('Junior Software Engineer')).toBeInTheDocument();
    expect(screen.getByText('Junior Software Test Automation Engineer')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('No'));
    expect(screen.queryByText('Junior Software Engineer')).not.toBeInTheDocument();
  });
});
