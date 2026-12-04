import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Flag,
  GraduationCap,
  IndianRupee,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  FOOD_PREFERENCES,
  INITIAL_LOCATIONS,
  ROOM_TYPES,
  roommateProfileSchema,
} from '@epam-connect/shared';
import { ApiError, apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LockedDirectoryState } from '../components/LockedDirectoryState';
import { ShareJoiningModal } from '../components/ShareJoiningModal';
import { ReportModal } from '../components/ReportModal';

interface RoommateListing {
  id: string;
  userId: string;
  fullName: string;
  collegeName: string;
  location: string;
  preferredLocality: string;
  monthlyBudget: number;
  roomType: string;
  moveInDate: string;
  foodPreference: string;
  notes: string;
  contacts: {
    linkedinUrl?: string;
    email?: string;
    phoneNumber?: string;
  };
}

export function RoommatesPage() {
  const { user, joining } = useAuth();
  const [listings, setListings] = useState<RoommateListing[]>([]);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);

  const [locationFilter, setLocationFilter] = useState('all');
  const [maxBudget, setMaxBudget] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [reportId, setReportId] = useState<string | null>(null);

  const [form, setForm] = useState({
    location: joining?.location || 'hyderabad_sattva',
    preferredLocality: '',
    monthlyBudget: 12000,
    roomType: 'shared_room',
    moveInDate: '',
    foodPreference: 'no_preference',
    notes: '',
    contactVisibility: {
      linkedin: Boolean(user?.linkedinUrl),
      email: true,
      phone: false,
    },
    consentConfirmed: false,
  });

  const loadListings = useCallback(async () => {
    setLoading(true);
    setLocked(false);
    const qs = new URLSearchParams();
    if (locationFilter !== 'all') qs.set('location', locationFilter);
    if (maxBudget) qs.set('maxBudget', maxBudget);

    try {
      const res = await apiRequest<{ roommates: RoommateListing[] }>(
        `/api/roommates?${qs.toString()}`
      );
      setListings(res.roommates);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'JOINING_INFO_REQUIRED') {
        setLocked(true);
      }
    } finally {
      setLoading(false);
    }
  }, [locationFilter, maxBudget]);

  const loadMine = useCallback(async () => {
    try {
      const res = await apiRequest<{
        listing: {
          location: string;
          preferredLocality: string;
          monthlyBudget: number;
          roomType: string;
          moveInDate: string;
          foodPreference: string;
          notes: string;
          contactVisibility: { linkedin: boolean; email: boolean; phone: boolean };
        } | null;
      }>('/api/roommates/me');
      if (res.listing) {
        setForm({
          location: res.listing.location,
          preferredLocality: res.listing.preferredLocality,
          monthlyBudget: res.listing.monthlyBudget,
          roomType: res.listing.roomType,
          moveInDate: res.listing.moveInDate ? res.listing.moveInDate.slice(0, 10) : '',
          foodPreference: res.listing.foodPreference,
          notes: res.listing.notes || '',
          contactVisibility: res.listing.contactVisibility,
          consentConfirmed: true,
        });
      }
    } catch {
      // Ignore if not loaded
    }
  }, []);

  useEffect(() => {
    void loadListings();
    void loadMine();
  }, [loadListings, loadMine]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    const parsed = roommateProfileSchema.safeParse({
      ...form,
      monthlyBudget: Number(form.monthlyBudget),
    });
    if (!parsed.success) {
      setFormErr(parsed.error.issues[0]?.message || 'Check your roommate details.');
      return;
    }
    try {
      await apiRequest('/api/roommates/me', {
        method: 'PUT',
        body: JSON.stringify(parsed.data),
      });
      setShowForm(false);
      void loadListings();
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Failed to save listing.');
    }
  };

  const handleRemoveMine = async () => {
    await apiRequest('/api/roommates/me', { method: 'DELETE' });
    void loadListings();
  };

  if (locked) {
    return (
      <>
        <LockedDirectoryState onShareClick={() => setShareOpen(true)} />
        <ShareJoiningModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          onSaved={loadListings}
        />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Roommate &amp; Accommodation Finder
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Find students looking for shared flats, PGs, or roommates near your campus.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Post / Edit My Listing
          </button>
          {listings.some((l) => l.userId === user?.id) && (
            <button
              type="button"
              onClick={handleRemoveMine}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Trash2 className="h-4 w-4" /> Remove Mine
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900">Your Roommate Preferences</h2>
          {formErr && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{formErr}</div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Office Location</label>
              <select
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {INITIAL_LOCATIONS.map((l) => (
                  <option key={l.slug} value={l.slug}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Preferred Locality *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Madhapur / Kondapur"
                value={form.preferredLocality}
                onChange={(e) => setForm({ ...form, preferredLocality: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Monthly Budget (INR) *
              </label>
              <input
                type="number"
                min={2000}
                max={100000}
                required
                value={form.monthlyBudget}
                onChange={(e) => setForm({ ...form, monthlyBudget: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Room Sharing Type</label>
              <select
                value={form.roomType}
                onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm capitalize"
              >
                {ROOM_TYPES.map((r) => (
                  <option key={r} value={r}>
                    {r.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Move-in Date *</label>
              <input
                type="date"
                required
                value={form.moveInDate}
                onChange={(e) => setForm({ ...form, moveInDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Food Preference</label>
              <select
                value={form.foodPreference}
                onChange={(e) => setForm({ ...form, foodPreference: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm capitalize"
              >
                {FOOD_PREFERENCES.map((f) => (
                  <option key={f} value={f}>
                    {f.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            rows={2}
            placeholder="Optional notes (e.g. non-smoker, quiet study hours, looking for 2BHK near metro)..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.contactVisibility.linkedin}
                onChange={(e) =>
                  setForm({
                    ...form,
                    contactVisibility: { ...form.contactVisibility, linkedin: e.target.checked },
                  })
                }
              />
              Share LinkedIn
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.contactVisibility.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    contactVisibility: { ...form.contactVisibility, email: e.target.checked },
                  })
                }
              />
              Share Email
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.contactVisibility.phone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    contactVisibility: { ...form.contactVisibility, phone: e.target.checked },
                  })
                }
              />
              Share Phone
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={form.consentConfirmed}
              onChange={(e) => setForm({ ...form, consentConfirmed: e.target.checked })}
            />
            I consent to showing my selected contact details on the Roommate Finder board.
          </label>

          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Save Roommate Listing
          </button>
        </form>
      )}

      {/* Filter bar */}
      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="w-full sm:w-56">
          <label className="mb-1 block text-xs font-medium text-slate-500">Office Location</label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="all">All Locations</option>
            {INITIAL_LOCATIONS.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-48">
          <label className="mb-1 block text-xs font-medium text-slate-500">
            Max Budget (INR/month)
          </label>
          <input
            type="number"
            placeholder="e.g. 15000"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
        ) : listings.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No roommate listings match your filters yet.
          </div>
        ) : (
          listings.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900">{item.fullName}</h2>
                    <p className="flex items-start gap-1 text-xs text-slate-500">
                      <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{item.collegeName}</span>
                    </p>
                  </div>
                  {user && item.userId !== user.id && (
                    <button
                      type="button"
                      onClick={() => setReportId(item.id)}
                      className="rounded-lg p-1 text-slate-400 hover:text-red-600"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-700">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span>
                      {INITIAL_LOCATIONS.find((l) => l.slug === item.location)?.name ||
                        item.location}{' '}
                      — <span className="font-semibold">{item.preferredLocality}</span>
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <IndianRupee className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    Budget: ₹{item.monthlyBudget.toLocaleString('en-IN')}/month •{' '}
                    <span className="capitalize">{item.roomType.replace('_', ' ')}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    Move-in: {new Date(item.moveInDate).toLocaleDateString('en-IN')}
                  </p>
                </div>

                {item.notes && <p className="mt-3 text-xs text-slate-600">{item.notes}</p>}
              </div>

              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                {item.contacts.linkedinUrl && (
                  <a
                    href={item.contacts.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 font-semibold text-blue-600 hover:underline"
                  >
                    <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                  </a>
                )}
                {item.contacts.email && (
                  <p className="flex items-center gap-1.5 text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-slate-400" /> {item.contacts.email}
                  </p>
                )}
                {item.contacts.phoneNumber && (
                  <p className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> {item.contacts.phoneNumber}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <ReportModal
        isOpen={Boolean(reportId)}
        onClose={() => setReportId(null)}
        targetType="roommate"
        targetId={reportId || ''}
        targetLabel="roommate listing"
      />
    </div>
  );
}
