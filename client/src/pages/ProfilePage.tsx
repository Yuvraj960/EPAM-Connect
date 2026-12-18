import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, ShieldAlert, Trash2, UserCheck } from 'lucide-react';
import { changePasswordSchema, updateProfileSchema } from '@epam-connect/shared';
import { ApiError, apiRequest, type UserProfile } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ShareJoiningModal } from '../components/ShareJoiningModal';
import { OfferLetterFields } from '../components/OfferLetterFields';

export function ProfilePage() {
  const { user, joining, refreshAuth, setAuthState } = useAuth();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    linkedinUrl: user?.linkedinUrl || '',
    collegeName: user?.collegeName || '',
    avatarUrl: user?.avatarUrl || '',
    hasReceivedOfferLetter: Boolean(user?.hasReceivedOfferLetter),
    offerRole: user?.offerRole || '',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const [privacyMsg, setPrivacyMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      fullName: user.fullName || '',
      phoneNumber: user.phoneNumber || '',
      linkedinUrl: user.linkedinUrl || '',
      collegeName: user.collegeName || '',
      avatarUrl: user.avatarUrl || '',
      hasReceivedOfferLetter: Boolean(user.hasReceivedOfferLetter),
      offerRole: user.offerRole || '',
    });
  }, [user]);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    const parsed = updateProfileSchema.safeParse(profileForm);
    if (!parsed.success) {
      setProfileErr(parsed.error.issues[0]?.message || 'Check your profile fields.');
      return;
    }

    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify(parsed.data),
      });
      setAuthState(res.user, joining);
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : 'Failed to update profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    const parsed = changePasswordSchema.safeParse(pwForm);
    if (!parsed.success) {
      setPwErr(parsed.error.issues[0]?.message || 'Invalid password input.');
      return;
    }

    try {
      const res = await apiRequest<{ message: string }>('/api/users/me/password', {
        method: 'PUT',
        body: JSON.stringify(parsed.data),
      });
      setPwMsg(res.message);
      setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      setPwErr(err instanceof ApiError ? err.message : 'Failed to change password.');
    }
  };

  const handleToggleHidden = async () => {
    setPrivacyMsg('');
    const res = await apiRequest<{ user: UserProfile }>('/api/users/me/visibility', {
      method: 'PATCH',
      body: JSON.stringify({ isProfileHidden: !user.isProfileHidden }),
    });
    setAuthState(res.user, joining);
    setPrivacyMsg(
      res.user.isProfileHidden
        ? 'Your profile is now temporarily hidden from directories.'
        : 'Your profile visibility is restored.'
    );
  };

  const handleWithdrawJoining = async () => {
    setPrivacyMsg('');
    await apiRequest('/api/joining/me', { method: 'DELETE' });
    await refreshAuth();
    setPrivacyMsg(
      'Your joining information has been withdrawn. You still have full access to your profile and privacy settings.'
    );
  };

  const handleDeleteAccount = async () => {
    await apiRequest('/api/users/me', { method: 'DELETE' });
    setAuthState(null, null);
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile &amp; Privacy Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your personal details, password, joining visibility, and account controls.
        </p>
      </div>

      {/* Personal Information */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <UserCheck className="h-5 w-5 text-blue-600" />
          Personal Details
        </h2>
        {profileErr && (
          <div className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{profileErr}</div>
        )}
        {profileMsg && (
          <div className="mt-3 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
            {profileMsg}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              value={profileForm.fullName}
              onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Email (Read-only)</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Phone Number</label>
            <input
              type="tel"
              value={profileForm.phoneNumber}
              onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">College Name</label>
            <input
              type="text"
              value={profileForm.collegeName}
              onChange={(e) => setProfileForm({ ...profileForm, collegeName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">LinkedIn Profile URL</label>
            <input
              type="url"
              value={profileForm.linkedinUrl}
              onChange={(e) => setProfileForm({ ...profileForm, linkedinUrl: e.target.value })}
              placeholder="https://www.linkedin.com/in/username"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <OfferLetterFields
              hasReceivedOfferLetter={profileForm.hasReceivedOfferLetter}
              offerRole={profileForm.offerRole}
              namePrefix="profile-offer"
              onChange={({ hasReceivedOfferLetter, offerRole }) =>
                setProfileForm({ ...profileForm, hasReceivedOfferLetter, offerRole })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Save Profile Changes
            </button>
          </div>
        </form>
      </section>

      {/* Privacy & Joining Visibility Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          {user.isProfileHidden ? (
            <EyeOff className="h-5 w-5 text-amber-600" />
          ) : (
            <Eye className="h-5 w-5 text-blue-600" />
          )}
          Privacy &amp; Directory Controls
        </h2>
        {privacyMsg && (
          <div className="mt-3 rounded-xl bg-blue-50 px-4 py-2.5 text-sm text-blue-800">{privacyMsg}</div>
        )}

        <div className="mt-4 space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-slate-900">Temporarily Hide Profile</p>
              <p className="text-xs text-slate-500">
                Hide yourself from location directories without deleting your joining details.
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleHidden}
              className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                user.isProfileHidden
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {user.isProfileHidden ? 'Unhide Profile' : 'Hide Profile Temporarily'}
            </button>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Joining Information &amp; Contact Visibility
              </p>
              <p className="text-xs text-slate-500">
                {joining?.isShared
                  ? 'Update your joining date, location, or which contact methods are visible.'
                  : 'Share your joining date, office location, and contact consent to unlock directories.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {joining?.isShared ? 'Edit Joining & Visibility' : 'Share Joining Info'}
            </button>
          </div>

          {joining?.isShared && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">Withdraw Joining Information</p>
                <p className="text-xs text-slate-600">
                  Remove your listing from all location directories. This locks directories until you
                  share again, without locking your account.
                </p>
              </div>
              <button
                type="button"
                onClick={handleWithdrawJoining}
                className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                Withdraw Joining Info
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <KeyRound className="h-5 w-5 text-blue-600" />
          Change Password
        </h2>
        {pwErr && (
          <div className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{pwErr}</div>
        )}
        {pwMsg && (
          <div className="mt-3 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">{pwMsg}</div>
        )}
        <form onSubmit={handleChangePassword} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="password"
            required
            placeholder="New password"
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={pwForm.confirmNewPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Update Password
            </button>
          </div>
        </form>
      </section>

      {/* Delete Account */}
      <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-red-700">
          <ShieldAlert className="h-5 w-5" />
          Danger Zone
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Permanently delete your account and remove all joining information.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            Delete My Account
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4">
            <span className="text-sm font-medium text-red-800">
              Are you sure? This action cannot be undone.
            </span>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Yes, Delete Permanently
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        )}
      </section>

      <ShareJoiningModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        onSaved={() => setPrivacyMsg('Joining information and contact visibility updated.')}
      />
    </div>
  );
}
