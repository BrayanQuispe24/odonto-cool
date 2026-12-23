import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { getSafeErrorMessage } from '../errorHandler';

const makeAxiosError = (status?: number, data?: unknown, message = 'Request failed with status code 500') => {
  const config = { headers: new AxiosHeaders(), method: 'get', url: '/test' };
  const response = status
    ? {
        status,
        statusText: 'Error',
        headers: {},
        config,
        data,
      }
    : undefined;

  return new AxiosError(message, status ? 'ERR_BAD_RESPONSE' : 'ERR_NETWORK', config, undefined, response);
};

describe('getSafeErrorMessage', () => {
  it('hides internal details on 500 errors and logs to console.error', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = makeAxiosError(500, { message: 'SQLSTATE[42P01]: Undefined table users at line 42' });

    const msg = getSafeErrorMessage(err, 'Fallback');

    expect(msg).toBe('Ocurrió un problema inesperado en el servidor. Por favor, intenta nuevamente más tarde.');
    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });

  it('returns friendly message on network error without response', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = makeAxiosError(undefined, undefined, 'Network Error');

    const msg = getSafeErrorMessage(err, 'Fallback');

    expect(msg).toBe('No se pudo conectar con el servidor. Verifica tu conexión e inténtalo nuevamente.');
  });

  it('returns controlled validation message on 422', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = makeAxiosError(422, {
      message: 'The given data was invalid.',
      errors: { email: ['El correo electrónico ya está registrado.'] },
    });

    const msg = getSafeErrorMessage(err, 'Fallback');

    expect(msg).toBe('El correo electrónico ya está registrado.');
  });

  it('never exposes raw JS Error.message to the UI', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = new TypeError("Cannot read properties of undefined (reading 'id')");

    const msg = getSafeErrorMessage(err, 'No se pudo procesar la operación.');

    expect(msg).toBe('No se pudo procesar la operación.');
  });
});
