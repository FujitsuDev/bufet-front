import type { Category } from '@/components/top-layout/categories-bar';

import { request } from './client';

export interface CategoryDto {
  id: number;
  title: string;
  description?: string | null;
}

export function listCategories(options?: RequestInit): Promise<CategoryDto[]> {
  return request<CategoryDto[]>('/categories', options);
}

export async function getCategories(): Promise<Category[]> {
  const categories = await listCategories();
  return categories.map((c) => ({ id: c.id, name: c.title }));
}
