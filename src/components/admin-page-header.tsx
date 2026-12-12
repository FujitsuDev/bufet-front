import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { TabPageHeader } from '@/components/tab-page-header';
import { MaxContentWidth } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export function AdminPageHeader({ title }: { title: string }) {
  const { logout } = useAuth();
  return <TabPageHeader title={title} maxWidth={MaxContentWidth} action={
    <Pressable accessibilityRole="button" accessibilityLabel="Выйти" hitSlop={8}
      onPress={logout} style={styles.logout}>
      <Ionicons name="log-out-outline" size={23} color="#161616" />
    </Pressable>
  } />;
}

const styles = StyleSheet.create({
  logout: { width: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
});
