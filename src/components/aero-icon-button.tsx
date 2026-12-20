import { AeroLens } from '@/components/aero-lens';
import { AeroPressReflection } from '@/components/aero-press-reflection';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { AeroGloss } from '@/components/aero-gloss';

type Props = Pick<PressableProps, 'onPress' | 'disabled' | 'hitSlop'> & {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  tone?: 'blue' | 'lime' | 'danger';
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function AeroIconButton({ icon, label, tone = 'blue', size = 30, onPress, disabled, hitSlop = 5, style }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled ?? false }}
      disabled={disabled} onPress={onPress} hitSlop={hitSlop}
      style={({ pressed }) => [styles.button, { width: size, height: size, borderRadius: size / 2 },
        style, disabled ? styles.disabled : pressed && styles.pressed]}>
      {({ pressed }) => <>
      <AeroGloss finish={tone === 'blue' ? 'lagoon' : tone} />
      <AeroLens />
      <AeroPressReflection pressed={pressed} />
      <Ionicons name={icon} size={Math.round(size * 0.62)}
        color={tone === 'danger' ? '#782c3c' : '#103952'} style={styles.glyph} />
      </>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderTopColor: '#f6ffff', borderColor: '#81b2cb',
    backgroundColor: '#cdebf8', boxShadow: '0 2px 3px #22638454',
  },
  glyph: { textShadowColor: '#ffffffd9', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  disabled: { opacity: 0.4 },
  pressed: { transform: [{ translateY: 1 }, { scale: 0.96 }], boxShadow: '0 1px 2px #2263843c' },
});
