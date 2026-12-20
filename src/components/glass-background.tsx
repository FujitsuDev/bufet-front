import { LinearGradient } from 'expo-linear-gradient';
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
      <View style={[styles.tint, corners]}>
        <LinearGradient colors={['#f5fbffde', '#bfd9ebba', '#8aaecbb0', '#d8eaf5c9']}
          locations={[0, 0.48, 0.51, 1]} style={StyleSheet.absoluteFill} />
      </View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  glass: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  tint: {
    ...StyleSheet.absoluteFill, borderWidth: 1, borderColor: '#effaffdf', overflow: 'hidden',
  },
});
