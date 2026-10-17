import type { Category } from '@/components/top-layout/categories-bar';

import { api } from './client';

export const getCategories = () => api.get<Category[]>('/categories');
