import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { BottomTabInset } from '@/constants/theme';
import { useBasket } from '@/context/BasketContext';

export default function BasketScreen() {
  const { items, updateQuantity, removeFromBasket, totalAmount } = useBasket();

  return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.headerTitle}>Корзина:</Text>

            {items.length === 0 ? (
                <Text style={styles.emptyText}>Корзина пуста</Text>
            ) : (
                items.map((item) => (
                    <View key={item.id} style={styles.card}>
                      <TouchableOpacity
                          style={styles.removeButton}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            removeFromBasket(item.id);
                          }}
                      >
                        <Ionicons name="close" size={18} color="#C7C7CC" />
                      </TouchableOpacity>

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
                            <TouchableOpacity
                                onPress={() => {
                                  Haptics.selectionAsync();
                                  updateQuantity(item.id, -1);
                                }}
                            >
                              <Feather name="minus-circle" size={22} color="#FF6542" />
                            </TouchableOpacity>
                            <Text style={styles.quantityText}>{item.quantity}</Text>
                            <TouchableOpacity
                                onPress={() => {
                                  Haptics.selectionAsync();
                                  updateQuantity(item.id, 1);
                                }}
                            >
                              <Feather name="plus-circle" size={22} color="#FF6542" />
                            </TouchableOpacity>
                          </View>
                          <Text style={styles.price}>{item.price * item.quantity} руб.</Text>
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
                  <Text style={styles.totalAmount}>{totalAmount} руб.</Text>
                </View>

                <TouchableOpacity
                    style={styles.orderButton}
                    onPress={() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)}
                >
                  <Text style={styles.orderButtonText}>Заказать</Text>
                </TouchableOpacity>
              </View>
          )}
        </View>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA' },
  content: { flex: 1 },
  scrollContent: { padding: 20 },
  headerTitle: { fontSize: 22, fontWeight: '300', marginBottom: 20, marginTop: 40 },
  emptyText: { textAlign: 'center', color: '#8E8E93', marginTop: 40 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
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
    padding: 20,
    paddingBottom: BottomTabInset + 10, // Отступ снизу, чтобы кнопка поднималась над нижним таббаром
    borderTopWidth: 1,
    borderColor: '#EFEFEF',
    borderStyle: 'dashed',
    backgroundColor: '#FAFAFA',
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  totalLabel: { fontSize: 20, fontWeight: 'bold' },
  totalAmount: { fontSize: 22, fontWeight: 'bold', color: '#FF4141' },
  orderButton: {
    backgroundColor: '#FF4141',
    borderRadius: 16,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
});