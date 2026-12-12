import { Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabCardInsets } from '@/constants/theme';

export function TabPageHeader({ title, action, maxWidth = 430 }: {
  title: string; action?: ReactNode; maxWidth?: number;
}) {
  const { top } = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({ Inter_700Bold });

  return (
    <View style={[styles.row, { maxWidth, paddingTop: Math.max(0, 54 - top) }]}>
      <Text accessibilityRole="header" style={[styles.title, fontsLoaded && styles.inter]}>{title}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'center', width: '100%', ...TabCardInsets, paddingBottom: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
  },
  title: { flexShrink: 1, fontSize: 24, lineHeight: 29, color: '#000', fontWeight: '700' },
  inter: { fontFamily: 'Inter_700Bold', fontWeight: 'normal' },
});
