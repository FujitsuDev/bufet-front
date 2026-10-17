import type { Product } from '@/components/product-card';

import { api } from './client';

export const getMenuItems = () => api.get<Product[]>('/menu-items');
