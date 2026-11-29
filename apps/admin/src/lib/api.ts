function resolveAdminApiBase(): string {
  if (typeof window === 'undefined' && process.env.API_URL) {
    return new URL('/api/v1', process.env.API_URL).toString().replace(/\/$/, '');
  }
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }
  if (typeof window !== 'undefined' && window.location.port === '3001') {
    return 'http://localhost:3000/api/v1';
  }
  return '/api/v1';
}

export const ADMIN_API_BASE = resolveAdminApiBase();

export class AdminApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== 'undefined'
      ? window.sessionStorage.getItem('ishqya_admin_token')
      : null;

  const res = await fetch(`${ADMIN_API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  let parsedJson = false;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    parsedJson = true;
  } catch {
    // Non-JSON response (e.g., HTML error page)
  }

  if (!res.ok) {
    const msg =
      parsedJson && typeof data.message === 'string'
        ? data.message
        : parsedJson && Array.isArray(data.message)
          ? data.message.join(', ')
          : `Request failed (${res.status})`;
    throw new AdminApiError(res.status, msg);
  }

  if (!parsedJson) {
    return text as unknown as T;
  }

  return data as T;
}
