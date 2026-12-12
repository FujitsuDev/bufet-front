import { fetch as expoFetch } from 'expo/fetch';

import { API_URL } from '@/config/env';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type QueryValue = string | number | boolean | (string | number)[] | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export function buildQuery(params?: QueryParams): string {
  if (!params) return '';

  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;

    const values = Array.isArray(value) ? value : [value];
    for (const v of values) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
    }
  }

  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const multipart = init?.body instanceof FormData;
  const headers = new Headers(init?.headers);
  if (!multipart && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const send = multipart ? expoFetch : fetch;
  const res = await send(`${API_URL}${path}`, { ...init, headers });

  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    throw new ApiError(res.status, problem?.detail ?? `Ошибка сервера: ${res.status}`, problem?.code);
  }

  const body = await res.text();
  return (body ? JSON.parse(body) : undefined) as T;
}

export const api = {
  get: <T>(path: string, params?: QueryParams) => request<T>(`${path}${buildQuery(params)}`),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
};
