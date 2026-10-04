import * as Haptics from 'expo-haptics'; // по желанию
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';

import { Product } from '@/components/product-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useBasket } from '@/context/BasketContext'; // 1. Импортируем хук

const SCREEN_HEIGHT = Dimensions.get('window').height;

interface ProductDetailModalProps {
  product: Product | null;
  visible: boolean;
  onClose: () => void;
  onAddToCart?: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
                                     product,
                                     visible,
                                     onClose,
                                     onAddToCart,
                                   }: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const { addToBasket } = useBasket(); // 2. Получаем функцию добавления

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(SCREEN_HEIGHT);
    }
  }, [visible]);

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      onClose();
      setQuantity(1);
    });
  };

  if (!product) return null;

  const handleIncrement = () => {
    Haptics.selectionAsync();
    setQuantity((prev) => prev + 1);
  };

  const handleDecrement = () => {
    Haptics.selectionAsync();
    setQuantity((prev) => (prev > 1 ? prev - 1 : 1));
  };

  const handleAdd = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // 3. Сохраняем товар в корзину
    addToBasket(product, quantity);

    if (onAddToCart) {
      onAddToCart(product, quantity);
    }
    handleClose();
  };

  return (
      <Modal
          visible={visible}
          transparent
          animationType="none"
          onRequestClose={handleClose}
      >
        <TouchableOpacity
            style={styles.overlay}
            activeOpacity={1}
            onPress={handleClose}
        >
          <TouchableWithoutFeedback>
            <Animated.View
                style={[
                  styles.sheetContainer,
                  { transform: [{ translateY: slideAnim }] },
                ]}
            >
              <ThemedView style={styles.handleBar} />

              <Image
                  source={
                    typeof product.image === 'string'
                        ? { uri: product.image }
                        : product.image
                  }
                  style={styles.image}
                  resizeMode="contain"
              />

              <ThemedText type="title" style={styles.title}>
                {product.title}
              </ThemedText>

              <ThemedView style={styles.priceRow}>
                <ThemedText type="subtitle" style={styles.price}>
                  {product.price} руб.
                </ThemedText>

                <ThemedView style={styles.counter}>
                  <TouchableOpacity
                      style={styles.counterBtn}
                      onPress={handleDecrement}
                  >
                    <ThemedText style={styles.counterBtnText}>−</ThemedText>
                  </TouchableOpacity>

                  <ThemedText type="subtitle" style={styles.quantityText}>
                    {quantity}
                  </ThemedText>

                  <TouchableOpacity
                      style={[styles.counterBtn, styles.incrementBtn]}
                      onPress={handleIncrement}
                  >
                    <ThemedText style={styles.incrementBtnText}>+</ThemedText>
                  </TouchableOpacity>
                </ThemedView>
              </ThemedView>

              <Pressable
                  style={({ pressed }) => [
                    styles.addButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={handleAdd}
              >
                <ThemedText style={styles.addButtonText}>
                  Добавить в корзину
                </ThemedText>
              </Pressable>
            </Animated.View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
    alignItems: 'center',
    width: '100%',
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginBottom: Spacing.three,
  },
  image: {
    width: 220,
    height: 180,
    marginBottom: Spacing.three,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: Spacing.two,
    textAlign: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: Spacing.two,
    marginBottom: Spacing.four,
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnText: {
    fontSize: 18,
    color: '#FF6B6B',
    lineHeight: 20,
  },
  incrementBtn: {
    backgroundColor: '#FFF0F0',
  },
  incrementBtnText: {
    fontSize: 18,
    color: '#FF6B6B',
    lineHeight: 20,
  },
  quantityText: {
    fontSize: 16,
    minWidth: 20,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: '#FF6542',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});