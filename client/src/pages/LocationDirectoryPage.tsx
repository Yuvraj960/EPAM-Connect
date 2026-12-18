import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flag,
  GraduationCap,
  Linkedin,
  Mail,
  Phone,
  RotateCcw,
  Search,
  UserX,
} from 'lucide-react';
import { ApiError, apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LockedDirectoryState } from '../components/LockedDirectoryState';
import { ShareJoiningModal } from '../components/ShareJoiningModal';
import { ReportModal } from '../components/ReportModal';

interface DirectoryStudent {
  id: string;
  fullName: string;
  collegeName: string;
  avatarUrl: string;
  joiningDate: string;
  location: string;
  joiningBatch: string;
  hasReceivedOfferLetter: boolean;
  offerRole: string;
  contacts: {
    linkedinUrl?: string;
    email?: string;
    phoneNumber?: string;
  };
}

interface DirectoryResponse {
  location: {
    slug: string;
    name: string;
    city: string;
    officeCode: string;
    description: string;
  };
  students: DirectoryStudent[];
  colleges: string[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function LocationDirectoryPage() {
  const { slug = '' } = useParams();
  const { user, refreshAuth } = useAuth();

  const [data, setData] = useState<DirectoryResponse | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [college, setCollege] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState('doj_asc');
  const [page, setPage] = useState(1);

  const [shareOpen, setShareOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);

  const hasActiveFilters = Boolean(search || college || dateFrom || dateTo || sort !== 'doj_asc');

  const clearFilters = () => {
    setSearch('');
    setCollege('');
    setDateFrom('');
    setDateTo('');
    setSort('doj_asc');
    setPage(1);
  };

  const fetchDirectory = useCallback(async () => {
    setLoading(true);
    setError('');
    setLocked(false);

    const qs = new URLSearchParams({
      page: String(page),
      limit: '12',
      sort,
    });
    if (search.trim()) qs.set('search', search.trim());
    if (college.trim()) qs.set('college', college.trim());
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);

    try {
      const res = await apiRequest<DirectoryResponse>(
        `/api/locations/${encodeURIComponent(slug)}/students?${qs.toString()}`
      );
      setData(res);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'JOINING_INFO_REQUIRED') {
        setLocked(true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Unable to load directory.');
      }
    } finally {
      setLoading(false);
    }
  }, [slug, page, sort, search, college, dateFrom, dateTo]);

  useEffect(() => {
    void fetchDirectory();
  }, [fetchDirectory]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleBlockUser = async (targetId: string, fullName: string) => {
    if (!window.confirm(`Block ${fullName}? They will be hidden from your directory view.`)) {
      return;
    }
    await apiRequest(`/api/users/me/block/${targetId}`, { method: 'POST' });
    await refreshAuth();
    void fetchDirectory();
  };

  if (locked) {
    return (
      <>
        <LockedDirectoryState onShareClick={() => setShareOpen(true)} />
        <ShareJoiningModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          defaultLocation={slug}
          onSaved={fetchDirectory}
        />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/locations"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Locations
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {data?.location.name || slug}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Directory unlocked
            </span>
          </div>
          {data?.location.description && (
            <p className="mt-1 text-sm text-slate-600">{data.location.description}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
        >
          Edit My Joining Info
        </button>
      </div>

      {/* Filters - flex-wrap with explicit labels so native date inputs never overlap */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Search by Name
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search student by name..."
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="w-full sm:w-48">
            <label className="mb-1 block text-xs font-medium text-slate-500">College</label>
            <select
              value={college}
              onChange={(e) => {
                setCollege(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Colleges</option>
              {(data?.colleges || []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-44">
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Joining Date (From)
            </label>
            <input
              type="date"
              aria-label="Joining date from"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="w-full sm:w-44">
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Joining Date (To)
            </label>
            <input
              type="date"
              aria-label="Joining date to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="w-full sm:w-44">
            <label className="mb-1 block text-xs font-medium text-slate-500">Sort By</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="doj_asc">DOJ: Earliest first</option>
              <option value="doj_desc">DOJ: Latest first</option>
              <option value="newest">Recently shared</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : data && data.students.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No matching students found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or check back as more students share their joining details.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data?.students.map((student) => (
              <article
                key={student.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-blue-400">
                        {student.fullName
                          .split(' ')
                          .slice(0, 2)
                          .map((p) => p[0])
                          .join('')
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate font-bold text-slate-900">{student.fullName}</h2>
                        <p className="mt-0.5 flex items-start gap-1 text-xs text-slate-500">
                          <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span className="break-words">{student.collegeName}</span>
                        </p>
                      </div>
                    </div>

                    {user && student.id !== user.id && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          title="Report profile"
                          onClick={() =>
                            setReportTarget({ id: student.id, name: student.fullName })
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Block user"
                          onClick={() => handleBlockUser(student.id, student.fullName)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    DOJ:{' '}
                    {new Date(student.joiningDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>

                  <div className="mt-2.5">
                    {student.hasReceivedOfferLetter ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        Offer Letter: Yes
                        {student.offerRole ? ` • ${student.offerRole}` : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        Offer Letter: No
                      </span>
                    )}
                  </div>
                </div>

                {/* Only explicitly consented contact methods appear here */}
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  {student.contacts.linkedinUrl && (
                    <a
                      href={student.contacts.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <span className="flex items-center gap-2">
                        <Linkedin className="h-4 w-4 shrink-0" />
                        LinkedIn Profile
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  )}

                  {student.contacts.email && (
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700">
                      <span className="flex min-w-0 items-center gap-2">
                        <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                        <span className="truncate">{student.contacts.email}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(`email-${student.id}`, student.contacts.email!)}
                        className="ml-2 inline-flex shrink-0 items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
                      >
                        {copiedId === `email-${student.id}` ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {student.contacts.phoneNumber && (
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700">
                      <span className="flex items-center gap-2">
                        <Phone className="h-4 w-4 shrink-0 text-slate-500" />
                        {student.contacts.phoneNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(`phone-${student.id}`, student.contacts.phoneNumber!)
                        }
                        className="ml-2 inline-flex shrink-0 items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
                      >
                        {copiedId === `phone-${student.id}` ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          {data && data.pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <ShareJoiningModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        defaultLocation={slug}
        onSaved={fetchDirectory}
      />

      <ReportModal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="user"
        targetId={reportTarget?.id || ''}
        targetLabel={reportTarget?.name}
      />
    </div>
  );
}
