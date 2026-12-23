import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '../../../test/mocks/server';
import { useAuthStore } from '../store/authStore';
import { LoginForm } from '../components/LoginForm';

const API_BASE = 'http://localhost:8000/api';

describe('LoginForm integration', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isValidatingSession: false,
    });
  });

  it('shows validation errors when submitted empty', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(await screen.findByText('El correo electrónico es obligatorio')).toBeInTheDocument();
    expect(await screen.findByText('La contraseña debe tener al menos 6 caracteres')).toBeInTheDocument();
  });

  it('hides server 500 details behind a clear error message', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE}/login`, () => {
        return HttpResponse.json(
          { message: 'SQLSTATE[08006] connection refused in LoginAction.php:18' },
          { status: 500 }
        );
      })
    );

    render(
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>
    );

    await user.type(screen.getByPlaceholderText('admin@admin.com'), 'doctor@odontocool.test');
    await user.type(screen.getByPlaceholderText('••••••••'), 'Secret123!');
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(
      await screen.findByText(/Ocurrió un problema inesperado en el servidor/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/SQLSTATE/i)).not.toBeInTheDocument();
  });

  it('stores token in memory (not localStorage) on successful login', async () => {
    const user = userEvent.setup();
    localStorage.clear();

    server.use(
      http.post(`${API_BASE}/login`, () => {
        return HttpResponse.json({
          message: 'Inicio de sesion exitoso',
          token: 'fresh-memory-token',
          token_type: 'Bearer',
          usuario: {
            id: 1,
            email: 'admin@odontocool.test',
            rol: { id: 1, nombre: 'Administrador' },
          },
        });
      })
    );

    render(
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>
    );

    await user.type(screen.getByPlaceholderText('admin@admin.com'), 'admin@odontocool.test');
    await user.type(screen.getByPlaceholderText('••••••••'), 'Secret123!');
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });

    expect(useAuthStore.getState().token).toBe('fresh-memory-token');
    expect(localStorage.getItem('access_token')).toBeNull();
  });
});
