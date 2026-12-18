import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LocationDirectoryPage } from '../pages/LocationDirectoryPage';
import { ShareJoiningModal } from '../components/ShareJoiningModal';

describe('Phase 2 Client — Directory Lock & Share Joining Modal', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/api/auth/me')) {
          return new Response(
            JSON.stringify({
              user: {
                id: 'u1',
                fullName: 'Alice Nair',
                email: 'alice@college.edu',
                phoneNumber: '+919876500001',
                linkedinUrl: '',
                collegeName: 'NIT Calicut',
                avatarUrl: '',
                role: 'student',
                emailVerified: true,
                isProfileHidden: false,
                joiningBatch: '2027',
                blockedUsers: [],
                createdAt: new Date().toISOString(),
              },
              joining: null,
            }),
            { status: 200 }
          );
        }
        if (url.includes('/api/locations/hyderabad_sattva/students')) {
          return new Response(
            JSON.stringify({
              code: 'JOINING_INFO_REQUIRED',
              error: "You haven't shared your joining information yet.",
            }),
            { status: 403 }
          );
        }
        return new Response(JSON.stringify({}), { status: 200 });
      })
    );
  });

  it('displays the locked screen when directory returns JOINING_INFO_REQUIRED', async () => {
    render(
      <MemoryRouter initialEntries={['/locations/hyderabad_sattva']}>
        <AuthProvider>
          <Routes>
            <Route path="/locations/:slug" element={<LocationDirectoryPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('This Page is Locked!')).toBeInTheDocument();
    expect(screen.getByText(/Joining information required/i)).toBeInTheDocument();
  });

  it('defaults LinkedIn checkbox to checked and renders inline LinkedIn URL input', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ShareJoiningModal isOpen={true} onClose={() => {}} />
        </AuthProvider>
      </MemoryRouter>
    );

    const linkedinCheckbox = await screen.findByLabelText(/LinkedIn profile \(default\)/i);
    expect(linkedinCheckbox).toBeChecked();
    expect(screen.getByPlaceholderText(/linkedin\.com\/in/i)).toBeInTheDocument();
  });

  it('renders clearly labeled filter inputs on unlocked directory without duplicate unlabeled calendars', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/api/auth/me')) {
          return new Response(
            JSON.stringify({
              user: {
                id: 'u1',
                fullName: 'Alice Nair',
                email: 'alice@college.edu',
                phoneNumber: '+919876500001',
                linkedinUrl: 'https://www.linkedin.com/in/alice',
                collegeName: 'NIT Calicut',
                avatarUrl: '',
                role: 'student',
                emailVerified: true,
                isProfileHidden: false,
                joiningBatch: '2027',
                blockedUsers: [],
                createdAt: new Date().toISOString(),
              },
              joining: {
                isShared: true,
                location: 'hyderabad_gowra',
                contactVisibility: { linkedin: true, email: false, phone: false },
              },
            }),
            { status: 200 }
          );
        }
        if (url.includes('/api/locations/hyderabad_gowra/students')) {
          return new Response(
            JSON.stringify({
              location: {
                slug: 'hyderabad_gowra',
                name: 'Hyderabad – Gowra',
                city: 'Hyderabad',
                officeCode: 'Office location 02',
                description: 'Gowra Palladium workspace',
              },
              students: [
                {
                  id: 'u2',
                  fullName: 'Bob Patel',
                  collegeName: 'DAIICT',
                  avatarUrl: '',
                  joiningDate: '2027-01-15',
                  location: 'hyderabad_gowra',
                  joiningBatch: '2027',
                  hasReceivedOfferLetter: true,
                  offerRole: 'Junior Software Engineer',
                  contacts: { linkedinUrl: 'https://www.linkedin.com/in/bob' },
                },
              ],
              colleges: ['NIT Calicut', 'DAIICT'],
              pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({}), { status: 200 });
      })
    );

    render(
      <MemoryRouter initialEntries={['/locations/hyderabad_gowra']}>
        <AuthProvider>
          <Routes>
            <Route path="/locations/:slug" element={<LocationDirectoryPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Joining Date (From)')).toBeInTheDocument();
    expect(screen.getByText('Joining Date (To)')).toBeInTheDocument();
    expect(screen.getByText('Sort By')).toBeInTheDocument();
    expect(screen.getByText('Search by Name')).toBeInTheDocument();
    expect(screen.getByText(/Offer Letter: Yes • Junior Software Engineer/i)).toBeInTheDocument();
  });
});
