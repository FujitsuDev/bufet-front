import type { Category } from '@/components/top-layout/categories-bar';

import { api } from './client';

interface CategoryDto {
  id: number;
  title: string;
  description: string;
}

export async function getCategories(): Promise<Category[]> {
  const categories = await api.get<CategoryDto[]>('/categories');
  return categories.map((c) => ({ id: c.id, name: c.title }));
}
