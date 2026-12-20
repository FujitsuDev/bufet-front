import { AeroLens } from '@/components/aero-lens';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { AeroMist } from '@/components/aero-mist';
import { AeroOrb } from '@/components/aero-orb';
import { Aero } from '@/constants/theme';

export function AeroLoading({ label = 'Загрузка', size = 'small', style }: {
  label?: string;
  size?: 'small' | 'large';
  style?: StyleProp<ViewStyle>;
}) {
  const diameter = size === 'large' ? 58 : 28;
  return (
    <View style={[styles.loader, style]} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={[styles.lens, { width: diameter, height: diameter, borderRadius: diameter / 2 }]}>
        <LinearGradient colors={['#faffff', '#dcf8ff', '#a8d7f0', '#edfaff']}
          locations={[0, 0.38, 0.56, 1]} pointerEvents="none" style={StyleSheet.absoluteFill} />
        <AeroLens />
        <ActivityIndicator accessible={false} size={size} color={Aero.blue} />
      </View>
    </View>
  );
}

export function AeroEmpty({ label, icon }: { label: string; icon: ComponentProps<typeof AeroOrb>['icon'] }) {
  return (
    <View style={styles.empty}>
      <AeroMist radius={18} drops />
      <AeroOrb icon={icon} size={31} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { alignItems: 'center', justifyContent: 'center' },
  lens: {
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#f5ffff', boxShadow: '0 2px 6px #31769e50',
  },
  empty: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11,
    borderRadius: 18, borderWidth: 1, borderColor: '#c4deed', boxShadow: '0 2px 7px #31769e29',
  },
  label: { flex: 1, color: Aero.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
