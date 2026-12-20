import { AeroIconButton } from '@/components/aero-icon-button';
import { AeroEmpty } from '@/components/aero-feedback';
import { AeroGlass } from '@/components/aero-glass';
import { AeroGloss } from '@/components/aero-gloss';
import { AeroBackdrop } from '@/components/aero-backdrop';
import { Inter_400Regular, useFonts } from '@expo-google-fonts/inter';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { TabPageHeader } from '@/components/tab-page-header';
import { ApiError } from '@/api/client';
import { getMenuPositions } from '@/api/menu';
import { clientOrders, money } from '@/api/orders';
import { useAuth } from '@/context/AuthContext';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { Aero, CafeteriaTitle, TabCardInsets } from '@/constants/theme';
import { useBasket } from '@/context/BasketContext';

export default function BasketScreen() {
  const tabBarInset = useTabBarInset();
  const {
    items, updateQuantity, removeFromBasket, totalAmount, checkoutKey, forgetCheckoutKey,
    checkoutBusy, setCheckoutBusy, refreshPricesAndStock, clearBasket,
  } = useBasket();
  const { accessToken } = useAuth();
  const [fontsLoaded] = useFonts({ Inter_400Regular });
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const cafeteria = items[0];

  async function checkout() {
    if (!accessToken || !cafeteria || checkoutBusy || submitting.current) return;
    submitting.current = true;
    setCheckoutBusy(true);
    setError('');
    const lines = items.map((item) => ({ productId: item.productId, count: item.quantity }))
      .sort((a, b) => a.productId - b.productId);
    const fingerprint = JSON.stringify([cafeteria.cafeteriaId, lines, totalAmount]);
    const key = checkoutKey(fingerprint);
    try {
      await clientOrders.create(accessToken, cafeteria.cafeteriaId, lines, totalAmount, key);
      forgetCheckoutKey(fingerprint);
      clearBasket();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.navigate('/(tabs)/orders');
    } catch (reason) {
      if (reason instanceof ApiError && ['PRICE_CHANGED', 'INSUFFICIENT_STOCK', 'MENU_POSITION_NOT_FOUND'].includes(reason.code ?? '')) {
        forgetCheckoutKey(fingerprint);
        try {
          refreshPricesAndStock(await getMenuPositions(cafeteria.cafeteriaId));
          setError(reason.code === 'PRICE_CHANGED'
            ? 'Цены изменились. Проверь обновлённую сумму и подтверди заказ снова.'
            : 'Остатки изменились. Проверь обновлённый состав корзины и подтверди заказ снова.');
        } catch {
          setError('Меню изменилось. Не удалось обновить корзину. Попробуй ещё раз.');
        }
      } else if (reason instanceof ApiError && reason.status < 500) {
        setError(reason.message);
      } else {
        setError('Не удалось подтвердить результат. Нажми «Заказать» ещё раз, чтобы проверить тот же заказ.');
      }
    } finally {
      submitting.current = false;
      setCheckoutBusy(false);
    }
  }

  return (
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { paddingBottom: tabBarInset }]}>
      <AeroBackdrop />
        <TabPageHeader title="Корзина" icon="basket-outline" />
        <View style={styles.content}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {cafeteria?.cafeteriaName && <Text style={[styles.cafeteria, fontsLoaded && styles.regular]}>{cafeteria.cafeteriaName}</Text>}
            {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}

            {items.length === 0 ? (
                <AeroEmpty label="Корзина пуста" icon="basket-outline" />
            ) : (
                items.map((item) => (
                    <View key={item.id} style={styles.card}>
                      <AeroGlass radius={16} />
                      <AeroIconButton icon="close" label="Убрать товар из корзины" tone="danger" size={26}
                          style={styles.removeButton}
                          disabled={checkoutBusy}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            removeFromBasket(item.id);
                          }}
                            />

                      <Image
                          source={
                            typeof item.image === 'string'
                                ? { uri: item.image }
                                : item.image
                          }
                          style={styles.image}
                      />

                      <View style={styles.infoContainer}>
                        <Text style={styles.title}>{item.title}</Text>
                        <View style={styles.bottomRow}>
                          <View style={styles.counterRow}>
                            <AeroIconButton icon="remove" label="Уменьшить количество" tone="blue" size={26}
                                disabled={checkoutBusy}
                                onPress={() => {
                                  Haptics.selectionAsync();
                                  updateQuantity(item.id, -1);
                                }}
                            />
                            <Text style={styles.quantityText}>{item.quantity}</Text>
                            <AeroIconButton icon="add" label="Увеличить количество" tone="lime" size={26}
                                disabled={checkoutBusy || item.quantity >= item.availableCount}
                                onPress={() => {
                                  Haptics.selectionAsync();
                                  updateQuantity(item.id, 1);
                                }}
                            />
                          </View>
                          <Text style={styles.price}>{money(item.price * item.quantity)}</Text>
                        </View>
                      </View>
                    </View>
                ))
            )}
          </ScrollView>

          {items.length > 0 && (
              <View style={styles.footer}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Сумма:</Text>
                  <Text style={styles.totalAmount}>{money(totalAmount)}</Text>
                </View>

                <TouchableOpacity
                    style={styles.orderButton}
                    disabled={checkoutBusy || !accessToken}
                    onPress={checkout}
                >
                  <AeroGloss finish="lime" />
                  <Text style={styles.orderButtonText}>{checkoutBusy ? 'Оформляем…' : 'Заказать'}</Text>
                </TouchableOpacity>
              </View>
          )}
        </View>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  content: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 430 },
  scrollContent: { ...TabCardInsets, paddingBottom: 20 },
  cafeteria: { ...CafeteriaTitle, marginBottom: 12 },
  regular: { fontFamily: 'Inter_400Regular' },
  error: { color: '#9e2727', marginBottom: 12 },
  card: {
    flexDirection: 'row',
    backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    position: 'relative',
  },
  removeButton: { position: 'absolute', top: 12, right: 12, zIndex: 1 },
  image: { width: 70, height: 70, borderRadius: 35, marginRight: 16 },
  infoContainer: { flex: 1 },
  title: { fontSize: 16, fontWeight: 'medium', marginBottom: 12 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  counterRow: { flexDirection: 'row', alignItems: 'center' },
  quantityText: { fontSize: 16, marginHorizontal: 8 },
  price: { fontSize: 16, fontWeight: 'bold' },
  footer: {
    ...TabCardInsets,
    paddingTop: 20,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderColor: '#EFEFEF',
    borderStyle: 'dashed',
    backgroundColor: Aero.surface,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  totalLabel: { fontSize: 20, fontWeight: 'bold' },
  totalAmount: { fontSize: 22, fontWeight: 'bold', color: '#FF4141' },
  orderButton: {
    overflow: 'hidden',
    backgroundColor: Aero.blue,
    borderRadius: 16,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderButtonText: { color: '#173900', fontSize: 18, fontWeight: 'bold' },
});
