import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../utils/routes';

export const PublicLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const isLanding = pathname === ROUTES.landing;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive ? 'text-teal-400' : 'text-slate-300 hover:text-white'
    }`;

  const handleSignOut = async () => {
    await signOut();
    setMobileMenuOpen(false);
    navigate(ROUTES.landing);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080D16] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080D16]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to={ROUTES.landing}
            className="inline-flex items-center gap-2.5 font-display font-bold text-lg tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center">
              <Compass className="w-4 h-4 text-teal-400" />
            </span>
            <span>WANDERLY</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7" aria-label="Public navigation">
            <NavLink to={ROUTES.landing} end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to={ROUTES.howItWorks} className={navLinkClass}>
              How It Works
            </NavLink>
            {isLanding && (
              <>
                <a
                  href="#sample-itinerary"
                  className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Weather Preview
                </a>
                <a
                  href="#budget-control"
                  className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Budget Control
                </a>
              </>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {user ? (
              <>
                <Link
                  to={ROUTES.dashboard}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shadow-sm"
                >
                  {profile?.avatarUrl && (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      className="w-4 h-4 rounded-full object-cover"
                    />
                  )}
                  <span>Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 hover:border-white/30 text-slate-300 hover:text-white text-xs font-medium transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to={ROUTES.login}
                  className="px-3.5 py-2 rounded-xl border border-white/15 hover:border-white/30 bg-white/[0.03] hover:bg-white/[0.06] text-slate-200 font-medium text-xs transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to={ROUTES.plan}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shadow-sm"
                >
                  <span>Start Planning</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.06]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-[#0B111C] px-6 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5">
              <NavLink
                to={ROUTES.landing}
                end
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Home
              </NavLink>
              <NavLink
                to={ROUTES.howItWorks}
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                How It Works
              </NavLink>
            </div>
            <div className="pt-2 border-t border-white/[0.08] flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to={ROUTES.dashboard}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-semibold text-xs"
                  >
                    Open Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full text-center px-4 py-2.5 rounded-xl border border-white/15 text-slate-200 font-medium text-xs"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to={ROUTES.login}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl border border-white/15 text-slate-200 font-medium text-xs"
                  >
                    Sign In
                  </Link>
                  <Link
                    to={ROUTES.plan}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-semibold text-xs"
                  >
                    Start Planning
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/[0.08] bg-[#080D16] py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <Link to={ROUTES.landing} className="font-display font-semibold text-slate-300">
            WANDERLY
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link to={ROUTES.howItWorks} className="hover:text-slate-300 transition-colors">
              How It Works
            </Link>
            <Link to={ROUTES.dashboard} className="hover:text-slate-300 transition-colors">
              Dashboard
            </Link>
            <Link to={ROUTES.plan} className="hover:text-slate-300 transition-colors">
              Plan a Trip
            </Link>
            <Link to={ROUTES.weather} className="hover:text-slate-300 transition-colors">
              Weather Center
            </Link>
            <Link to={ROUTES.budget} className="hover:text-slate-300 transition-colors">
              Budget
            </Link>
          </div>
          <span>Adaptive Travel Command Center</span>
        </div>
      </footer>
    </div>
  );
};
