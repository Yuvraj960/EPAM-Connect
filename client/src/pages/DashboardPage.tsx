import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Lock,
  MapPin,
  Megaphone,
  Shield,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, type AnnouncementItem, type PublicStatsResponse } from '../lib/api';

export function DashboardPage() {
  const { user, joining } = useAuth();
  const [stats, setStats] = useState<PublicStatsResponse | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  useEffect(() => {
    apiRequest<PublicStatsResponse>('/api/stats/public').then(setStats).catch(() => {});
    apiRequest<{ announcements: AnnouncementItem[] }>('/api/stats/announcements')
      .then((res) => setAnnouncements(res.announcements))
      .catch(() => {});
  }, []);

  if (!user) return null;

  const profileChecks = [
    Boolean(user.fullName),
    Boolean(user.email),
    Boolean(user.phoneNumber),
    Boolean(user.collegeName),
    Boolean(user.linkedinUrl),
    Boolean(joining?.isShared),
  ];
  const completionPct = Math.round(
    (profileChecks.filter(Boolean).length / profileChecks.length) * 100
  );

  const currentLoc = stats?.locations.find((l) => l.slug === joining?.location);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome back, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.collegeName} • Batch {user.joiningBatch}
            {user.role === 'admin' && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                <Shield className="h-3 w-3" /> Superuser Admin
              </span>
            )}
          </p>
        </div>

        <Link
          to="/profile"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Manage Profile &amp; Privacy
        </Link>
      </div>

      {/* Prominent CTA if joining info is not yet shared */}
      {!joining?.isShared && user.role !== 'admin' && (
        <div className="mt-6 rounded-2xl border border-blue-200 bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-md">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-200">
                <Lock className="h-3.5 w-3.5" /> Directory Locked
              </span>
              <h2 className="mt-3 text-xl font-bold">
                Share your joining information to connect with your future colleagues.
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Your profile is hidden by default. Submit your joining date, office location, and
                contact consent to unlock all four student directories.
              </p>
            </div>
            <Link
              to="/locations?share=1"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-400"
            >
              Share Joining Information
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Status Grid */}
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Profile Completion
          </p>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900">{completionPct}%</span>
            <span className="text-xs text-slate-500">
              {user.linkedinUrl ? 'LinkedIn added' : 'Add LinkedIn to reach 100%'}
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Joining Information Status
          </p>
          {joining?.isShared ? (
            <div className="mt-3 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Shared &amp; Directory Unlocked
              </div>
              <p className="flex items-center gap-1.5 pt-1 text-sm font-semibold text-slate-900">
                <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
                {currentLoc?.name || joining.location}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-slate-600">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                DOJ:{' '}
                {new Date(joining.joiningDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          ) : user.role === 'admin' ? (
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                <Shield className="h-3.5 w-3.5" /> Superuser Access
              </span>
              <p className="mt-2 text-xs text-slate-600">
                Admins can browse all student directories and unshared profiles without sharing joining info.
              </p>
            </div>
          ) : (
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                Not Shared (Hidden)
              </span>
              <p className="mt-2 text-xs text-slate-500">
                Only you can see your profile until you share joining info.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {user.role === 'admin' ? 'Platform Overview' : 'Peers at Your Location'}
          </p>
          {user.role === 'admin' ? (
            <div className="mt-3">
              <p className="text-3xl font-bold text-slate-900">
                {stats ? stats.stats.registeredStudents : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                registered students across {stats?.stats.activeLocations ?? 4} offices
              </p>
              <Link
                to="/admin"
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
              >
                Open Admin Console <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : joining?.isShared && currentLoc ? (
            <div className="mt-3">
              <p className="text-3xl font-bold text-slate-900">{currentLoc.sharedCount}</p>
              <p className="mt-1 text-xs text-slate-600">
                students currently visible in {currentLoc.name}
              </p>
              <Link
                to={`/locations/${currentLoc.slug}`}
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
              >
                Open directory <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-3xl font-bold text-slate-900">
                {stats ? stats.stats.sharedProfiles : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                total students shared across {stats?.stats.activeLocations ?? 4} offices
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions & Announcements */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <h2 className="text-lg font-bold text-slate-900">Quick Navigation</h2>
          <Link
            to="/locations"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Joining Locations</p>
                <p className="text-xs text-slate-500">Browse all 4 office directories</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>

          <Link
            to="/help"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Student Help &amp; Guides</p>
                <p className="text-xs text-slate-500">Community knowledge base</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>

          <Link
            to="/roommates"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Roommate Finder</p>
                <p className="text-xs text-slate-500">Coordinate accommodation &amp; commute</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
        </div>

        <div className="lg:col-span-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Megaphone className="h-5 w-5 text-blue-600" />
            Community Announcements
          </h2>
          <div className="mt-4 space-y-3">
            {announcements.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                No announcements yet.
              </div>
            ) : (
              announcements.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{item.title}</h3>
                    {item.isPinned && (
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                        Pinned
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{item.body}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
