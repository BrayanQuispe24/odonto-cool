import React from 'react';
import { Navigate } from 'react-router-dom';
import { AuthLayout } from '../../../layouts/AuthLayout';
import { ForgotPasswordForm } from '../components/ForgotPasswordForm';
import { useAuthStore } from '../store/authStore';
import { ROUTES } from '../../../routes/routes';

export const ForgotPasswordPage: React.FC = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isValidatingSession = useAuthStore((state) => state.isValidatingSession);

  if (isAuthenticated && !isValidatingSession) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return (
    <AuthLayout
      title="Recuperar Contraseña"
      subtitle="Ingresa tu correo para recibir un código de verificación"
      icon="🔐"
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
};
