import { buildQuery, request, type QueryParams } from './client';
import type { Page } from './types';

const sellerPath = '/seller/my-cafeteria';

export interface SellerCafeteria {
  id: number;
  title: string;
  active: boolean;
  onBreak: boolean;
  shift: { startsAt: string; endsAt: string } | null;
}

export type OrderStatus = 'NOT_PAID' | 'PAID' | 'ACCEPTED' | 'READY' | 'DONE' | 'CANCELLED';
export type OrderAction = 'accept' | 'ready' | 'hand-over' | 'cancel';

export interface SellerOrder {
  id: number;
  clientName: string;
  pickupTime?: string | null;
  status: OrderStatus;
  items: { id: number; productName: string; count: number; totalPrice: number }[];
}

export interface CatalogProduct {
  id: number;
  name: string;
  pictureUrl?: string;
  categoryTitle?: string;
}

export interface SellerPosition {
  id: number;
  product: CatalogProduct;
  version: number;
  availableCount: number;
  pricePerUnit: number;
}

export interface PositionValues {
  availableCount: number;
  pricePerUnit: number;
}

function authenticated<T>(token: string, path: string, init?: RequestInit) {
  return request<T>(path, { ...init, headers: { Authorization: `Bearer ${token}` } });
}

async function allPages<T>(token: string, path: string, params: QueryParams = {}) {
  const items: T[] = [];
  for (let page = 0; ; page++) {
    const result = await authenticated<Page<T>>(token, path + buildQuery({ ...params, page, size: 100, sort: 'id,asc' }));
    items.push(...result.content);
    if (result.last || result.content.length === 0) return items;
  }
}

export const sellerApi = {
  openShift: (token: string, startsAt: string, endsAt: string) =>
    authenticated<void>(token, `${sellerPath}/shift`, {
      method: 'PUT', body: JSON.stringify({ startsAt, endsAt }),
    }),
  endShift: (token: string) => authenticated<void>(token, `${sellerPath}/shift`, { method: 'DELETE' }),
  setBreak: (token: string, active: boolean) =>
    authenticated<void>(token, `${sellerPath}/break?active=${active}`, { method: 'PATCH' }),
  cafeteria: (token: string) => authenticated<SellerCafeteria>(token, sellerPath),
  switchStatus: (token: string, active: boolean) =>
    authenticated<void>(token, `${sellerPath}/switch-status?newActiveState=${active}`, { method: 'PATCH' }),
  orders: (token: string) => allPages<SellerOrder>(token, `${sellerPath}/orders`),
  orderAction: (token: string, id: number, action: OrderAction) =>
    authenticated<void>(token, `${sellerPath}/orders/${id}/${action}`, { method: 'PATCH' }),
  menu: (token: string, id: number, params?: QueryParams) =>
    allPages<SellerPosition>(token, `/cafeterias/${id}/menu-positions`, params),
  catalog: (token: string) => allPages<CatalogProduct>(token, `${sellerPath}/menu-positions/catalog`),
  createPosition: (token: string, productId: number, values: PositionValues) =>
    authenticated<void>(token, `${sellerPath}/menu-positions`, {
      method: 'POST', body: JSON.stringify({ productId, ...values }),
    }),
  updatePosition: (token: string, id: number, values: Partial<PositionValues> & { expectedVersion: number }) =>
    authenticated<void>(token, `${sellerPath}/menu-positions/${id}`, {
      method: 'PUT', body: JSON.stringify(values),
    }),
  deletePosition: (token: string, id: number) =>
    authenticated<void>(token, `${sellerPath}/menu-positions/${id}`, { method: 'DELETE' }),
};
