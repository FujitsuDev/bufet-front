import { Image, StyleSheet, View } from 'react-native';

const textures = {
  prism: require('@/assets/bufet/aero-crystal-prism.jpg'),
  lime: require('@/assets/bufet/aero-crystal-lime.jpg'),
  lagoon: require('@/assets/bufet/aero-crystal-lagoon.jpg'),
  emerald: require('@/assets/bufet/aero-crystal-emerald.jpg'),
  coral: require('@/assets/bufet/aero-crystal-coral.jpg'),
  cobalt: require('@/assets/bufet/aero-crystal-cobalt.jpg'),
} as const;

export function AeroCrystal({ material = 'prism', cover = false }: {
  material?: keyof typeof textures;
  cover?: boolean;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image accessible={false} source={textures[material]} style={styles.texture}
        resizeMode={cover ? "cover" : "stretch"} fadeDuration={0} />
    </View>
  );
}

const styles = StyleSheet.create({
  texture: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});
