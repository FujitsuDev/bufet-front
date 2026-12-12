import type { Bufet } from '@/components/top-layout/bufet-selector';

import { request } from './client';

interface CafeteriaScrollDto {
  id: number;
  title: string;
  address: string;
  onBreak: boolean;
  acceptingOrders: boolean;
  closesAt?: string | null;
}

export async function getBufets(signal?: AbortSignal): Promise<Bufet[]> {
  const cafeterias = await request<CafeteriaScrollDto[]>('/cafeterias', { signal });
  return cafeterias.map((c) => ({ id: c.id, name: c.title,
    status: c.onBreak ? 'break' : c.acceptingOrders === false ? 'closed' : 'open',
    closesAt: c.closesAt }));
}
