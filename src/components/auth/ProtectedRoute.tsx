import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../utils/routes';

export const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080D16] text-slate-200 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center animate-pulse">
            <Compass className="w-5 h-5 text-teal-400" />
          </div>
          <p className="text-sm font-medium text-slate-300">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={ROUTES.login} state={{ from: returnTo }} replace />;
  }

  return <Outlet />;
};
