import { Image, StyleSheet, View } from 'react-native';

export function AeroReflection({ bright = false }: { bright?: boolean }) {
  return (
    <View pointerEvents="none" style={[styles.corner, bright && styles.bright]}>
      <Image accessible={false} source={require('@/assets/bufet/aero-window-reflection.png')}
        style={styles.light} resizeMode="contain" fadeDuration={0} />
    </View>
  );
}

const styles = StyleSheet.create({
  corner: { position: 'absolute', top: 0, right: 0, width: '64%', height: '74%', opacity: 0.58 },
  bright: { width: '72%', height: '65%', opacity: 0.72 },
  light: { width: '100%', height: '100%' },
});
