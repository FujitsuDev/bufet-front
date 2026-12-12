import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';

import AppTabs from '@/components/app-tabs';
import { useAuth } from '@/context/AuthContext';

const items = {
  index: { label: 'Пользователи', icon: <Ionicons name="people-outline" size={19} color="#000" /> },
  cafeterias: { label: 'Буфеты', icon: <Ionicons name="storefront-outline" size={18} color="#000" /> },
  assortment: { label: 'Ассортимент', icon: <Ionicons name="cube-outline" size={19} color="#000" /> },
};

export default function AdminLayout() {
  const { accessToken, role, restoring } = useAuth();
  if (restoring) return null;
  if (!accessToken) return <Redirect href="/auth" />;
  if (role !== 'ADMIN') return <Redirect href="/" />;
  return <AppTabs items={items} />;
}
