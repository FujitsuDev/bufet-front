import { Inter_400Regular, Inter_600SemiBold, useFonts } from '@expo-google-fonts/inter';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getBufets } from '@/api/bufets';

import { ApiError } from '@/api/client';
import { getMenuPositions } from '@/api/menu';
import { clientOrders, isPastOrder, money, orderStatusLabels, type ClientOrder, type OrderItemInput } from '@/api/orders';
import { TabPageHeader } from '@/components/tab-page-header';
import type { Product } from '@/components/product-card';
import { CafeteriaTitle, Shadows, TabCardInsets } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

type DraftLine = OrderItemInput & { productName: string; pricePerUnit: number };
type Editor = { orderId: number; cafeteriaId: number; lines: DraftLine[]; menu: Product[] };

function editable(order: ClientOrder) {
  return order.status === 'NOT_PAID' || (order.status === 'PAID' && order.paymentBypassed);
}

function Button({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
    style={[styles.button, disabled && styles.disabled]}><Text style={styles.buttonText}>{title}</Text></Pressable>;
}

export default function OrdersScreen() {
  const { accessToken } = useAuth();
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold });
  const [cafeterias, setCafeterias] = useState<Awaited<ReturnType<typeof getBufets>>>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number>();
  const [orders, setOrders] = useState<ClientOrder[]>();
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Editor>();

  useFocusEffect(useCallback(() => {
    if (!accessToken) return;
    let active = true;
    clientOrders.list(accessToken).then((data) => {
      if (!active) return;
      setOrders(data);
      setError('');
    }).catch(() => { if (active) setError('Не удалось загрузить заказы.'); });
    getBufets().then((data) => { if (active) setCafeterias(data); }).catch(() => undefined);
    return () => { active = false; };
  }, [accessToken]));

  async function refresh() {
    if (!accessToken) return;
    setRefreshing(true);
    try {
      setOrders(await clientOrders.list(accessToken));
      setError('');
    } catch {
      setError('Не удалось обновить заказы.');
    } finally {
      setRefreshing(false);
    }
  }

  async function openEditor(order: ClientOrder) {
    setBusy(true);
    try {
      const menu = await getMenuPositions(order.cafeteriaId);
      setEditor({ orderId: order.id, cafeteriaId: order.cafeteriaId, lines: order.items, menu });
    } catch {
      setError('Не удалось загрузить меню буфета.');
    } finally {
      setBusy(false);
    }
  }

  async function saveOrder() {
    if (!editor || !accessToken || busy) return;
    setBusy(true);
    try {
      await clientOrders.edit(accessToken, editor.orderId,
        editor.lines.map(({ id, productId, count }) => ({ id, productId, count })), draftTotal);
      setEditor(undefined);
      await refresh();
    } catch (reason) {
      if (reason instanceof ApiError && reason.code === 'PRICE_CHANGED') {
        try {
          const menu = await getMenuPositions(editor.cafeteriaId);
          const prices = new Map(menu.map((item) => [item.productId, item.price]));
          setEditor({ ...editor, menu, lines: editor.lines.map((line) => line.id ? line
            : { ...line, pricePerUnit: prices.get(line.productId) ?? line.pricePerUnit }) });
        } catch {
          // Keep the draft if the menu cannot be refreshed.
        }
      }
      Alert.alert('Заказ не обновлён', reason instanceof ApiError ? reason.message : 'Проверь соединение и попробуй снова.');
    } finally {
      setBusy(false);
    }
  }

  function cancelOrder(order: ClientOrder) {
    if (!accessToken || busy) return;
    Alert.alert('Отменить заказ?', `Заказ №${order.id}`, [
      { text: 'Назад', style: 'cancel' },
      { text: 'Отменить заказ', style: 'destructive', onPress: async () => {
        setBusy(true);
        try {
          await clientOrders.cancel(accessToken, order.id);
          setSelectedOrderId(undefined);
          await refresh();
        } catch (reason) {
          setError(reason instanceof ApiError ? reason.message : 'Не удалось отменить заказ.');
        } finally {
          setBusy(false);
        }
      } },
    ]);
  }

  const activeOrders = orders?.filter((order) => !isPastOrder(order));
  const selectedOrder = activeOrders?.find((order) => order.id === selectedOrderId);
  const cafeteriaNames = new Map(cafeterias.map((cafeteria) => [Number(cafeteria.id), cafeteria.name]));
  const groups = new Map<number, ClientOrder[]>();
  for (const order of activeOrders ?? []) {
    const group = groups.get(order.cafeteriaId) ?? [];
    group.push(order);
    groups.set(order.cafeteriaId, group);
  }
  const formatRubles = (value: number) => `${value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} руб.`;
  const regular = fontsLoaded ? styles.regular : undefined;
  const semibold = fontsLoaded ? styles.semibold : undefined;
  const draftTotal = (editor?.lines.reduce((sum, item) => sum + Math.round(item.pricePerUnit * 100) * item.count, 0) ?? 0) / 100;
  const draftProductIds = new Set(editor?.lines.map((item) => item.productId));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <TabPageHeader title="Мои заказы" />
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        >
          {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
          {!orders && !error && <Text style={[styles.muted, regular]}>Загружаем заказы…</Text>}
          {activeOrders?.length === 0 && <Text style={[styles.muted, regular]}>Активных заказов пока нет.</Text>}
          {[...groups.entries()].map(([id, group]) => (
            <View key={id} style={styles.group}>
              <Text style={[styles.cafeteria, regular]}>{cafeteriaNames.get(id) ?? group[0].cafeteriaAddress}</Text>
              {group.map((order) => (
                <Pressable key={order.id} accessibilityRole="button"
                  accessibilityLabel={`Заказ №${order.id}, ${orderStatusLabels[order.status]}`}
                  accessibilityHint="Открыть действия с заказом"
                  onPress={() => setSelectedOrderId(order.id)}
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                >
                  <View style={styles.cardHeader}>
                    <Text style={[styles.title, semibold]}>Заказ №{order.id}</Text>
                    <View style={styles.statusBadge}>
                      <Text style={[styles.status, semibold]}>{orderStatusLabels[order.status]}</Text>
                    </View>
                  </View>
                  <View style={styles.cardBody}>
                    <View style={styles.items}>
                      {order.items.map((item, index) => (
                        <View key={item.id} style={styles.itemRow}>
                          <Text style={[styles.itemNumber, regular]}>{index + 1}.</Text>
                          <Text style={[styles.line, styles.itemText, regular]}>{item.productName} {item.count}шт.</Text>
                        </View>
                      ))}
                    </View>
                    <Text style={[styles.cardTotal, semibold]}>{formatRubles(order.totalPrice)}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ))}
        </ScrollView>


      </View>
      <Modal visible={!!selectedOrder && !editor} transparent animationType="fade"
        onRequestClose={() => setSelectedOrderId(undefined)}>
        {selectedOrder && <View style={styles.actionOverlay}>
          <View style={styles.actionPanel}>
            <Text style={[styles.title, semibold]}>Заказ №{selectedOrder.id}</Text>
            <Text style={[styles.muted, regular]}>{orderStatusLabels[selectedOrder.status]}</Text>
            {editable(selectedOrder) && <Button title="Изменить" disabled={busy}
              onPress={() => { setSelectedOrderId(undefined); void openEditor(selectedOrder); }} />}
            <Button title="Отменить заказ" disabled={busy} onPress={() => cancelOrder(selectedOrder)} />
            <Button title="Закрыть" onPress={() => setSelectedOrderId(undefined)} />
          </View>
        </View>}
      </Modal>
      <Modal visible={!!editor} animationType="slide" onRequestClose={() => { if (!busy) setEditor(undefined); }}>
        {editor && <SafeAreaView style={styles.root}>
          <ScrollView contentContainerStyle={styles.editor}>
            <Text style={styles.heading}>Заказ №{editor.orderId}</Text>
            {editor.lines.map((item) => <View key={item.productId} style={styles.row}>
              <Text style={styles.line}>{item.productName}</Text>
              <Button title="−" disabled={busy} onPress={() => setEditor({ ...editor,
                lines: editor.lines.flatMap((line) => line.productId !== item.productId ? [line]
                  : line.count > 1 ? [{ ...line, count: line.count - 1 }] : []),
              })} />
              <Text>{item.count}</Text>
              <Button title="+" disabled={busy} onPress={() => setEditor({ ...editor,
                lines: editor.lines.map((line) => line.productId === item.productId ? { ...line, count: line.count + 1 } : line),
              })} />
            </View>)}
            <Text style={styles.total}>Итого {money(draftTotal)}</Text>
            <Button title="Сохранить" onPress={() => void saveOrder()} disabled={busy || editor.lines.length === 0} />
            <Button title="Закрыть" onPress={() => setEditor(undefined)} disabled={busy} />
            <Text style={styles.title}>Добавить из меню</Text>
            {editor.menu.filter((item) => item.availableCount > 0 && !draftProductIds.has(item.productId)).map((item) =>
              <View key={item.id} style={styles.row}>
                <Text style={styles.line}>{item.title} · {money(item.price)}</Text>
                <Button title="Добавить" disabled={busy} onPress={() => setEditor({ ...editor,
                  lines: [...editor.lines, { productId: item.productId, productName: item.title, pricePerUnit: item.price, count: 1 }],
                })} />
              </View>)}
          </ScrollView>
        </SafeAreaView>}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f9f9f9' },
  screen: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 430 },
  list: { ...TabCardInsets, paddingBottom: 90 },
  regular: { fontFamily: 'Inter_400Regular' },
  semibold: { fontFamily: 'Inter_600SemiBold', fontWeight: 'normal' },
  heading: { fontSize: 24, lineHeight: 29, color: '#000', marginBottom: 42 },
  group: { gap: 16, marginBottom: 20 },
  cafeteria: { ...CafeteriaTitle, marginBottom: 4 },
  card: {
    paddingTop: 18, paddingBottom: 16, paddingHorizontal: 14,
    borderRadius: 16, backgroundColor: '#fff', gap: 13, ...Shadows.card,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6, paddingLeft: 4 },
  title: { flexShrink: 1, color: '#000', fontSize: 18, lineHeight: 22, fontWeight: '600' },
  statusBadge: { minHeight: 20, justifyContent: 'center', borderRadius: 10, backgroundColor: '#ff4a4c', paddingHorizontal: 8, paddingVertical: 2 },
  status: { color: '#fff', fontSize: 11, lineHeight: 14, fontWeight: '600' },
  cardBody: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  items: { flex: 1, gap: 9 },
  itemRow: { flexDirection: 'row', gap: 7 },
  itemNumber: { minWidth: 15, color: '#808080', fontSize: 16, lineHeight: 21 },
  itemText: { color: '#808080', fontSize: 16, lineHeight: 21 },
  cardTotal: { alignSelf: 'flex-end', color: '#000', fontSize: 18, lineHeight: 21, fontWeight: '600' },
  pressed: { opacity: 0.8 },
  actionOverlay: { flex: 1, justifyContent: 'center', padding: 28, backgroundColor: '#0006' },
  actionPanel: { padding: 20, gap: 12, backgroundColor: '#fff', borderRadius: 16 },
  editor: { padding: 20, gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  line: { flex: 1 },
  muted: { color: '#555', fontSize: 16 },
  error: { color: '#9e2727', marginBottom: 12 },
  total: { alignSelf: 'flex-end', fontSize: 18, fontWeight: '700', color: '#171717' },
  button: { backgroundColor: '#f2e7e6', padding: 9, borderRadius: 10 },
  buttonText: { color: '#922221', fontWeight: '600' },
  disabled: { opacity: 0.45 },
});
