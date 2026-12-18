import React from 'react';
import { Navigate } from 'react-router-dom';
import { AuthLayout } from '../../../layouts/AuthLayout';
import { LoginForm } from '../components/LoginForm';
import { useAuthStore } from '../store/authStore';
import { ROUTES } from '../../../routes/routes';

export const LoginPage: React.FC = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isValidatingSession = useAuthStore((state) => state.isValidatingSession);

  if (isAuthenticated && !isValidatingSession) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
};
