import { AeroTones, type AeroTone } from '@/constants/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

const portraitWallpaper = require('@/assets/bufet/aero-aqua-wallpaper.jpg');
const wideWallpaper = require('@/assets/bufet/aero-window.jpg');
const soapBubble = require('@/assets/bufet/aero-soap-bubble.png');

export function AeroBackdrop({ vivid = false, tone = 'aqua' }: { vivid?: boolean; tone?: AeroTone }) {
  const { width, height } = useWindowDimensions();
  const portrait = height >= width;
  const reduceMotion = useReducedMotion();
  const drift = useSharedValue(0);
  useFocusEffect(useCallback(() => {
    if (reduceMotion) return;
    drift.set(withRepeat(withTiming(1, { duration: 7200, easing: Easing.inOut(Easing.sin) }),
      -1, true, undefined, ReduceMotion.System));
    return () => cancelAnimation(drift);
  }, [drift, reduceMotion]));
  const shimmer = useAnimatedStyle(() => ({
    transform: [{ translateX: -26 + drift.get() * 96 }, { rotate: '-22deg' }],
  }));

  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: -drift.get() * 15 }, { translateX: drift.get() * 6 }],
  }));
  const sway = useAnimatedStyle(() => ({
    transform: [{ translateY: drift.get() * 9 }, { translateX: -drift.get() * 7 }],
  }));

  return (
    <View pointerEvents="none" style={styles.backdrop}>
      <Image accessible={false} source={portrait ? portraitWallpaper : wideWallpaper} resizeMode="cover"
        style={[styles.texture, { opacity: vivid ? 1 : 0.93 }]} />
      <LinearGradient
        colors={vivid ? ['#06489928', '#d2f8ff04', '#dcfff036'] : ['#1b67ad37', '#dcf8ff30', '#d2ffe05a']}
        locations={[0, 0.48, 1]} style={StyleSheet.absoluteFill}
      />
      <LinearGradient colors={AeroTones[tone].halo}
        start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.ambientLight} />
      <Animated.View style={[styles.shimmer, shimmer]}>
        <LinearGradient colors={['#bcb6ff00', '#d2c2ff55', '#ddffff78', '#e5ffe94d', '#efffff00']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.Image accessible={false} source={soapBubble} resizeMode="contain" fadeDuration={0}
        style={[styles.bubble, styles.upperBubble, vivid && styles.vivid, rise]} />
      <Animated.Image accessible={false} source={soapBubble} resizeMode="contain" fadeDuration={0}
        style={[styles.bubble, styles.lowerBubble, vivid && styles.vivid, sway]} />
      <Animated.Image accessible={false} source={soapBubble} resizeMode="contain" fadeDuration={0}
        style={[styles.bubble, styles.smallBubble, rise]} />
    </View>
  );
}

const styles = StyleSheet.create({
  ambientLight: { position: 'absolute', left: 0, right: 0, top: '25%', bottom: 0 },
  shimmer: { position: 'absolute', top: '-12%', left: '12%', width: '65%', height: '126%' },
  bubble: { position: 'absolute', opacity: 0.40 },
  upperBubble: { width: 168, height: 168, top: '16%', right: -70 },
  lowerBubble: { width: 144, height: 144, bottom: '12%', left: -58 },
  smallBubble: { width: 43, height: 43, bottom: '23%', right: 24, opacity: 0.43 },
  vivid: { opacity: 0.82 },
  texture: { width: '100%', height: '100%' },
  backdrop: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: '#bad9ee' },
});
