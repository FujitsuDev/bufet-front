import { Redirect } from 'expo-router';

import AppTabs from '@/components/app-tabs';
import { useAuth } from '@/context/AuthContext';

export default function TabsLayout() {
  const { isAuthenticated, restoring, role } = useAuth();
  if (restoring) return null;
  if (!isAuthenticated) return <Redirect href="/auth" />;
  if (role === "ADMIN") return <Redirect href="/admin" />;
  if (role === "SELLER") return <Redirect href="/seller" />;
  return <AppTabs />;
}
