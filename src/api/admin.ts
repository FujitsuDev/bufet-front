import type { Profile, Registration } from './auth';
import { listCategories } from './categories';
import { buildQuery, request } from './client';
import type { Page } from './types';

export type Role = NonNullable<Profile['role']>;

export const roleLabels: Record<Role, string> = {
  CLIENT: 'Покупатель',
  SELLER: 'Буфетчица',
  ADMIN: 'Администратор',
};

export interface Account {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role | null;
  enabled: boolean;
}

export type AccountInput = Registration & { role: Role };
type AccountPage = {
  content: Account[];
  page: { number: number; totalPages: number; totalElements: number };
};

const path = '/admin/users';
const authHeaders = (token: string) => ({ Authorization: `Bearer ${token}` });

export const adminApi = {
  list(token: string, filters: { query: string; role?: Role; enabled?: boolean; page: number; size?: number }, signal: AbortSignal) {
    return request<AccountPage>(path + buildQuery(filters), { headers: authHeaders(token), signal });
  },
  create(token: string, account: AccountInput) {
    return request<Account>(`${path}/accounts`, {
      method: 'POST', body: JSON.stringify(account), headers: authHeaders(token),
    });
  },
  update(token: string, id: string, change: { role: Role } | { enabled: boolean }) {
    return request<Account>(`${path}/${id}`, {
      method: 'PATCH', body: JSON.stringify(change), headers: authHeaders(token),
    });
  },
};

export interface CafeteriaSeller {
  id: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  available: boolean;
}

export interface AdminCafeteria {
  id: number;
  title: string | null;
  address: string | null;
  active: boolean;
  sellers: CafeteriaSeller[];
}

const cafeteriasPath = '/admin/cafeterias';

export const adminCafeterias = {
  list(token: string, signal: AbortSignal) {
    return request<AdminCafeteria[]>(cafeteriasPath, { headers: authHeaders(token), signal });
  },
  create(token: string, title: string, address: string) {
    return request<void>(cafeteriasPath, {
      method: 'POST', headers: authHeaders(token), body: JSON.stringify({ title, address }),
    });
  },
  assignSellers(token: string, id: number, sellerIds: string[]) {
    return request<void>(`${cafeteriasPath}/${id}/sellers`, {
      method: 'PUT', headers: authHeaders(token), body: JSON.stringify({ sellerIds }),
    });
  },
  remove(token: string, id: number) {
    return request<void>(`${cafeteriasPath}/${id}`, { method: 'DELETE', headers: authHeaders(token) });
  },
};

export interface AdminProduct {
  id: number;
  name?: string | null;
  categoryTitle?: string | null;
  description?: string | null;
  pictureUrl?: string | null;
}

export interface ProductInput {
  name: string;
  categoryId: number;
  description: string;
}

export interface CategoryInput {
  title: string;
  description: string;
}

const productsPath = '/admin/products';
const categoriesPath = '/admin/categories';

function saveCatalogEntry(token: string, path: string, body: string | FormData, id?: number) {
  return request<void>(id === undefined ? path : `${path}/${id}`, {
    method: id === undefined ? 'POST' : 'PUT',
    headers: authHeaders(token),
    body,
  });
}

export const adminProducts = {
  list(token: string, filters: { name: string; page: number; size: number }, signal: AbortSignal) {
    return request<Page<AdminProduct>>(productsPath + buildQuery({ ...filters, sort: 'id,asc' }), {
      headers: authHeaders(token), signal,
    });
  },
  save(token: string, values: ProductInput, id?: number, image?: { file: Blob; name: string }) {
    const form = new FormData();
    form.append('product', new Blob([JSON.stringify(values)], { type: 'application/json' }), 'product.json');
    if (image) form.append('image', image.file, image.name);
    return saveCatalogEntry(token, productsPath, form, id);
  },
  remove: (token: string, id: number) =>
    request<void>(`${productsPath}/${id}`, { method: 'DELETE', headers: authHeaders(token) }),
};

export const adminCategories = {
  list: (token: string, signal: AbortSignal) => listCategories({ headers: authHeaders(token), signal }),
  save: (token: string, values: CategoryInput, id?: number) =>
    saveCatalogEntry(token, categoriesPath, JSON.stringify(values), id),
  remove: (token: string, id: number) =>
    request<void>(`${categoriesPath}/${id}`, { method: 'DELETE', headers: authHeaders(token) }),
};
