import { AeroReflection } from '@/components/aero-reflection';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

export function AeroScrim() {
  return (
    <LinearGradient colors={['#052c538a', '#245e845f', '#0a305989']}
      locations={[0, 0.47, 1]} pointerEvents="none" style={StyleSheet.absoluteFill} />
  );
}

export function AeroPopover({ radius = 20 }: { radius?: number }) {
  return (
    <View pointerEvents="none" style={[styles.glass, { borderRadius: radius }]}>
      <LinearGradient colors={['#ffffff', '#e5faff', '#cee9f9', '#e5fbff']}
        locations={[0, 0.30, 0.65, 1]} style={StyleSheet.absoluteFill} />
      <AeroReflection bright />
      <View style={[styles.rim, { borderRadius: radius }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  glass: {
    ...StyleSheet.absoluteFill, overflow: 'hidden',
    boxShadow: '0 9px 24px #104a7680, 0 0 12px #c7ffff',
  },
  rim: {
    ...StyleSheet.absoluteFill, borderWidth: 1, borderTopColor: '#ffffff', borderLeftColor: '#f5ffff',
    borderRightColor: '#b3d6e8', borderBottomColor: '#80a9c5',
  },
});
