import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuthStore } from '../features/auth/store/authStore';
import { ROUTES } from './routes';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: string[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isValidatingSession = useAuthStore((state) => state.isValidatingSession);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (isValidatingSession) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen w-full text-slate-400">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs font-mono uppercase tracking-wider text-slate-500">
          Verificando sesión...
        </span>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Redirect unauthenticated user to /login preserving the requested location
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = user?.rol?.nombre ?? '';
    if (!allowedRoles.includes(userRole)) {
      return <Navigate to={ROUTES.DASHBOARD} replace />;
    }
  }

  return children ? <>{children}</> : <Outlet />;
};
