import { AeroCrystal } from '@/components/aero-crystal';
import { StyleSheet, View } from 'react-native';

const finishes = {
  blue: 'cobalt', green: 'emerald', glass: 'prism', lime: 'lime', lagoon: 'lagoon', danger: 'coral',
} as const;

export function AeroGloss({ finish = 'glass' }: { finish?: keyof typeof finishes }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <AeroCrystal material={finishes[finish]} />
    </View>
  );
}
