import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

export function AeroLens() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image accessible={false} source={require('@/assets/bufet/aero-soap-bubble.png')}
        resizeMode="contain" fadeDuration={0} style={styles.film} />
      <LinearGradient colors={['#faffe900', '#effff844', '#d2faff00']}
        locations={[0, 0.47, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  film: { width: '100%', height: '100%', opacity: 0.76 },
});
