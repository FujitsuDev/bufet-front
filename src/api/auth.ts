import { API_URL } from '@/config/env';

const issuer = process.env.EXPO_PUBLIC_KEYCLOAK_ISSUER
  ?? new URL('/realms/cafeteria-realm', API_URL.replace(/:\d+$/, ':8199')).href;
const endpoint = `${issuer}/protocol/openid-connect`;
const clientId = 'bufet-mobile';

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

async function submit(path: string, values: Record<string, string>, signal?: AbortSignal) {
  return fetch(`${endpoint}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...values }).toString(),
    signal,
  });
}

export interface Registration {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  email: string;
}

export async function signIn(username: string, password: string): Promise<Session> {
  const response = await submit('token', {
    grant_type: 'password',
    scope: 'openid profile email',
    username,
    password,
  });
  if (response.status === 401 || response.status === 400) {
    throw new Error('Проверь логин и пароль');
  }
  if (!response.ok) throw new Error('Сервис входа недоступен');
  return response.json();
}

export async function registerClient(registration: Registration) {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registration),
  });
  if (response.status === 400) throw new Error('Проверь данные для регистрации');
  if (response.status === 409) throw new Error('Этот логин или почта уже заняты');
  if (!response.ok) throw new Error('Не удалось зарегистрироваться');
}

export async function refreshSession(token: string): Promise<Session | null> {
  const response = await submit('token', { grant_type: 'refresh_token', refresh_token: token });
  if (response.status === 400 || response.status === 401) return null;
  if (!response.ok) throw new Error('Не удалось обновить сеанс');
  return response.json();
}

export async function endSession(token: string) {
  await submit('logout', { refresh_token: token });
}

export interface Profile {
  sub?: string;
  role?: "CLIENT" | "ADMIN" | "SELLER";
  name?: string;
  preferred_username?: string;
  email?: string;
}

export async function getProfile(token: string, signal?: AbortSignal): Promise<Profile> {
  const response = await fetch(`${endpoint}/userinfo`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  if (!response.ok) throw new Error('Не удалось загрузить профиль');
  return response.json();
}
