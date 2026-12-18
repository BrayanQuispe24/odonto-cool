import { create } from 'zustand';
import { fetchMeApi, logoutApi } from '../services/authService';
import { setUnauthorizedHandler } from '../../../services/api';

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
  updateUser: (updatedUser: Partial<User>) => void;
  validateSession: () => Promise<void>;
  logout: (skipApi?: boolean) => void;
}

let sessionValidationPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => {
  const savedToken = localStorage.getItem('access_token');
  const savedUserJson = localStorage.getItem('user_data');
  let savedUser: User | null = null;
  try {
    savedUser = savedUserJson ? JSON.parse(savedUserJson) : null;
  } catch (e) {
    savedUser = null;
  }

  return {
    user: savedUser,
    token: savedToken,
    isAuthenticated: Boolean(savedToken),
    isValidatingSession: Boolean(savedToken),
    setAuth: (user, token) => {
      localStorage.setItem('access_token', token);
      localStorage.setItem('user_data', JSON.stringify(user));
      set({ user, token, isAuthenticated: true, isValidatingSession: false });
    },
    updateUser: (updatedUser) => {
      set((state) => {
        if (!state.user) return state;
        const merged = { ...state.user, ...updatedUser };
        localStorage.setItem('user_data', JSON.stringify(merged));
        return { user: merged };
      });
    },
    validateSession: async () => {
      const currentToken = get().token || localStorage.getItem('access_token');
      if (!currentToken) {
        set({ isValidatingSession: false, isAuthenticated: false, user: null, token: null });
        return;
      }

      if (sessionValidationPromise) {
        return sessionValidationPromise;
      }

      set({ isValidatingSession: true });
      sessionValidationPromise = (async () => {
        try {
          const freshUser = await fetchMeApi();
          localStorage.setItem('user_data', JSON.stringify(freshUser));
          set({
            user: freshUser,
            token: currentToken,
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
      const currentToken = get().token || localStorage.getItem('access_token');
      if (!skipApi && currentToken) {
        void logoutApi(currentToken);
      }
      localStorage.removeItem('access_token');
      localStorage.removeItem('user_data');
      set({ user: null, token: null, isAuthenticated: false, isValidatingSession: false });
    },
  };
});

setUnauthorizedHandler(() => {
  useAuthStore.getState().logout(true);
});
