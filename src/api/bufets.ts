import type { Bufet } from '@/components/top-layout/bufet-selector';

import { api } from './client';

interface CafeteriaScrollDto {
  id: number;
  title: string;
  address: string;
}

export async function getBufets(): Promise<Bufet[]> {
  const cafeterias = await api.get<CafeteriaScrollDto[]>('/cafeterias');
  return cafeterias.map((c) => ({ id: c.id, name: c.title }));
}
