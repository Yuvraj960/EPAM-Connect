import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Lock, MapPin, Users } from 'lucide-react';
import { apiRequest, type LocationSummary } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ShareJoiningModal } from '../components/ShareJoiningModal';

export function LocationsPage() {
  const { user, joining } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(searchParams.get('share') === '1');

  const loadLocations = useCallback(() => {
    setLoading(true);
    apiRequest<{ locations: LocationSummary[] }>('/api/locations')
      .then((res) => setLocations(res.locations))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  const closeModal = () => {
    setShareOpen(false);
    if (searchParams.get('share')) {
      setSearchParams({});
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Joining Locations</h1>
          <p className="mt-1 text-sm text-slate-600">
            Select an office campus to view fellow students joining that location.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          {joining?.isShared ? 'Update Joining Information' : 'Share Joining Information'}
        </button>
      </div>

      {!joining?.isShared && user?.role !== 'admin' && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            Directories are locked until you share your own joining information. Click any location
            or use the button above to get started.
          </span>
        </div>
      )}

      {joining?.isShared && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Directory unlocked! Since you shared your joining details, you can explore all campus
            directories below.
          </span>
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {locations.map((loc) => (
            <Link
              key={loc.slug}
              to={`/locations/${loc.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-blue-400">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <span className="whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {loc.officeCode}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-blue-600">
                  {loc.name}
                </h2>
                <p className="mt-1 flex items-start gap-1.5 text-xs leading-snug text-slate-500">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{loc.addressHint || loc.city}</span>
                </p>
                <p className="mt-2 text-sm text-slate-600">{loc.description}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Users className="h-4 w-4 text-blue-600" />
                  {loc.sharedCount} {loc.sharedCount === 1 ? 'student' : 'students'}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
              </div>
            </Link>
          ))}
        </div>
      )}

      <ShareJoiningModal
        isOpen={shareOpen}
        onClose={closeModal}
        locations={locations}
        onSaved={loadLocations}
      />
    </div>
  );
}
