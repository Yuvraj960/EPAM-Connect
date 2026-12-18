import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  MapPin,
  Megaphone,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { INITIAL_LOCATIONS } from '@epam-connect/shared';
import { ApiError, apiRequest, type AnnouncementItem } from '../lib/api';

interface AdminStudent {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  linkedinUrl: string;
  collegeName: string;
  role: 'student' | 'admin';
  hasReceivedOfferLetter: boolean;
  offerRole: string;
  emailVerified: boolean;
  isProfileHidden: boolean;
  isSuspended: boolean;
  joiningBatch: string;
  createdAt: string;
  joining: {
    joiningDate: string;
    location: string;
    isShared: boolean;
    contactVisibility: { linkedin: boolean; email: boolean; phone: boolean };
  } | null;
}

interface AdminReport {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string;
  status: string;
  reportedBy: { fullName: string; email: string } | null;
  createdAt: string;
}

interface AdminLocation {
  slug: string;
  name: string;
  city: string;
  officeCode: string;
  isActive: boolean;
}

export function AdminDashboardPage() {
  const [tab, setTab] = useState<'students' | 'reports' | 'announcements' | 'locations'>(
    'students'
  );
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  // Students state
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [locFilter, setLocFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Reports state
  const [reports, setReports] = useState<AdminReport[]>([]);

  // Announcements state
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [annForm, setAnnForm] = useState({
    title: '',
    body: '',
    location: 'all',
    joiningBatch: '2027',
    isPinned: false,
  });

  // Locations state
  const [locations, setLocations] = useState<AdminLocation[]>([]);
  const [locForm, setLocForm] = useState({
    slug: '',
    name: '',
    city: '',
    officeCode: 'New office',
    description: '',
  });

  const loadStudents = useCallback(() => {
    const qs = new URLSearchParams({ location: locFilter, status: statusFilter });
    if (search.trim()) qs.set('search', search.trim());
    apiRequest<{ students: AdminStudent[] }>(`/api/admin/students?${qs.toString()}`)
      .then((res) => setStudents(res.students))
      .catch(() => {});
  }, [locFilter, statusFilter, search]);

  const loadReports = useCallback(() => {
    apiRequest<{ reports: AdminReport[] }>('/api/admin/reports')
      .then((res) => setReports(res.reports))
      .catch(() => {});
  }, []);

  const loadAnnouncements = useCallback(() => {
    apiRequest<{ announcements: AnnouncementItem[] }>('/api/stats/announcements')
      .then((res) => setAnnouncements(res.announcements))
      .catch(() => {});
  }, []);

  const loadLocations = useCallback(() => {
    apiRequest<{ locations: AdminLocation[] }>('/api/admin/locations')
      .then((res) => setLocations(res.locations))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadStudents();
    loadReports();
    loadAnnouncements();
    loadLocations();
  }, [loadStudents, loadReports, loadAnnouncements, loadLocations]);

  const handleToggleSuspend = async (student: AdminStudent) => {
    await apiRequest(`/api/admin/users/${student.id}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ isSuspended: !student.isSuspended }),
    });
    loadStudents();
  };

  const handleDeleteUser = async (student: AdminStudent) => {
    if (!window.confirm(`Permanently delete ${student.fullName}?`)) return;
    await apiRequest(`/api/admin/users/${student.id}`, { method: 'DELETE' });
    loadStudents();
  };

  const handleReportStatus = async (id: string, status: string, hideTargetPost = false) => {
    await apiRequest(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, hideTargetPost }),
    });
    loadReports();
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionErr('');
    setActionMsg('');
    try {
      await apiRequest('/api/admin/announcements', {
        method: 'POST',
        body: JSON.stringify(annForm),
      });
      setAnnForm({ title: '', body: '', location: 'all', joiningBatch: '2027', isPinned: false });
      setActionMsg('Announcement published and students notified.');
      loadAnnouncements();
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Failed to publish announcement.');
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionErr('');
    setActionMsg('');
    try {
      await apiRequest('/api/admin/locations', {
        method: 'POST',
        body: JSON.stringify(locForm),
      });
      setLocForm({ slug: '', name: '', city: '', officeCode: 'New office', description: '' });
      setActionMsg('Location added successfully.');
      loadLocations();
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Failed to add location.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            <Shield className="h-3.5 w-3.5" /> Superuser Admin Console
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Platform &amp; Moderation Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Full visibility across all students, locations, unshared profiles, reports, and platform
            configuration.
          </p>
        </div>
      </div>

      {actionErr && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionErr}
        </div>
      )}
      {actionMsg && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {actionMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'students', label: `All Students (${students.length})`, icon: Users },
          {
            key: 'reports',
            label: `Reports (${reports.filter((r) => r.status === 'pending').length} pending)`,
            icon: AlertTriangle,
          },
          { key: 'announcements', label: 'Announcements', icon: Megaphone },
          { key: 'locations', label: 'Locations', icon: MapPin },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === item.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Superuser All-Students Table */}
      {tab === 'students' && (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, email, college, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={locFilter}
              onChange={(e) => setLocFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="all">All Locations + Unshared</option>
              <option value="unshared">Not Yet Shared</option>
              {(locations.length > 0 ? locations : INITIAL_LOCATIONS).map((l) => (
                <option key={l.slug} value={l.slug}>
                  {l.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="verified">Email Verified</option>
              <option value="unverified">Unverified</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Contact Details (Superuser)</th>
                  <th className="px-4 py-3 font-semibold">Joining Info</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">
                        {s.fullName}{' '}
                        {s.role === 'admin' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                            ADMIN
                          </span>
                        )}
                      </p>
                      <p className="text-slate-500">
                        {s.collegeName} • Batch {s.joiningBatch}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                        Offer Letter:{' '}
                        {s.hasReceivedOfferLetter
                          ? `Yes${s.offerRole ? ` (${s.offerRole})` : ''}`
                          : 'No'}
                      </p>
                    </td>
                    <td className="px-4 py-3 space-y-0.5 text-slate-700">
                      <p>{s.email}</p>
                      <p>{s.phoneNumber}</p>
                      {s.linkedinUrl && (
                        <a
                          href={s.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 underline"
                        >
                          LinkedIn
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {s.joining?.isShared ? (
                        <div>
                          <p className="font-semibold text-emerald-700">{s.joining.location}</p>
                          <p className="text-slate-500">
                            DOJ: {new Date(s.joining.joiningDate).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                          Not shared
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 font-semibold ${
                          s.emailVerified
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {s.emailVerified ? 'Verified' : 'Unverified'}
                      </span>
                      {s.isSuspended && (
                        <span className="ml-1 inline-block rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                          Suspended
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {s.role !== 'admin' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSuspend(s)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Ban className="h-3 w-3" />
                            {s.isSuspended ? 'Unsuspend' : 'Suspend'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(s)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Reports */}
      {tab === 'reports' && (
        <div className="mt-6 space-y-3">
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No reports submitted.
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                    {r.targetType} • {r.status}
                  </span>
                  <h3 className="mt-2 font-bold text-slate-900">{r.reason}</h3>
                  {r.details && <p className="mt-1 text-sm text-slate-600">{r.details}</p>}
                  <p className="mt-1 text-xs text-slate-400">
                    Reported by {r.reportedBy?.fullName || 'Unknown'} ({r.reportedBy?.email}) •
                    Target ID: {r.targetId}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleReportStatus(r.id, 'resolved', r.targetType === 'post')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReportStatus(r.id, 'dismissed')}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Announcements */}
      {tab === 'announcements' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleCreateAnnouncement}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-slate-900">Publish Announcement</h2>
            <input
              type="text"
              required
              placeholder="Announcement title"
              value={annForm.title}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <textarea
              rows={4}
              required
              placeholder="Message for students..."
              value={annForm.body}
              onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={annForm.isPinned}
                onChange={(e) => setAnnForm({ ...annForm, isPinned: e.target.checked })}
              />
              Pin announcement to top of Dashboard
            </label>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Publish &amp; Notify Students
            </button>
          </form>

          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <h3 className="font-bold text-slate-900">{a.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{a.body}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/announcements/${a.id}`, { method: 'DELETE' });
                    loadAnnouncements();
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Locations */}
      {tab === 'locations' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleAddLocation}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-slate-900">Add New Joining Location</h2>
            <input
              type="text"
              required
              placeholder="Slug (e.g. bengaluru_bellandur)"
              value={locForm.slug}
              onChange={(e) => setLocForm({ ...locForm, slug: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Display Name (e.g. Bengaluru – Bellandur)"
              value={locForm.name}
              onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="City"
              value={locForm.city}
              onChange={(e) => setLocForm({ ...locForm, city: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Description"
              value={locForm.description}
              onChange={(e) => setLocForm({ ...locForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Add Location
            </button>
          </form>

          <div className="space-y-3">
            {locations.map((loc) => (
              <div
                key={loc.slug}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="font-bold text-slate-900">{loc.name}</p>
                  <p className="text-xs text-slate-500">
                    {loc.slug} • {loc.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/locations/${loc.slug}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ isActive: !loc.isActive }),
                    });
                    loadLocations();
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    loc.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {loc.isActive ? 'Active' : 'Inactive'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
