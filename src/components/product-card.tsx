import { AeroPressReflection } from '@/components/aero-press-reflection';
import { AeroMist } from '@/components/aero-mist';
import { AeroCrystal } from '@/components/aero-crystal';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Aero, Shadows, Spacing } from '@/constants/theme';

export interface Product {
  id: number;
  productId: number;
  cafeteriaId: number | string;
  cafeteriaName?: string;
  availableCount: number;
  title: string;
  description?: string;
  price: number;
  image: any;
}

interface ProductCardProps {
  product: Product;
  onPress?: () => void;
}

export function ProductCard({ product, onPress }: ProductCardProps) {
  return (
      <Pressable
          onPress={onPress}
          style={({ pressed }) => [
            styles.container,
            pressed && styles.pressed,
          ]}
      >
        {({ pressed }) => <ThemedView style={styles.cardContent}>
          <AeroMist radius={18} drops />
          <AeroPressReflection pressed={pressed} />
          <Image
              source={
                typeof product.image === 'string'
                    ? { uri: product.image }
                    : product.image
              }
              style={styles.image}
              resizeMode="contain"
          />
          <ThemedText type="subtitle" style={styles.title} numberOfLines={2}>
            {product.title}
          </ThemedText>
          {!!product.description && (
            <ThemedText style={styles.description} numberOfLines={2}>
              {product.description}
            </ThemedText>
          )}
          <View style={styles.priceBadge}>
            <AeroCrystal material="lime" />
            <ThemedText style={styles.price}>{product.price} руб.</ThemedText>
          </View>
        </ThemedView>}
      </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    maxWidth: '49%',
    margin: 4,
    borderRadius: 18,
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.8,
  },
  cardContent: {
    padding: Spacing.three,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Aero.card,
    borderWidth: 1,
    borderColor: '#dce9ef',
    borderTopColor: '#ffffff',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e7eef2',
    marginBottom: Spacing.two,
  },
  title: {
    fontSize: 16,
    lineHeight: 20,
    height: 40,
    textAlignVertical: 'center',
    textAlign: 'center',
    marginBottom: Spacing.half,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: Spacing.one,
  },
  priceBadge: {
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#86a85d',
    borderTopColor: '#ffffff',
    backgroundColor: '#b5e958',
    boxShadow: '0 2px 3px #355f294d',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: '#163500',
    textAlign: 'center',
  },
});
