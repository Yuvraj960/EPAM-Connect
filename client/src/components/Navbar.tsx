import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Shield, LogOut, User, Compass, Home, BookOpen, MessageSquare, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationsBell } from './NotificationsBell';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={user ? '/dashboard' : '/'} className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <span className="text-sm font-bold tracking-tight text-blue-400">EC</span>
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold text-slate-900">EPAM Connect</span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Independent Student Community
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                <Home className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/locations" className={navLinkClass}>
                <Compass className="h-4 w-4" />
                Locations
              </NavLink>
              <NavLink to="/help" className={navLinkClass}>
                <BookOpen className="h-4 w-4" />
                Student Help
              </NavLink>
              <NavLink to="/community" className={navLinkClass}>
                <MessageSquare className="h-4 w-4" />
                Community
              </NavLink>
              <NavLink to="/roommates" className={navLinkClass}>
                <Users className="h-4 w-4" />
                Roommates
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  <Shield className="h-4 w-4 text-amber-600" />
                  Admin
                </NavLink>
              )}
              <NavLink to="/profile" className={navLinkClass}>
                <User className="h-4 w-4" />
                Profile
              </NavLink>
              <NotificationsBell />
              <button
                onClick={handleLogout}
                className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/help" className={navLinkClass}>
                Student Help
              </NavLink>
              <NavLink to="/guidelines" className={navLinkClass}>
                Guidelines
              </NavLink>
              <Link
                to="/login"
                className="ml-2 rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-1 lg:hidden">
          {user && <NotificationsBell />}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {user ? (
              <>
                <NavLink to="/dashboard" onClick={() => setOpen(false)} className={navLinkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/locations" onClick={() => setOpen(false)} className={navLinkClass}>
                  Locations
                </NavLink>
                <NavLink to="/help" onClick={() => setOpen(false)} className={navLinkClass}>
                  Student Help
                </NavLink>
                <NavLink to="/community" onClick={() => setOpen(false)} className={navLinkClass}>
                  Community
                </NavLink>
                <NavLink to="/roommates" onClick={() => setOpen(false)} className={navLinkClass}>
                  Roommates
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink to="/admin" onClick={() => setOpen(false)} className={navLinkClass}>
                    Admin Superuser
                  </NavLink>
                )}
                <NavLink to="/profile" onClick={() => setOpen(false)} className={navLinkClass}>
                  My Profile & Privacy
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/help" onClick={() => setOpen(false)} className={navLinkClass}>
                  Student Help
                </NavLink>
                <NavLink to="/guidelines" onClick={() => setOpen(false)} className={navLinkClass}>
                  Guidelines
                </NavLink>
                <NavLink to="/privacy" onClick={() => setOpen(false)} className={navLinkClass}>
                  Privacy Policy
                </NavLink>
                <div className="mt-2 flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-xl border border-slate-200 py-2 text-center text-sm font-semibold text-slate-700"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-xl bg-blue-600 py-2 text-center text-sm font-semibold text-white"
                  >
                    Sign up
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
