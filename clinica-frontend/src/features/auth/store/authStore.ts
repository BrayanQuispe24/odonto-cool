import { create } from 'zustand';
import { fetchMeApi, logoutApi, refreshTokenApi } from '../services/authService';
import { configureApiAuth } from '../../../services/api';

export interface UserRole {
  id: number;
  nombre: string;
}

export interface User {
  id: number | string;
  codigo_usuario?: string;
  email: string;
  rol_id?: number;
  rol?: UserRole;
  name?: string;
  foto_perfil?: string | null;
  sucursal_id?: number;
  doctor?: {
    id: number;
    usuario_id?: number;
    sucursal_id?: number;
    nombre: string;
    apellido: string;
    telefonos?: string[];
    especialidades?: string[];
  };
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isValidatingSession: boolean;
  setAuth: (user: User, token: string) => void;
  setAccessToken: (token: string) => void;
  updateUser: (updatedUser: Partial<User>) => void;
  refreshAccessToken: () => Promise<string | null>;
  validateSession: () => Promise<void>;
  logout: (skipApi?: boolean) => void;
}

let sessionValidationPromise: Promise<void> | null = null;
let refreshTokenPromise: Promise<string | null> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isValidatingSession: true,

  setAuth: (user, token) => {
    set({ user, token, isAuthenticated: true, isValidatingSession: false });
  },

  setAccessToken: (token) => {
    set({ token, isAuthenticated: true });
  },

  updateUser: (updatedUser) => {
    set((state) => {
      if (!state.user) return state;
      return { user: { ...state.user, ...updatedUser } };
    });
  },

  refreshAccessToken: async () => {
    if (refreshTokenPromise) {
      return refreshTokenPromise;
    }

    refreshTokenPromise = (async () => {
      try {
        const data = await refreshTokenApi();
        set({
          token: data.token,
          user: data.usuario,
          isAuthenticated: true,
        });
        return data.token;
      } catch {
        return null;
      } finally {
        refreshTokenPromise = null;
      }
    })();

    return refreshTokenPromise;
  },

  validateSession: async () => {
    if (sessionValidationPromise) {
      return sessionValidationPromise;
    }

    set({ isValidatingSession: true });
    sessionValidationPromise = (async () => {
      try {
        let currentToken = get().token;

        // Tras recargar la página (F5), el access_token en memoria es null: intentar restaurar con cookie HttpOnly
        if (!currentToken) {
          currentToken = await get().refreshAccessToken();
        }

        if (!currentToken) {
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isValidatingSession: false,
          });
          return;
        }

        const freshUser = await fetchMeApi();
        set({
          user: freshUser,
          token: get().token ?? currentToken,
          isAuthenticated: true,
          isValidatingSession: false,
        });
      } catch (err: any) {
        if (err?.response?.status === 401) {
          get().logout(true);
        } else {
          set({ isValidatingSession: false });
        }
      } finally {
        sessionValidationPromise = null;
      }
    })();

    return sessionValidationPromise;
  },

  logout: (skipApi = false) => {
    const currentToken = get().token;
    if (!skipApi) {
      void logoutApi(currentToken ?? undefined);
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_data');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isValidatingSession: false,
    });
  },
}));

configureApiAuth({
  getAccessToken: () => useAuthStore.getState().token,
  refreshAccessToken: () => useAuthStore.getState().refreshAccessToken(),
  onUnauthorized: () => {
    useAuthStore.getState().logout(true);
  },
});
