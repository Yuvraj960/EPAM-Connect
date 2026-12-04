import { Lock } from 'lucide-react';

export function LockedDirectoryState({ onShareClick }: { onShareClick: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-blue-400">
          <Lock className="h-7 w-7" />
        </div>
        <span className="mt-4 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
          Joining information required
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">This Page is Locked!</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          You haven&apos;t shared your joining information yet. To connect with fellow students
          joining this location, kindly share your joining information first.
        </p>
        <button
          type="button"
          onClick={onShareClick}
          className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          Share Joining Information
        </button>
      </div>
    </div>
  );
}
