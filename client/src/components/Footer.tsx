import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              EPAM Connect — Connect before you join. Grow together.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Independent student-driven community platform. Not an official EPAM Systems website or endorsed platform.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
            <Link to="/guidelines" className="hover:text-blue-600">
              Community Guidelines
            </Link>
            <Link to="/privacy" className="hover:text-blue-600">
              Privacy Policy
            </Link>
            <Link to="/help" className="hover:text-blue-600">
              Student Help
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
