import { AeroPressReflection } from '@/components/aero-press-reflection';
import { LinearGradient } from 'expo-linear-gradient';
import { AeroGloss } from '@/components/aero-gloss';
import {
  Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle,
} from 'react-native';
import { Aero } from '@/constants/theme';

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
      {({ pressed }) => <>
      <AeroGloss finish={finishes[variant]} />
      <LinearGradient colors={['#ffffff00', '#f4ffffbd', '#e8d5ff78', '#d7fff514']}
        start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} pointerEvents="none" style={styles.reflection} />
      <AeroPressReflection pressed={pressed} />
      <View pointerEvents="none" style={styles.edge} />
      <Text style={[styles.label, labels[variant]]}>{title}</Text>
      </>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 16, overflow: 'hidden', borderWidth: 1, paddingHorizontal: 10, paddingVertical: 9, minHeight: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  reflection: { position: 'absolute', right: 6, top: 1, width: '56%', height: '43%', borderRadius: 16 },
  edge: { position: 'absolute', left: 7, right: 7, bottom: 1, height: 2, backgroundColor: '#dcffffac' },
  label: { color: '#fff', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.45 },
  pressed: { transform: [{ translateY: 2 }, { scale: 0.99 }], opacity: 0.93, boxShadow: '0 1px 3px #145a7445' },
});

const backgrounds = StyleSheet.create({
  accent: { backgroundColor: '#b5e958', borderColor: '#467919', minHeight: 54,
    boxShadow: '0 4px 0 #367528, 0 7px 12px #16766561, 0 0 9px #c8ff6d88' },
  black: { backgroundColor: '#367d24', borderColor: '#397737', boxShadow: '0 3px 0 #225a29, 0 5px 8px #13543b40' },
  light: { backgroundColor: Aero.field, borderColor: '#398cb4', boxShadow: '0 3px 0 #639cbe, 0 6px 10px #0e719456, 0 0 7px #b1f4ffaa' },
  soft: { backgroundColor: '#ffe4df', borderColor: '#e9b9af', minHeight: 0, padding: 9, borderRadius: 10 },
});

const labels = StyleSheet.create({
  accent: { color: '#173900', textShadowColor: '#f4ffd8', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  black: {},
  light: { color: Aero.ink },
  soft: { color: '#922221', fontWeight: '600' },
});

const finishes = { accent: 'lime', black: 'green', light: 'lagoon', soft: 'danger' } as const;
