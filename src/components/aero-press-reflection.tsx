import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

export function AeroPressReflection({ pressed }: { pressed: boolean }) {
  const reduceMotion = useReducedMotion();
  const travel = useSharedValue(1);

  useEffect(() => {
    if (!pressed || reduceMotion) return;
    travel.set(0);
    travel.set(withTiming(1, { duration: 390, easing: Easing.out(Easing.cubic) }));
  }, [pressed, reduceMotion, travel]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateX: `${travel.get() * 260 - 105}%` as `${number}%` }],
    opacity: interpolate(travel.get(), [0, 0.19, 0.68, 1], [0, 1, 0.68, 0]),
  }));

  if (reduceMotion && !pressed) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.band, reduceMotion ? styles.staticBand : motion]}>
      <LinearGradient colors={['#fffaff00', '#d2f7ff42', '#ffffffb0', '#e6d9ff72', '#ddfff300']}
        start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  band: { position: 'absolute', top: 0, bottom: 0, width: '74%', left: 0 },
  staticBand: { left: '13%', opacity: 0.54 },
});
