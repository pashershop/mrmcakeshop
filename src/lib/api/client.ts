const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

// Held exclusively in JS memory (never localStorage or sessionStorage)
let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly isNetworkError: boolean;

  constructor(
    message: string,
    status: number,
    code: string,
    isNetworkError = false
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
  }
}

interface RawApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const method = (options.method || 'GET').toUpperCase();

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');

  if (
    inMemoryCsrfToken &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
  ) {
    headers.set('X-CSRF-Token', inMemoryCsrfToken);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the server. Please verify the API service is running and try again.',
      0,
      'NETWORK_ERROR',
      true
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new ApiClientError(
        'Server returned an unexpected response.',
        response.status,
        'UNEXPECTED_RESPONSE'
      );
    }
    throw new ApiClientError(
      'Service temporarily unavailable. Please try again in a moment.',
      response.status || 503,
      'API_UNAVAILABLE',
      true
    );
  }

  let payload: RawApiResponse<T>;
  try {
    payload = (await response.json()) as RawApiResponse<T>;
  } catch {
    throw new ApiClientError(
      'Invalid JSON received from server.',
      response.status,
      'INVALID_RESPONSE'
    );
  }

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new ApiClientError(
      payload.error?.message || 'Request failed.',
      response.status,
      payload.error?.code || 'REQUEST_FAILED'
    );
  }

  return payload.data;
}
