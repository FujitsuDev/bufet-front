import * as Haptics from 'expo-haptics'; // по желанию
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { getBufets } from '@/api/bufets';
import { Product } from '@/components/product-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UiButton } from '@/components/ui-button';
import { ButtonAccent, Spacing } from '@/constants/theme';
import { useBasket } from '@/context/BasketContext'; // 1. Импортируем хук

const SCREEN_HEIGHT = Dimensions.get('window').height;

interface ProductDetailModalProps {
  unavailableReason?: string;
  product: Product | null;
  visible: boolean;
  onClose: () => void;
  onAddToCart?: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
                                     product,
                                     visible,
                                     unavailableReason,
                                     onClose,
                                     onAddToCart,
                                   }: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [availabilityError, setAvailabilityError] = useState('');
  const [checking, setChecking] = useState(false);
  const [closing, setClosing] = useState(false);
  const pendingCheck = useRef<AbortController | null>(null);
  const slideOffset = useSharedValue(SCREEN_HEIGHT);
  const { bottom } = useSafeAreaInsets();

  const { addToBasket } = useBasket();

  useEffect(() => () => {
    pendingCheck.current?.abort();
    pendingCheck.current = null;
  }, [visible, product?.id]);

  useEffect(() => {
    if (closing) {
      pendingCheck.current?.abort();
      pendingCheck.current = null;
    }
  }, [closing]);

  useEffect(() => {
    if (visible) {
      slideOffset.set(withTiming(0, { duration: 220 }));
    } else {
      slideOffset.set(SCREEN_HEIGHT);
    }
  }, [slideOffset, visible]);

  const finishClose = useCallback(() => {
    onClose();
    setQuantity(1);
    setClosing(false);
  }, [onClose]);

  const handleClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    setChecking(false);
    setAvailabilityError('');
    slideOffset.set(withTiming(SCREEN_HEIGHT, { duration: 180 }, (finished) => {
      if (finished) scheduleOnRN(finishClose);
    }));
  }, [closing, finishClose, slideOffset]);

  const swipe = Gesture.Pan().enabled(!closing).activeOffsetY(8).failOffsetX([-18, 18])
    .onUpdate(({ translationY }) => slideOffset.set(Math.max(0, translationY)))
    .onEnd(({ translationY, velocityY }) => {
      if (translationY > 64 || (translationY > 16 && velocityY > 550)) {
        scheduleOnRN(handleClose);
      } else {
        slideOffset.set(withTiming(0, { duration: 160 }));
      }
    })
    .onFinalize((_, success) => {
      if (!success && !closing) slideOffset.set(withTiming(0, { duration: 160 }));
    });
  const sheetMotion = useAnimatedStyle(() => ({ transform: [{ translateY: slideOffset.get() }] }));

  if (!product) return null;

  const handleIncrement = () => {
    Haptics.selectionAsync();
    setQuantity((prev) => prev + 1);
  };

  const handleDecrement = () => {
    Haptics.selectionAsync();
    setQuantity((prev) => (prev > 1 ? prev - 1 : 1));
  };

  const handleAdd = async () => {
    if (unavailableReason || closing || pendingCheck.current) return;
    const request = new AbortController();
    pendingCheck.current = request;
    setChecking(true);
    setAvailabilityError('');
    try {
      const cafeterias = await getBufets(request.signal);
      if (request.signal.aborted) return;
      const cafeteria = cafeterias.find((item) => String(item.id) === String(product.cafeteriaId));
      if (cafeteria?.status !== 'open') {
        setAvailabilityError(cafeteria?.status === 'break' ? 'Буфет на перерыве' : 'Буфет не работает');
        return;
      }
    } catch {
      if (!request.signal.aborted) setAvailabilityError('Не удалось проверить, работает ли буфет.');
      return;
    } finally {
      if (pendingCheck.current === request) {
        pendingCheck.current = null;
        setChecking(false);
      }
    }
    const error = addToBasket(product, quantity);
    if (error) {
      Alert.alert('Корзина', error);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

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
        <GestureHandlerRootView style={styles.overlay}>
          {/* Затемнённый фон: тап по нему закрывает шторку */}
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
          <GestureDetector gesture={swipe} touchAction="none">
            <Animated.View style={[styles.sheetContainer, { paddingBottom: Math.max(bottom, Spacing.four) }, sheetMotion]}>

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
                  {product.price * quantity} руб.
                </ThemedText>

                <ThemedView style={styles.counter}>
                  <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Уменьшить количество"
                      disabled={quantity <= 1}
                      style={[styles.counterBtn, quantity <= 1 && styles.counterDisabled]}
                      onPress={handleDecrement}
                  >
                    <ThemedText style={styles.counterBtnText}>−</ThemedText>
                  </TouchableOpacity>

                  <ThemedText type="subtitle" style={styles.quantityText}>
                    {quantity}
                  </ThemedText>

                  <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Увеличить количество"
                      style={styles.counterBtn}
                      onPress={handleIncrement}
                  >
                    <ThemedText style={styles.counterBtnText}>+</ThemedText>
                  </TouchableOpacity>
                </ThemedView>
              </ThemedView>

              <UiButton title={unavailableReason ?? (checking ? 'Проверяем…' : 'Добавить в корзину')}
                disabled={!!unavailableReason || checking || closing} style={styles.addButton}
                onPress={() => void handleAdd()} />
              {!!availabilityError && <ThemedText accessibilityRole="alert">{availabilityError}</ThemedText>}
            </Animated.View>
          </GestureDetector>
        </GestureHandlerRootView>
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
    paddingTop: Spacing.three,
    alignItems: 'center',
    width: '100%',
  },
  image: {
    width: '100%',
    height: SCREEN_HEIGHT * 0.4,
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
    backgroundColor: 'transparent',
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ButtonAccent,
    backgroundColor: '#fff5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnText: {
    fontSize: 18,
    color: ButtonAccent,
    lineHeight: 20,
  },
  counterDisabled: { opacity: 0.45 },
  quantityText: {
    fontSize: 16,
    minWidth: 20,
    textAlign: 'center',
  },
  addButton: { width: '100%' },
});
