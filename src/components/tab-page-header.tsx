import { AeroOrb } from '@/components/aero-orb';
import { AeroHeaderSurface } from '@/components/aero-header-surface';
import { Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Aero, TabCardInsets, type AeroTone } from '@/constants/theme';

export function TabPageHeader({ title, icon, action, tone, maxWidth = 430 }: {
  title: string; tone?: AeroTone; icon: ComponentProps<typeof AeroOrb>['icon']; action?: ReactNode; maxWidth?: number;
}) {
  const { top } = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({ Inter_700Bold });

  return (
    <View style={[styles.row, { maxWidth, paddingTop: Math.max(0, 54 - top) }]}>
      <View style={styles.panel}>
        <AeroHeaderSurface tone={tone} />
        <View style={styles.heading}>
          <AeroOrb icon={icon} size={34} />
          <Text accessibilityRole="header" style={[styles.title, fontsLoaded && styles.inter]}>{title}</Text>
        </View>
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'center', width: '100%', ...TabCardInsets, paddingBottom: 20,
  },
  panel: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18, borderWidth: 1,
    borderColor: '#9ed3ed', boxShadow: '0 3px 8px #07568145, 0 0 8px #edffff',
  },
  heading: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  title: { flexShrink: 1, fontSize: 24, lineHeight: 29, color: Aero.ink, fontWeight: '700', textShadowColor: '#fff', textShadowRadius: 2 },
  inter: { fontFamily: 'Inter_700Bold', fontWeight: 'normal' },
});
