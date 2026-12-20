import { AeroRefresh } from '@/components/aero-refresh';
import { AeroPopover, AeroScrim } from '@/components/aero-popover';
import { AeroEmpty, AeroLoading } from '@/components/aero-feedback';
import { AeroBadge } from '@/components/aero-badge';
import { AeroGlass } from '@/components/aero-glass';
import { AeroBackdrop } from '@/components/aero-backdrop';
import { Inter_400Regular, Inter_600SemiBold, useFonts } from '@expo-google-fonts/inter';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getBufets } from '@/api/bufets';

import { ApiError } from '@/api/client';
import { getMenuPositions } from '@/api/menu';
import { clientOrders, isPastOrder, money, orderStatusLabels, type ClientOrder, type OrderItemInput } from '@/api/orders';
import { TabPageHeader } from '@/components/tab-page-header';
import type { Product } from '@/components/product-card';
import { UiButton } from '@/components/ui-button';
import { Aero, CafeteriaTitle, Shadows, TabCardInsets } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';

type DraftLine = OrderItemInput & { productName: string; pricePerUnit: number };
type Editor = { orderId: number; cafeteriaId: number; lines: DraftLine[]; menu: Product[] };

function editable(order: ClientOrder) {
  return order.status === 'NOT_PAID' || (order.status === 'PAID' && order.paymentBypassed);
}

export default function OrdersScreen() {
  const tabBarInset = useTabBarInset();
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
      <AeroBackdrop />
      <TabPageHeader title="Мои заказы" icon="receipt-outline" />
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={[TabCardInsets, { paddingBottom: tabBarInset + 18 }]}
          refreshControl={<AeroRefresh refreshing={refreshing} onRefresh={refresh} />}
        >
          {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
          {!orders && !error && <AeroLoading label="Загрузка заказов" />}
          {activeOrders?.length === 0 && <AeroEmpty label="Активных заказов пока нет" icon="receipt-outline" />}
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
                  <AeroGlass />
                  <View style={styles.cardHeader}>
                    <Text style={[styles.title, semibold]}>Заказ №{order.id}</Text>
                    <AeroBadge label={orderStatusLabels[order.status]} tone={orderTones[order.status]} />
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
          <AeroScrim />
          <View style={styles.actionPanel}>
            <AeroPopover radius={16} />
            <Text style={[styles.title, semibold]}>Заказ №{selectedOrder.id}</Text>
            <Text style={[styles.muted, regular]}>{orderStatusLabels[selectedOrder.status]}</Text>
            {editable(selectedOrder) && <UiButton variant="light" title="Изменить" disabled={busy}
              onPress={() => { setSelectedOrderId(undefined); void openEditor(selectedOrder); }} />}
            <UiButton variant="soft" title="Отменить заказ" disabled={busy} onPress={() => cancelOrder(selectedOrder)} />
            <UiButton variant="light" title="Закрыть" onPress={() => setSelectedOrderId(undefined)} />
          </View>
        </View>}
      </Modal>
      <Modal visible={!!editor} animationType="slide" onRequestClose={() => { if (!busy) setEditor(undefined); }}>
        {editor && <SafeAreaView style={styles.root}>
          <AeroBackdrop />
          <ScrollView contentContainerStyle={styles.editor}>
            <Text style={styles.heading}>Заказ №{editor.orderId}</Text>
            {editor.lines.map((item) => <View key={item.productId} style={styles.row}>
              <Text style={styles.line}>{item.productName}</Text>
              <UiButton variant="soft" title="−" disabled={busy} onPress={() => setEditor({ ...editor,
                lines: editor.lines.flatMap((line) => line.productId !== item.productId ? [line]
                  : line.count > 1 ? [{ ...line, count: line.count - 1 }] : []),
              })} />
              <Text>{item.count}</Text>
              <UiButton variant="soft" title="+" disabled={busy} onPress={() => setEditor({ ...editor,
                lines: editor.lines.map((line) => line.productId === item.productId ? { ...line, count: line.count + 1 } : line),
              })} />
            </View>)}
            <Text style={styles.total}>Итого {money(draftTotal)}</Text>
            <UiButton title="Сохранить" onPress={() => void saveOrder()} disabled={busy || editor.lines.length === 0} />
            <UiButton variant="light" title="Закрыть" onPress={() => setEditor(undefined)} disabled={busy} />
            <Text style={styles.title}>Добавить из меню</Text>
            {editor.menu.filter((item) => item.availableCount > 0 && !draftProductIds.has(item.productId)).map((item) =>
              <View key={item.id} style={styles.row}>
                <Text style={styles.line}>{item.title} · {money(item.price)}</Text>
                <UiButton variant="soft" title="Добавить" disabled={busy} onPress={() => setEditor({ ...editor,
                  lines: [...editor.lines, { productId: item.productId, productName: item.title, pricePerUnit: item.price, count: 1 }],
                })} />
              </View>)}
          </ScrollView>
        </SafeAreaView>}
      </Modal>
    </SafeAreaView>
  );
}

const orderTones = {
  NOT_PAID: 'amber', PAID: 'blue', ACCEPTED: 'amber', READY: 'green', DONE: 'green', CANCELLED: 'red',
} as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  screen: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 430 },
  regular: { fontFamily: 'Inter_400Regular' },
  semibold: { fontFamily: 'Inter_600SemiBold', fontWeight: 'normal' },
  heading: { fontSize: 24, lineHeight: 29, color: Aero.ink, marginBottom: 42 },
  group: { gap: 16, marginBottom: 20 },
  cafeteria: { ...CafeteriaTitle, marginBottom: 4 },
  card: {
    paddingTop: 18, paddingBottom: 16, paddingHorizontal: 14,
    borderRadius: 16, backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, gap: 13, ...Shadows.card,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6, paddingLeft: 4 },
  title: { flexShrink: 1, color: Aero.ink, fontSize: 18, lineHeight: 22, fontWeight: '600' },
  cardBody: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  items: { flex: 1, gap: 9 },
  itemRow: { flexDirection: 'row', gap: 7 },
  itemNumber: { minWidth: 15, color: '#808080', fontSize: 16, lineHeight: 21 },
  itemText: { color: '#808080', fontSize: 16, lineHeight: 21 },
  cardTotal: { alignSelf: 'flex-end', color: Aero.ink, fontSize: 18, lineHeight: 21, fontWeight: '600' },
  pressed: { opacity: 0.8 },
  actionOverlay: { flex: 1, justifyContent: 'center', padding: 28 },
  actionPanel: { padding: 20, gap: 12, backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, borderRadius: 16 },
  editor: { padding: 20, gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  line: { flex: 1 },
  muted: { color: '#555', fontSize: 16 },
  error: { color: '#9e2727', marginBottom: 12 },
  total: { alignSelf: 'flex-end', fontSize: 18, fontWeight: '700', color: '#171717' },
});
