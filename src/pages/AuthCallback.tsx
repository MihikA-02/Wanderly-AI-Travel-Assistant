import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Compass, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { ROUTES } from '../utils/routes';

export const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading, consumeReturnTo } = useAuth();
  const [callbackError, setCallbackError] = useState('');

  useEffect(() => {
    const urlError = searchParams.get('error_description') || searchParams.get('error');
    if (urlError) {
      setCallbackError(decodeURIComponent(urlError));
      return;
    }

    // If user is already hydrated via AuthContext, redirect immediately
    if (!loading && user) {
      navigate(consumeReturnTo(), { replace: true });
      return;
    }

    // Fallback check after a brief delay in case PKCE code exchange finishes right after mount
    if (!loading && !user) {
      const timer = setTimeout(async () => {
        if (!supabase) {
          setCallbackError('Supabase client is not configured.');
          return;
        }
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          setCallbackError(error.message);
          return;
        }
        if (data.session?.user) {
          navigate(consumeReturnTo(), { replace: true });
        } else {
          setCallbackError('Authentication session could not be completed. Please try again.');
        }
      }, 1200);

      return () => clearTimeout(timer);
    }
  }, [loading, user, searchParams, navigate, consumeReturnTo]);

  return (
    <div className="min-h-screen bg-[#080D16] text-slate-100 flex items-center justify-center px-6">
      <div className="w-full max-w-md rounded-[20px] border border-white/10 bg-[#0F1726] p-8 text-center shadow-2xl">
        <div className="w-11 h-11 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center mx-auto mb-5">
          <Compass className="w-5 h-5 text-teal-400" />
        </div>

        {callbackError ? (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F97066]">
              <AlertCircle className="w-4 h-4" />
              <span>Sign-in could not be completed</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{callbackError}</p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <Link
                to={ROUTES.login}
                className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-5 py-2.5 transition-colors"
              >
                Try Again
              </Link>
              <Link
                to={ROUTES.landing}
                className="rounded-xl border border-white/15 hover:border-white/30 text-slate-300 font-medium text-xs px-4 py-2.5 transition-colors"
              >
                Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Loader2 className="w-5 h-5 text-teal-400 animate-spin mx-auto" />
            <h1 className="font-display text-lg font-bold text-white">Completing Google sign-in</h1>
            <p className="text-xs text-slate-400">
              Setting up your Wanderly session and redirecting to your workspace...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
