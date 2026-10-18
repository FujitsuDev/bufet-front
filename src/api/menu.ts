import type { Product } from '@/components/product-card';

import { api } from './client';
import type { Page } from './types';

interface MenuPositionCardDto {
  id: number;
  product: { id: number; name: string; description?: string | null; pictureUrl: string | null };
  availableCount: number;
  price: number;
}

export interface MenuFilter {
  query?: string;
  categoryId?: number | string;
}

const PAGE_SIZE = 100;

export async function getMenuPositions(
  cafeteriaId: number | string,
  filter: MenuFilter = {},
): Promise<Product[]> {
  const page = await api.get<Page<MenuPositionCardDto>>(
    `/cafeterias/${cafeteriaId}/menu-positions`,
    {
      page: 0,
      size: PAGE_SIZE,
      query: filter.query,
      categoryIds: filter.categoryId === undefined ? undefined : [filter.categoryId],
    },
  );

  return page.content.map((position) => ({
    id: position.id,
    title: position.product.name,
    description: position.product.description ?? undefined,
    price: position.price,
    image: position.product.pictureUrl,
  }));
}
