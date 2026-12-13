import React, { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertCircle, ArrowLeft, Compass, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../utils/routes';

export const Login: React.FC = () => {
  const { user, loading, signingIn, authError, isConfigured, clearAuthError, signInWithGoogle } =
    useAuth();
  const location = useLocation();

  const stateFrom = (location.state as { from?: string; error?: string } | null)?.from;
  const routeError = (location.state as { error?: string } | null)?.error;

  useEffect(() => {
    return () => {
      clearAuthError();
    };
  }, [clearAuthError]);

  if (!loading && user) {
    return <Navigate to={stateFrom || ROUTES.dashboard} replace />;
  }

  const displayedError = authError || routeError || '';

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-6 py-12 bg-[#080D16]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md rounded-[20px] border border-white/10 bg-[#0F1726] p-7 sm:p-8 shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <p className="font-display font-bold text-base tracking-tight text-white">WAYFARER</p>
            <p className="text-xs text-slate-400">Adaptive Travel Command Center</p>
          </div>
        </div>

        <h1 className="font-display text-2xl font-bold text-white tracking-tight mb-2">
          Sign in to your workspace
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed mb-6">
          Continue with your Google account to access your dashboard, trip planner, weather alerts,
          and budget ledger.
        </p>

        {displayedError && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-[#F97066]/40 bg-[#F97066]/10 p-3.5 flex items-start gap-2.5 text-xs text-slate-200"
          >
            <AlertCircle className="w-4 h-4 text-[#F97066] shrink-0 mt-0.5" />
            <span>{displayedError}</span>
          </div>
        )}

        {!isConfigured && (
          <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5 text-xs text-amber-200">
            Supabase environment variables are missing. Configure <code>VITE_SUPABASE_URL</code>{' '}
            and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in <code>.env</code>.
          </div>
        )}

        <button
          type="button"
          disabled={loading || signingIn || !isConfigured}
          onClick={() => signInWithGoogle(stateFrom)}
          className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm px-5 py-3 transition-colors shadow-sm"
        >
          {signingIn || loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
              <span>{loading ? 'Checking session...' : 'Redirecting to Google...'}</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </>
          )}
        </button>

        <div className="mt-6 pt-5 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>Secured by Supabase Auth</span>
          </span>
          <Link
            to={ROUTES.landing}
            className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back home</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
};
