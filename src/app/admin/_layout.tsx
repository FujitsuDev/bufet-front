import { Redirect } from 'expo-router';

import AppTabs from '@/components/app-tabs';
import { useAuth } from '@/context/AuthContext';

const items = {
  index: { label: 'Пользователи', icon: 'people-outline' as const },
  cafeterias: { label: 'Буфеты', icon: 'storefront-outline' as const },
};

export default function AdminLayout() {
  const { accessToken, role, restoring } = useAuth();
  if (restoring) return null;
  if (!accessToken) return <Redirect href="/auth" />;
  if (role !== 'ADMIN') return <Redirect href="/" />;
  return <AppTabs items={items} />;
}
