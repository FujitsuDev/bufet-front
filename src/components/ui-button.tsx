import {
  Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle,
} from 'react-native';
import { ButtonAccent } from '@/constants/theme';

type Variant = 'accent' | 'black' | 'light' | 'soft';

type Props = Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityLabel' | 'accessibilityState'> & {
  title: string;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
};

export function UiButton({ title, variant = 'accent', onPress, disabled, style,
  accessibilityLabel, accessibilityState }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...accessibilityState, disabled: disabled ?? false }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button, backgrounds[variant], style,
        disabled ? styles.disabled : pressed && styles.pressed,
      ]}>
      <Text style={[styles.label, labels[variant]]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12, paddingHorizontal: 10, paddingVertical: 9, minHeight: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  label: { color: '#fff', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.78 },
});

const backgrounds = StyleSheet.create({
  accent: { backgroundColor: ButtonAccent, minHeight: 54 },
  black: { backgroundColor: '#151515' },
  light: { backgroundColor: '#f1f1f1' },
  soft: { backgroundColor: '#f2e7e6', minHeight: 0, padding: 9, borderRadius: 10 },
});

const labels = StyleSheet.create({
  accent: {},
  black: {},
  light: { color: '#161616' },
  soft: { color: '#922221', fontWeight: '600' },
});
