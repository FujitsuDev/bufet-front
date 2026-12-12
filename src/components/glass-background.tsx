import { BlurView } from 'expo-blur';
import type { RefObject } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

type Props = {
  blurTarget?: RefObject<View | null>;
  corners: Pick<ViewStyle, 'borderRadius' | 'borderBottomLeftRadius' | 'borderBottomRightRadius'>;
};

export const supportsAndroidBlur = Platform.OS === 'android' && Number(Platform.Version) >= 31;

export function GlassBackground({ blurTarget, corners }: Props) {
  return (
    <BlurView pointerEvents="none" style={[styles.glass, corners]}
      tint="light" intensity={42} blurTarget={blurTarget}
      blurMethod={supportsAndroidBlur ? 'dimezisBlurViewSdk31Plus' : 'none'}>
      <View style={[styles.tint, corners]} />
    </BlurView>
  );
}

const styles = StyleSheet.create({
  glass: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  tint: {
    ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255, 255, 255, 0.64)',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255, 255, 255, 0.85)',
  },
});
