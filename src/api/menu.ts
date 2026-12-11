import type { Product } from '@/components/product-card';

import { api } from './client';
import type { Page } from './types';

interface MenuPositionCardDto {
  id: number;
  product: { id: number; name: string; description?: string | null; pictureUrl: string | null };
  availableCount: number;
  pricePerUnit: number;
}

export interface MenuFilter {
  query?: string;
  categoryId?: number | string;
}

export async function getMenuPositions(
  cafeteriaId: number | string,
  filter: MenuFilter = {},
): Promise<Product[]> {
  const products: Product[] = [];
  for (let page = 0; ; page++) {
    const result = await api.get<Page<MenuPositionCardDto>>(
      `/cafeterias/${cafeteriaId}/menu-positions`,
      { page, size: 100, sort: 'id,asc', query: filter.query, categoryIds: filter.categoryId },
    );
    products.push(...result.content.map((position) => ({
      id: position.id,
      productId: position.product.id,
      cafeteriaId,
      title: position.product.name,
      description: position.product.description ?? undefined,
      availableCount: position.availableCount,
      price: position.pricePerUnit,
      image: position.product.pictureUrl,
    })));
    if (result.last || result.content.length === 0) return products;
  }
}
