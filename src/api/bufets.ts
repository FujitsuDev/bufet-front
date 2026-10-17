import type { Bufet } from '@/components/top-layout/bufet-selector';

import { api } from './client';

export const getBufets = () => api.get<Bufet[]>('/cafeteria-list');
