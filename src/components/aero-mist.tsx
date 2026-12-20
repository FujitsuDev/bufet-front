import { AeroReflection } from '@/components/aero-reflection';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

export function AeroMist({ radius = 16, drops = false }: { radius?: number; drops?: boolean }) {
  return (
    <View pointerEvents="none" style={[styles.layer, { borderRadius: radius }]}>
      <LinearGradient
        colors={drops ? ['#fffffffa', '#f0fafff2', '#b9e3f7de', '#defafff0'] : ['#fbfffff5', '#edfaffed', '#c9e6f6dd', '#eafaffef']}
        locations={[0, 0.39, 0.72, 1]} style={StyleSheet.absoluteFill}
      />
      {drops && <AeroReflection />}
      <LinearGradient colors={['#ffffff00', '#f7ffffad', '#9be6fc8f', '#ffffff00']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.edge} />
      <View style={[styles.rim, { borderRadius: radius }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  edge: { position: 'absolute', left: 3, right: 3, bottom: 1, height: 2 },
  rim: {
    ...StyleSheet.absoluteFill, borderWidth: 1, borderColor: '#fcffff', borderRightColor: '#9ed3ed', borderBottomColor: '#81b8d7',
  },
});
