import { AeroLens } from '@/components/aero-lens';
import { AeroCrystal } from '@/components/aero-crystal';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

export function AeroOrb({ icon, size = 25, tone = 'blue', lens = true }: {
  icon: ComponentProps<typeof Ionicons>['name'];
  size?: number;
  tone?: 'blue' | 'green';
  lens?: boolean;
}) {
  return (
    <View aria-hidden pointerEvents="none"
      style={[styles.orb, { width: size, height: size, borderRadius: size / 2 }, lens && styles.depth]}>
      <AeroCrystal material={tone === 'green' ? 'lime' : 'lagoon'} />
      {lens ? <AeroLens /> : <View style={styles.glint} />}
      <Ionicons name={icon} size={Math.round(size * 0.57)}
        color={tone === 'green' ? '#23420d' : '#073a60'} style={styles.glyph} />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#f5ffff', boxShadow: '0 1px 3px #12658a73',
  },
  depth: { boxShadow: '0 2px 6px #12658a67, 0 0 5px #c1fbffbc' },
  glyph: {
    textShadowColor: '#ffffffef', textShadowOffset: { width: 0, height: -1 }, textShadowRadius: 2,
  },
  glint: {
    position: 'absolute', top: '12%', left: '17%', width: '43%', height: '16%',
    borderRadius: 100, backgroundColor: '#ffffffd0', transform: [{ rotate: '-22deg' }],
  },
});
