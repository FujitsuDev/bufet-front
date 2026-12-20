import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

const tones = {
  blue: { glass: ['#f5feff', '#d2efff', '#afd8f2'], ink: '#124c69', dot: '#2588b7', rim: '#93bfd5' },
  green: { glass: ['#faffed', '#e3f7cf', '#c4e6a8'], ink: '#235124', dot: '#3e922d', rim: '#a4c783' },
  amber: { glass: ['#fffdf1', '#fff0c8', '#f7d995'], ink: '#6b4910', dot: '#ba7d17', rim: '#d8b576' },
  red: { glass: ['#fff7f9', '#fbe0e6', '#f4c5cf'], ink: '#742b3f', dot: '#b04c63', rim: '#d69eaa' },
} as const;

export function AeroBadge({ label, tone }: { label: string; tone: keyof typeof tones }) {
  const { glass, ink, dot, rim } = tones[tone];
  return (
    <View style={[styles.badge, { borderColor: rim }]}>
      <LinearGradient colors={glass} locations={[0, 0.47, 1]} pointerEvents="none" style={StyleSheet.absoluteFill} />
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <Text style={[styles.label, { color: ink }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', flexShrink: 1,
    gap: 5, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10, borderWidth: 1,
    overflow: 'hidden', boxShadow: '0 1px 3px #31566a29',
  },
  dot: { width: 6, height: 6, borderRadius: 3, boxShadow: 'inset 0 1px 1px #ffffffb8' },
  label: { flexShrink: 1, fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
