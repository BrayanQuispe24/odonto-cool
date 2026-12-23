import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../../../services/api';
import { server } from '../../../test/mocks/server';
import { useAuthStore } from '../store/authStore';

const API_BASE = 'http://localhost:8000/api';

const mockUser = {
  id: 1,
  email: 'doctor@odontocool.test',
  rol: { id: 2, nombre: 'Doctor' },
};

describe('Auth refresh flow (memory token + HttpOnly cookie)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isValidatingSession: true,
    });
  });

  it('restores session via /refresh and /me after page reload', async () => {
    server.use(
      http.post(`${API_BASE}/refresh`, () => {
        return HttpResponse.json({
          token: 'new-access-token',
          token_type: 'Bearer',
          usuario: mockUser,
        });
      }),
      http.get(`${API_BASE}/me`, ({ request }) => {
        const auth = request.headers.get('authorization');
        if (auth !== 'Bearer new-access-token') {
          return HttpResponse.json({ message: 'Unauthenticated' }, { status: 401 });
        }
        return HttpResponse.json({ usuario: mockUser });
      })
    );

    await useAuthStore.getState().validateSession();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.isValidatingSession).toBe(false);
    expect(state.token).toBe('new-access-token');
    expect(state.user?.email).toBe('doctor@odontocool.test');
  });

  it('queues concurrent 401 requests and calls /refresh only once', async () => {
    useAuthStore.getState().setAuth(mockUser, 'expired-token');

    let refreshCalls = 0;

    server.use(
      http.post(`${API_BASE}/refresh`, async () => {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({
          token: 'rotated-token',
          token_type: 'Bearer',
          usuario: mockUser,
        });
      }),
      http.get(`${API_BASE}/citas`, ({ request }) => {
        if (request.headers.get('authorization') !== 'Bearer rotated-token') {
          return HttpResponse.json({ message: 'Expired' }, { status: 401 });
        }
        return HttpResponse.json({ ok: 'citas' });
      }),
      http.get(`${API_BASE}/pacientes`, ({ request }) => {
        if (request.headers.get('authorization') !== 'Bearer rotated-token') {
          return HttpResponse.json({ message: 'Expired' }, { status: 401 });
        }
        return HttpResponse.json({ ok: 'pacientes' });
      })
    );

    const [res1, res2] = await Promise.all([api.get('/citas'), api.get('/pacientes')]);

    expect(refreshCalls).toBe(1);
    expect(res1.data).toEqual({ ok: 'citas' });
    expect(res2.data).toEqual({ ok: 'pacientes' });
    expect(useAuthStore.getState().token).toBe('rotated-token');
  });

  it('clears auth state when /refresh fails with 401', async () => {
    server.use(
      http.post(`${API_BASE}/refresh`, () => {
        return HttpResponse.json({ message: 'Refresh expired' }, { status: 401 });
      })
    );

    await useAuthStore.getState().validateSession();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isValidatingSession).toBe(false);
    expect(state.token).toBeNull();
  });
});
