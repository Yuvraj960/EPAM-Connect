import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BookOpen, ExternalLink, GitPullRequest, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface ResourceSummary {
  slug: string;
  title: string;
  description: string;
  category: string;
  city: string;
  githubUrl: string;
}

interface ResourceDetail extends ResourceSummary {
  markdownContent: string;
}

const GITHUB_REPO_URL =
  import.meta.env.VITE_GITHUB_REPO_URL || 'https://github.com/your-org/epam-connect';

export function StudentHelpPage() {
  const [resources, setResources] = useState<ResourceSummary[]>([]);
  const [selected, setSelected] = useState<ResourceDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ resources: ResourceSummary[] }>('/api/resources')
      .then((res) => setResources(res.resources))
      .catch(() => setResources([]))
      .finally(() => setLoading(false));
  }, []);

  const openGuide = async (slug: string) => {
    const res = await apiRequest<{ resource: ResourceDetail }>(
      `/api/resources/${encodeURIComponent(slug)}`
    );
    setSelected(res.resource);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Community Knowledge Base</h1>
          <p className="mt-1 text-sm text-slate-600">
            Help fellow students by contributing useful information, guides and resources.
          </p>
        </div>

        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <GitPullRequest className="h-4 w-4 text-blue-400" />
          Contribute via GitHub
          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
        </a>
      </div>

      {!loading && resources.length === 0 && (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <BookOpen className="h-7 w-7" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            Open-source contributions welcome
          </span>
          <h2 className="mt-3 text-2xl font-bold text-slate-900">Coming Soon!</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
            This section is being built by the community. Want to contribute? Submit a Pull Request
            on GitHub.
          </p>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <GitPullRequest className="h-4 w-4" />
            Contribute via GitHub
          </a>
        </div>
      )}

      {resources.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((guide) => (
            <button
              key={guide.slug}
              type="button"
              onClick={() => openGuide(guide.slug)}
              className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
            >
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                {guide.category}
              </span>
              <h3 className="mt-3 text-lg font-bold text-slate-900">{guide.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{guide.description}</p>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-2xl font-bold text-slate-900">{selected.title}</h2>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              Close guide
            </button>
          </div>
          <div className="prose prose-slate mt-5 max-w-none text-sm">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{selected.markdownContent}</ReactMarkdown>
          </div>
        </div>
      )}

      {/*
        RESOURCE CARDS DESIGNED FOR PHASE 3 (COMMENTED OUT INITIALLY PER SPEC)
        Uncomment individual cards or add Markdown files in content/resources/*.md via GitHub PRs.

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          // RESOURCE CARD 1: ACCOMMODATION GUIDE
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Accommodation Guide</h3>
            <p className="mt-1 text-sm text-slate-600">
              Find PGs, hostels, flats and shared apartments for students near your joining office.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>PG accommodation, Hostels &amp; Flat sharing</li>
              <li>Rent estimates &amp; Security deposits</li>
              <li>Food availability &amp; Distance from office</li>
              <li>Roommate-finding tips</li>
            </ul>
          </div>

          // RESOURCE CARD 2: COMMUTE GUIDE
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Commute Guide</h3>
            <p className="mt-1 text-sm text-slate-600">
              Learn how to travel between accommodation and your joining office.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>Public transportation, Bus &amp; Metro routes</li>
              <li>Auto and cab services</li>
              <li>Approximate travel costs &amp; Office commute tips</li>
            </ul>
          </div>

          // RESOURCE CARD 3: FOOD GUIDE
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Food and Dining Guide</h3>
            <p className="mt-1 text-sm text-slate-600">
              Explore affordable food options near your office.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>Affordable restaurants, Mess facilities &amp; Tiffin services</li>
              <li>Grocery stores &amp; Monthly food expenses</li>
            </ul>
          </div>

          // RESOURCE CARD 4: CITY SURVIVAL GUIDE
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">City Survival Guide</h3>
            <p className="mt-1 text-sm text-slate-600">
              Everything you need to know before relocating.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>Important locations, Hospitals &amp; Pharmacies</li>
              <li>Banks, ATMs, Shopping areas &amp; Emergency contacts</li>
            </ul>
          </div>

          // RESOURCE CARD 5: ROOMMATE FINDER
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Find Your Roommate</h3>
            <p className="mt-1 text-sm text-slate-600">
              Connect with fellow students to find people interested in sharing accommodation.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>Preferred accommodation type &amp; Budget range</li>
              <li>Move-in date, Preferred locality &amp; Contact preferences</li>
            </ul>
          </div>

          // RESOURCE CARD 6: JOINING PREPARATION
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Joining Preparation</h3>
            <p className="mt-1 text-sm text-slate-600">
              Prepare yourself for your first day.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>Document checklist &amp; Relocation checklist</li>
              <li>First-day preparation &amp; Frequently asked questions</li>
            </ul>
          </div>

          // RESOURCE CARD 7: EXPENSE PLANNER
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Monthly Expense Planner</h3>
            <p className="mt-1 text-sm text-slate-600">
              Estimate your monthly living expenses.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>Rent, Food, Transportation, Utilities &amp; Personal expenses</li>
            </ul>
          </div>

          // RESOURCE CARD 8: CITY COMMUNITY
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">City Community</h3>
            <p className="mt-1 text-sm text-slate-600">
              Connect with students relocating to the same city.
            </p>
            <ul className="mt-3 list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li>Community meetups, Local events &amp; Student discussions</li>
              <li>City-specific tips</li>
            </ul>
          </div>
        </div>
      */}
    </div>
  );
}
