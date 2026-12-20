import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AeroLens } from '@/components/aero-lens';

export function AeroSwitch({ label, value, disabled, trackColor, onValueChange }: {
  label: string;
  value: boolean;
  disabled?: boolean;
  trackColor: string;
  onValueChange: (value: boolean) => void;
}) {
  const position = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    position.set(withTiming(value ? 1 : 0, { duration: 180, reduceMotion: ReduceMotion.System }));
  }, [position, value]);

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * 23 }] }));

  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }} disabled={disabled}
      onPress={() => onValueChange(!value)} hitSlop={7}
      style={[styles.track, { backgroundColor: trackColor }, disabled && styles.disabled]}>
      <LinearGradient colors={['#101e3766', '#ffffff13', '#ffffff52']} pointerEvents="none"
        locations={[0, 0.47, 1]} style={StyleSheet.absoluteFill} />
      <Animated.View pointerEvents="none" style={[styles.knob, knobStyle]}>
        <LinearGradient colors={['#ffffff', '#d2f3ff', '#a8d7f0', '#f3ffff']}
          locations={[0, 0.46, 0.52, 1]} style={StyleSheet.absoluteFill} />
        <AeroLens />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 53, height: 29, flexShrink: 0, borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: '#f4ffffa8', boxShadow: 'inset 0 2px 5px #172a505c, 0 1px 2px #00263f47',
  },
  knob: {
    position: 'absolute', top: 2, left: 2, width: 23, height: 23, borderRadius: 12, overflow: 'hidden',
    borderWidth: 1, borderColor: '#f5ffff', boxShadow: '0 1px 4px #0f395e73',
  },
  disabled: { opacity: 0.53 },
});
