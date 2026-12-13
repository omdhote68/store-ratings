export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const SESSION_EXPIRED = 'session-expired';

export async function api<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });
  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event(SESSION_EXPIRED));
    const message = Array.isArray(data?.message) ? data.message.join('. ') : data?.message;
    throw new ApiError(response.status, message ?? 'Something went wrong. Please try again.');
  }
  return data as T;
}

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Cannot reach the server. Check your connection and try again.';
