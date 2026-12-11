import { Image, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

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
        <ThemedView style={styles.cardContent}>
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
          <ThemedText style={styles.price}>
            {product.price} руб.
          </ThemedText>
        </ThemedView>
      </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    maxWidth: '49%',
    margin: 3,
  },
  pressed: {
    opacity: 0.8,
  },
  cardContent: {
    padding: Spacing.three,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white'
  },
  image: {
    width: '100%',
    aspectRatio: 1,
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
  price: {
    fontSize: 14,
    fontWeight: '700',
    opacity: 0.7,
    textAlign: 'center',
  },
});