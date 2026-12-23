import axios from 'axios';

const loggedErrors = new WeakSet<object>();

const looksLikeInternalDetail = (message: string): boolean => {
  const lower = message.toLowerCase();
  return (
    lower.includes('sqlstate') ||
    lower.includes('syntax error') ||
    lower.includes('stack trace') ||
    lower.includes('request failed with status code') ||
    lower.includes('network error') ||
    lower.includes('timeout of') ||
    /\.(php|ts|tsx|js):\d+/i.test(message)
  );
};

const extractControlledMessage = (data: unknown): string | null => {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const record = data as Record<string, unknown>;

  if (record.errors && typeof record.errors === 'object') {
    for (const value of Object.values(record.errors as Record<string, unknown>)) {
      if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim() !== '') {
        return looksLikeInternalDetail(value[0]) ? null : value[0];
      }
      if (typeof value === 'string' && value.trim() !== '') {
        return looksLikeInternalDetail(value) ? null : value;
      }
    }
  }

  if (typeof record.message === 'string' && record.message.trim() !== '') {
    return looksLikeInternalDetail(record.message) ? null : record.message;
  }

  return null;
};

export const logErrorToConsole = (context: string, error: unknown): void => {
  if (axios.isCancel(error)) {
    return;
  }

  if (error && typeof error === 'object') {
    if (loggedErrors.has(error)) {
      return;
    }
    loggedErrors.add(error);
  }

  if (axios.isAxiosError(error)) {
    console.error(`[${context}]`, {
      method: error.config?.method?.toUpperCase(),
      url: error.config?.url,
      status: error.response?.status ?? 'NETWORK_ERROR',
      data: error.response?.data,
      message: error.message,
      error,
    });
    return;
  }

  console.error(`[${context}]`, error);
};

export const getSafeErrorMessage = (error: unknown, fallbackMessage: string): string => {
  logErrorToConsole('UI Error', error);

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo nuevamente.';
    }

    const { status, data } = error.response;

    if (status >= 500) {
      return 'Ocurrió un problema inesperado en el servidor. Por favor, intenta nuevamente más tarde.';
    }

    if (status === 429) {
      return 'Has realizado demasiados intentos. Espera unos momentos antes de volver a intentarlo.';
    }

    if (status === 404) {
      return 'No se encontró la información solicitada.';
    }

    if (status === 403) {
      return extractControlledMessage(data) ?? 'No tienes permisos para realizar esta acción.';
    }

    if (status === 400 || status === 409 || status === 422 || status === 401) {
      return extractControlledMessage(data) ?? fallbackMessage;
    }

    return fallbackMessage;
  }

  return fallbackMessage;
};
