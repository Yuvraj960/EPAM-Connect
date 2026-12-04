import { useEffect, useState } from 'react';
import { X, CheckCircle2, Linkedin, Mail, Phone } from 'lucide-react';
import { INITIAL_LOCATIONS, shareJoiningSchema } from '@epam-connect/shared';
import { ApiError, apiRequest, type JoiningDetails, type LocationSummary, type UserProfile } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface ShareJoiningModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultLocation?: string;
  locations?: LocationSummary[];
  onSaved?: () => void;
}

export function ShareJoiningModal({
  isOpen,
  onClose,
  defaultLocation,
  locations,
  onSaved,
}: ShareJoiningModalProps) {
  const { user, joining, setAuthState } = useAuth();

  const availableLocations =
    locations && locations.length > 0
      ? locations
      : INITIAL_LOCATIONS.map((l) => ({ ...l, sharedCount: 0 }));

  const [joiningDate, setJoiningDate] = useState('');
  const [location, setLocation] = useState(defaultLocation || availableLocations[0]?.slug || 'hyderabad_sattva');
  const [joiningBatch, setJoiningBatch] = useState(user?.joiningBatch || '2027');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [visibility, setVisibility] = useState({
    linkedin: joining?.contactVisibility?.linkedin ?? true,
    email: joining?.contactVisibility?.email ?? false,
    phone: joining?.contactVisibility?.phone ?? false,
  });
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setJoiningDate(
      joining?.joiningDate ? new Date(joining.joiningDate).toISOString().slice(0, 10) : ''
    );
    setLocation(joining?.location || defaultLocation || availableLocations[0]?.slug || 'hyderabad_sattva');
    setJoiningBatch(joining?.joiningBatch || user?.joiningBatch || '2027');
    setLinkedinUrl(user?.linkedinUrl || '');
    setVisibility({
      linkedin: joining?.contactVisibility?.linkedin ?? true,
      email: joining?.contactVisibility?.email ?? false,
      phone: joining?.contactVisibility?.phone ?? false,
    });
    setConsentConfirmed(Boolean(joining?.isShared));
    setError('');
  }, [isOpen, joining, user, defaultLocation]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = shareJoiningSchema.safeParse({
      joiningDate,
      location,
      joiningBatch,
      linkedinUrl,
      contactVisibility: visibility,
      consentConfirmed,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your joining details.');
      return;
    }

    if (visibility.linkedin && !linkedinUrl.trim() && !visibility.email && !visibility.phone) {
      setError('Add your LinkedIn profile URL below, or select Email / Phone to share.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ joining: JoiningDetails; user: UserProfile }>(
        '/api/joining/share',
        {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        }
      );
      setAuthState(res.user, res.joining);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save joining information.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Share Joining Information</h2>
            <p className="mt-1 text-sm text-slate-600">
              Connect with students joining your office location.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Date of Joining *</label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Joining Batch *</label>
              <input
                type="text"
                required
                value={joiningBatch}
                onChange={(e) => setJoiningBatch(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Joining Location *</label>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            >
              {availableLocations.map((loc) => (
                <option key={loc.slug} value={loc.slug}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              LinkedIn Profile URL
              {visibility.linkedin && !linkedinUrl.trim() && (
                <span className="ml-1.5 text-xs font-normal text-amber-600">
                  (Add URL to share LinkedIn)
                </span>
              )}
            </label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://www.linkedin.com/in/your-handle"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700">
              Choose contact information to share *
            </p>
            <p className="text-xs text-slate-500">
              At least one option must be selected. Unselected fields are never exposed by our API.
            </p>

            <div className="mt-2.5 space-y-2">
              <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm hover:bg-slate-50">
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  <Linkedin className="h-4 w-4 text-blue-600" />
                  LinkedIn profile (default)
                </span>
                <input
                  type="checkbox"
                  checked={visibility.linkedin}
                  onChange={(e) => setVisibility({ ...visibility, linkedin: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm hover:bg-slate-50">
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  <Mail className="h-4 w-4 text-slate-600" />
                  Email address ({user.email})
                </span>
                <input
                  type="checkbox"
                  checked={visibility.email}
                  onChange={(e) => setVisibility({ ...visibility, email: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm hover:bg-slate-50">
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  <Phone className="h-4 w-4 text-slate-600" />
                  Phone number ({user.phoneNumber})
                </span>
                <input
                  type="checkbox"
                  checked={visibility.phone}
                  onChange={(e) => setVisibility({ ...visibility, phone: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={consentConfirmed}
              onChange={(e) => setConsentConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>
              I explicitly consent to listing my joining date, location, college, and the selected
              contact details above in EPAM Connect student directories.
            </span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? 'Saving...' : 'Share Joining Information'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
