import { Image, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export interface Product {
  id: string | number;
  title: string;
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
          <ThemedText type="subtitle" style={styles.title} numberOfLines={1}>
            {product.title}
          </ThemedText>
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
    margin: Spacing.one,
  },
  pressed: {
    opacity: 0.8,
  },
  cardContent: {
    padding: Spacing.three,
    borderRadius: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white'
  },
  image: {
    width: 120,
    height: 120,
    marginBottom: Spacing.two,
  },
  title: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: Spacing.half,
  },
  price: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
});