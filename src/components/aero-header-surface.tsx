import { AeroTones, type AeroTone } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AeroMist } from '@/components/aero-mist';

export function AeroHeaderSurface({ radius = 18, tone = 'aqua' }: { radius?: number; tone?: AeroTone }) {
  return (
    <View pointerEvents="none" style={[styles.surface, { borderRadius: radius }]}>
      <AeroMist radius={radius} drops />
      <LinearGradient colors={AeroTones[tone].bevel}
        locations={[0, 0.72, 1]} style={styles.edge} />
      <LinearGradient colors={AeroTones[tone].refraction}
        start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.refraction} />
    </View>
  );
}

const styles = StyleSheet.create({
  surface: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  edge: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 9 },
  refraction: { position: 'absolute', left: 0, right: 0, bottom: 1, height: 3 },
});
