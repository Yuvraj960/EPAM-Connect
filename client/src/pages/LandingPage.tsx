import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiRequest, type PublicStatsResponse } from '../lib/api';
import { INITIAL_LOCATIONS } from '@epam-connect/shared';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();
  const [data, setData] = useState<PublicStatsResponse | null>(null);

  useEffect(() => {
    apiRequest<PublicStatsResponse>('/api/stats/public')
      .then(setData)
      .catch(() => {});
  }, []);

  const locations =
    data?.locations ??
    INITIAL_LOCATIONS.map((l) => ({
      ...l,
      sharedCount: 0,
    }));

  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.28),_transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Independent Student Community • Batch 2027
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Starting your EPAM journey soon?
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-300 sm:text-xl">
              You don&apos;t have to start alone. Connect with fellow students, find your
              office-location buddies, and prepare for your new journey together.
            </p>
            <p className="mt-2 text-sm font-medium text-blue-400">
              Connect before you join. Grow together.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500"
                >
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500"
                  >
                    Create Student Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Log In
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Live Platform Statistics */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Registered Students
              </p>
              <p className="mt-1 text-3xl font-bold text-white">
                {data ? data.stats.registeredStudents : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Shared Profiles
              </p>
              <p className="mt-1 text-3xl font-bold text-blue-400">
                {data ? data.stats.sharedProfiles : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Joining Locations
              </p>
              <p className="mt-1 text-3xl font-bold text-white">
                {data ? data.stats.activeLocations : 4}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Four Joining Locations */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Joining Locations</h2>
            <p className="mt-1 text-sm text-slate-600">
              See how many students have voluntarily shared their joining details for each campus.
            </p>
          </div>
          <Link
            to={user ? '/locations' : '/register'}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Explore directories →
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {locations.map((loc) => (
            <Link
              key={loc.slug}
              to={user ? `/locations/${loc.slug}` : '/login'}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <span className="whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {loc.officeCode}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-blue-600">
                  {loc.name}
                </h3>
                <p className="mt-1 flex items-start gap-1.5 text-xs leading-snug text-slate-500">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{loc.addressHint || loc.city}</span>
                </p>
                <p className="mt-2 text-sm text-slate-600">{loc.description}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Users className="h-4 w-4 text-blue-600" />
                  {loc.sharedCount} {loc.sharedCount === 1 ? 'student' : 'students'} shared
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works & Privacy */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900">How EPAM Connect Works</h2>
            <p className="mt-1 text-sm text-slate-600">
              Built around privacy-by-default and reciprocal community sharing.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <CheckCircle2 className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                1. Register &amp; Stay Private by Default
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Create your verified student account. Newly registered profiles are completely hidden
                from every directory until you opt in.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Lock className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                2. Share Joining Info with Consent
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Choose your joining date, office location, and exactly which contact methods
                (LinkedIn, email, or phone) peers can see. Withdraw anytime.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Users className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                3. Unlock Directories &amp; Relocate Together
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Once you share, explore all four location directories, find college batchmates,
                coordinate roommates, and access community guides.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
