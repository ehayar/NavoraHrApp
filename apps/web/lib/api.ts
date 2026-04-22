const API_URL = process.env.NEXT_PUBLIC_API_URL;

function getApiUrl() {
  if (!API_URL) throw new Error('NEXT_PUBLIC_API_URL is not set');
  return API_URL.replace(/\/$/, '');
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function parseError(res: Response) {
  return res.json().catch(() => ({ message: 'An error occurred' }));
}

export async function fetcher<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${getApiUrl()}${endpoint}`, {
    credentials: 'include',
  });

  if (!res.ok) {
    const error = await parseError(res);
    throw new ApiError(res.status, error.message || 'An error occurred');
  }

  return res.json();
}

export async function apiPost<T>(endpoint: string, data?: unknown): Promise<T> {
  const res = await fetch(`${getApiUrl()}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: data ? JSON.stringify(data) : undefined,
  });

  if (!res.ok) {
    const error = await parseError(res);
    throw new ApiError(res.status, error.message || 'An error occurred');
  }

  return res.json();
}

export async function apiPatch<T>(
  endpoint: string,
  data?: unknown,
): Promise<T> {
  const res = await fetch(`${getApiUrl()}${endpoint}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: data ? JSON.stringify(data) : undefined,
  });

  if (!res.ok) {
    const error = await parseError(res);
    throw new ApiError(res.status, error.message || 'An error occurred');
  }

  return res.json();
}

export async function apiDelete<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${getApiUrl()}${endpoint}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!res.ok) {
    const error = await parseError(res);
    throw new ApiError(res.status, error.message || 'An error occurred');
  }

  // DELETE endpoints often return empty bodies, so handle gracefully
  const text = await res.text();
  return (text ? JSON.parse(text) : ({ ok: true } as any)) as T;
}

export { API_URL };
