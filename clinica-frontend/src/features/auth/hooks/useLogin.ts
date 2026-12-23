import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { loginApi, type LoginCredentials, type LoginApiResponse } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import { getSafeErrorMessage } from '../../../utils/errorHandler';

export const useLogin = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setAuth = useAuthStore((state) => state.setAuth);
  const navigate = useNavigate();
  const location = useLocation();

  const login = async (credentials: LoginCredentials): Promise<LoginApiResponse | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loginApi(credentials);
      setAuth(data.usuario, data.token);
      toast.success(`¡Bienvenido de nuevo, ${data.usuario.email}!`);

      const from = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
      const redirectTo = from?.pathname && from.pathname !== '/login'
        ? `${from.pathname}${from.search || ''}`
        : '/dashboard';

      navigate(redirectTo, { replace: true });
      return data;
    } catch (err: unknown) {
      const errorMessage = getSafeErrorMessage(
        err,
        'Credenciales incorrectas. Verifica tu usuario y contraseña.'
      );
      setError(errorMessage);
      toast.error(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading, error, setError };
};
