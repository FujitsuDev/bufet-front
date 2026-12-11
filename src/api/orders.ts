import { buildQuery, request } from './client';
import type { OrderStatus } from './seller';
import type { Page } from './types';

const ordersPath = '/client/my-orders';

export interface OrderItemInput {
  id?: number;
  productId: number;
  count: number;
}

export interface ClientOrder {
  id: number;
  cafeteriaId: number;
  cafeteriaAddress: string;
  pickupTime?: string | null;
  status: OrderStatus;
  paymentBypassed: boolean;
  totalPrice: number;
  items: (Required<OrderItemInput> & { productName: string; pricePerUnit: number; totalPrice: number })[];
}

export const orderStatusLabels: Record<OrderStatus, string> = {
  NOT_PAID: 'Ожидает оплаты', PAID: 'Ожидает приёмки', ACCEPTED: 'Готовится',
  READY: 'Готов к выдаче', DONE: 'Выдан', CANCELLED: 'Отменён',
};

export function isPastOrder(order: ClientOrder) {
  return order.status === 'DONE' || order.status === 'CANCELLED';
}

export function money(value: number) {
  return `${value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;
}

function orderRequest<T>(token: string, path: string, method = 'GET', body?: object): Promise<T> {
  return request<T>(path, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const clientOrders = {
  async list(token: string) {
    const orders: ClientOrder[] = [];
    for (let page = 0; ; page++) {
      const data = await orderRequest<Page<ClientOrder>>(token, ordersPath + buildQuery({ page, size: 50, sort: 'id,desc' }));
      orders.push(...data.content);
      if (data.last || data.content.length === 0) return orders;
    }
  },
  create(token: string, cafeteriaId: number | string, items: OrderItemInput[], expectedTotal: number, key: string) {
    return orderRequest<ClientOrder>(token, ordersPath, 'POST', { cafeteriaId, items, expectedTotal, idempotency_key: key });
  },
  edit(token: string, id: number, items: OrderItemInput[], expectedTotal: number) {
    return orderRequest<void>(token, `${ordersPath}/${id}`, 'PUT', { items, expectedTotal });
  },
  cancel(token: string, id: number) {
    return orderRequest<void>(token, `${ordersPath}/${id}/cancel`, 'POST');
  },
};
