import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, Modal, Pressable, RefreshControl,
  ScrollView, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfile } from '@/api/auth';
import { getCategories } from '@/api/categories';
import { money } from '@/api/orders';
import {
  sellerApi, type CatalogProduct, type OrderAction, type OrderStatus,
  type SellerCafeteria, type SellerOrder, type SellerPosition,
} from '@/api/seller';
import { Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

const queues = [
  { status: 'PAID', label: 'Новые', title: 'Новые заказы', action: 'accept', button: 'Принять' },
  { status: 'ACCEPTED', label: 'В работе', title: 'Готовятся', action: 'ready', button: 'Готов к выдаче' },
  { status: 'READY', label: 'Готовы', title: 'Готовы к выдаче', action: 'hand-over', button: 'Выдано' },
] as const;

type Queue = typeof queues[number];
type Category = Awaited<ReturnType<typeof getCategories>>[number];
type Editor = { positionId?: number; version?: number; product?: CatalogProduct; count: string; price: string };
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });

function Button({ title, onPress, disabled, tone = 'black' }: {
  title: string; onPress: () => void; disabled?: boolean; tone?: 'black' | 'light' | 'accent';
}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={[styles.button, tone === 'light' && styles.buttonLight, tone === 'accent' && styles.buttonAccent, disabled && styles.disabled]}>
      <Text style={[styles.buttonText, tone === 'light' && styles.darkText]}>{title}</Text>
    </Pressable>
  );
}

export default function SellerRoute() {
  const { accessToken, role, restoring, logout } = useAuth();
  if (restoring) return null;
  if (!accessToken) return <Redirect href="/auth" />;
  if (role !== 'SELLER') return <Redirect href="/(tabs)/home" />;
  return <SellerWorkspace token={accessToken} onLogout={logout} />;
}

function SellerWorkspace({ token, onLogout }: { token: string; onLogout: () => void }) {
  const { width } = useWindowDimensions();
  const welcomeScale = Math.min(width / 298, 1.45);
  const [sellerName, setSellerName] = useState<string>();
  const [cafeteria, setCafeteria] = useState<SellerCafeteria>();
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [positions, setPositions] = useState<SellerPosition[]>([]);
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [section, setSection] = useState<'orders' | 'menu' | 'history'>('orders');
  const [shiftOpen, setShiftOpen] = useState(false);
  const [selectedCafeteria, setSelectedCafeteria] = useState<number>();
  const [showCafeterias, setShowCafeterias] = useState(false);
  const [historyDate, setHistoryDate] = useState(moscowToday);
  const [status, setStatus] = useState<OrderStatus>('PAID');
  const [category, setCategory] = useState<Category['id']>();
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<Editor>();
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    Promise.all([sellerApi.cafeteria(token), sellerApi.orders(token)]).then(([place, data]) => {
      if (!current) return;
      setCafeteria(place);
      setOrders(data);
      setError('');
    }).catch(() => {
      if (current) setError('Не удалось загрузить буфет и заказы. Проверь назначение продавца и соединение.');
    });
    return () => { current = false; };
  }, [token]);

  useEffect(() => {
    if (shiftOpen) return;
    const controller = new AbortController();
    getProfile(token, controller.signal).then((profile) => {
      if (!controller.signal.aborted) setSellerName(profile.name ?? profile.preferred_username);
    }).catch(() => undefined);
    return () => controller.abort();
  }, [shiftOpen, token]);

  const cafeteriaId = cafeteria?.id;
  useEffect(() => {
    if (section !== 'menu' || !cafeteriaId) return;
    let current = true;
    Promise.all([sellerApi.menu(token, cafeteriaId), getCategories(), sellerApi.catalog(token)])
      .then(([menu, groups, products]) => {
        if (!current) return;
        setPositions(menu);
        setCategories(groups);
        setCatalog(products);
      }).catch(() => { if (current) setError('Не удалось загрузить меню и каталог.'); });
    return () => { current = false; };
  }, [cafeteriaId, section, token]);

  const activeQueue = queues.find((queue) => queue.status === status) ?? queues[0];
  const shownOrders = orders.filter((order) => order.status === activeQueue.status);
  const catalogById = new Map(catalog.map((product) => [product.id, product]));
  const categoryName = categories.find((group) => group.id === category)?.name;
  const shownPositions = positions.filter((position) =>
    (!categoryName || catalogById.get(position.product.id)?.categoryTitle === categoryName)
    && position.product.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const menuProductIds = new Set(positions.map((position) => position.product.id));
  const addable = catalog.filter((product) => !menuProductIds.has(product.id));

  async function refresh() {
    setRefreshing(true);
    setError('');
    try {
      const place = await sellerApi.cafeteria(token);
      setCafeteria(place);
      if (section !== 'menu') setOrders(await sellerApi.orders(token));
      else {
        const [menu, groups, products] = await Promise.all([
          sellerApi.menu(token, place.id), getCategories(), sellerApi.catalog(token),
        ]);
        setPositions(menu);
        setCategories(groups);
        setCatalog(products);
      }
    } catch {
      setError('Не удалось обновить данные буфета.');
    } finally {
      setRefreshing(false);
    }
  }

  async function mutate(operation: () => Promise<void>, reload: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await operation();
    } catch {
      const message = 'Сервер отклонил изменение. Проверь текущие данные и попробуй снова.';
      if (editor) Alert.alert('Позиция меню', message);
      else setError(message);
      setBusy(false);
      return;
    }
    try {
      await reload();
    } catch {
      setError('Изменение сохранено. Потяни экран вниз, чтобы обновить данные.');
    } finally {
      setBusy(false);
    }
  }

  async function reloadMenu() {
    if (cafeteriaId) setPositions(await sellerApi.menu(token, cafeteriaId));
  }

  function orderAction(order: SellerOrder, action: OrderAction) {
    const run = () => mutate(
      () => sellerApi.orderAction(token, order.id, action),
      async () => { setOrders(await sellerApi.orders(token)); },
    );
    if (action === 'cancel') {
      Alert.alert('Отменить заказ?', `Заказ №${order.id}`, [
        { text: 'Назад', style: 'cancel' },
        { text: 'Отменить заказ', style: 'destructive', onPress: run },
      ]);
    } else {
      void run();
    }
  }

  function savePosition() {
    if (!editor?.product) return;
    const availableCount = Number(editor.count);
    const priceText = editor.price.trim().replace(',', '.');
    const pricePerUnit = Number(priceText);
    if (!/^\d+$/.test(editor.count.trim()) || availableCount > 2147483647
      || !/^\d{1,15}(\.\d{1,2})?$/.test(priceText) || pricePerUnit <= 0) {
      Alert.alert('Проверь данные', 'Укажи целый неотрицательный остаток и цену больше нуля с максимум двумя знаками после запятой.');
      return;
    }
    const positionId = editor.positionId;
    const productId = editor.product.id;
    const values = { availableCount, pricePerUnit };
    void mutate(async () => {
      if (positionId && editor.version !== undefined) {
        await sellerApi.updatePosition(token, positionId, { ...values, expectedVersion: editor.version });
      } else {
        await sellerApi.createPosition(token, productId, values);
      }
      setEditor(undefined);
    }, reloadMenu);
  }

  async function openShift() {
    if (!cafeteria || selectedCafeteria !== cafeteria.id || busy) return;
    setBusy(true);
    setError('');
    try {
      await sellerApi.switchStatus(token, true);
      setCafeteria({ ...cafeteria, active: true });
      setSection('orders');
      setShiftOpen(true);
      try {
        setOrders(await sellerApi.orders(token));
      } catch {
        setError('Смена открыта. Потяни экран вниз, чтобы обновить заказы.');
      }
    } catch {
      setError('Не удалось открыть смену. Проверь соединение и попробуй снова.');
    } finally {
      setBusy(false);
    }
  }

  if (!shiftOpen) {
    const hasSelection = cafeteria !== undefined && selectedCafeteria === cafeteria.id;
    const canOpenShift = hasSelection && !busy;
    const controlHeight = 40 * welcomeScale;

    return (
      <SafeAreaView style={styles.root}>
        <View style={[styles.welcome, { paddingTop: 14 * welcomeScale }]}>
          <Text accessibilityRole="header" style={[styles.welcomeTitle, {
            fontSize: 18 * welcomeScale, lineHeight: 20 * welcomeScale, marginBottom: 66 * welcomeScale,
          }]}>
            {sellerName ? `Добро пожаловать,\n${sellerName}` : 'Добро пожаловать'}
          </Text>

          <View style={[styles.welcomeDropdown, { marginLeft: 29 * welcomeScale, marginRight: 13 * welcomeScale }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hasSelection ? `Буфет: ${cafeteria.title}` : 'Выберите буфет'}
              accessibilityState={{ expanded: showCafeterias, disabled: !cafeteria || busy }}
              disabled={!cafeteria || busy}
              onPress={() => setShowCafeterias((open) => !open)}
              style={[styles.welcomeSelector, { minHeight: controlHeight, borderRadius: 9 * welcomeScale }]}
            >
              <Text style={[styles.welcomePlaceholder, { fontSize: 11 * welcomeScale },
                hasSelection && styles.welcomeSelectedText]}>
                {hasSelection ? cafeteria.title : 'Выберите буфет'}
              </Text>
              <Ionicons name={showCafeterias ? 'arrow-up' : 'arrow-down'} size={13 * welcomeScale} color="#737373" />
            </Pressable>
            {showCafeterias && cafeteria && (
              <View accessibilityRole="menu" style={styles.welcomeDropdownList}>
                <Pressable
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: hasSelection }}
                  onPress={() => {
                    setSelectedCafeteria(cafeteria.id);
                    setShowCafeterias(false);
                  }}
                  style={({ pressed }) => [styles.welcomeDropdownOption, (pressed || hasSelection) && styles.welcomeDropdownSelected]}
                >
                  <Text style={styles.place}>{cafeteria.title}</Text>
                  {hasSelection && <Ionicons name="checkmark" size={20} color="#e00000" />}
                </Pressable>
              </View>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canOpenShift, busy }}
            disabled={!canOpenShift}
            onPress={() => void openShift()}
            style={({ pressed }) => [styles.welcomeAction, {
              marginTop: 31 * welcomeScale, minHeight: 39 * welcomeScale, borderRadius: 12 * welcomeScale,
              marginLeft: 29 * welcomeScale, marginRight: 13 * welcomeScale,
            }, pressed && styles.disabled]}
          >
            <Text style={[styles.welcomeActionText, { fontSize: 14 * welcomeScale }]}>
              {busy ? 'Открываем…' : 'Начать смену'}
            </Text>
          </Pressable>
          {!cafeteria && !error && <ActivityIndicator style={styles.welcomeFeedback} color="#f00000" />}
          {!!error && <Text accessibilityRole="alert" style={[styles.error, styles.welcomeFeedback]}>{error}</Text>}
          {error && !cafeteria && (
            <Button title="Повторить" tone="light" onPress={() => void refresh()} disabled={refreshing} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const issued = orders.filter((order) => order.status === 'DONE' && order.pickupTime?.slice(0, 10) === historyDate)
    .sort((left, right) => (right.pickupTime ?? '').localeCompare(left.pickupTime ?? ''));
  const dayTotal = issued.reduce((sum, order) => sum + totalInKopecks(order), 0) / 100;

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        {section !== 'orders' && <Pressable accessibilityRole="button" accessibilityLabel="К заказам" onPress={() => setSection('orders')}>
          <Ionicons name="arrow-back" size={24} color="#151515" />
        </Pressable>}
        <Text style={section !== 'orders' ? styles.heading : styles.place} numberOfLines={1}>
          {section === 'history' ? 'История выдач' : section === 'menu' ? 'Управление меню' : cafeteria?.title ?? 'Буфет'}
        </Text>
        <Pressable accessibilityLabel="Выйти" onPress={onLogout} hitSlop={8}>
          <Ionicons name="log-out-outline" size={23} color="#151515" />
        </Pressable>
      </View>
      {section === 'orders' && cafeteria && (
        <LinearGradient
          colors={cafeteria.active ? ['#0bc82c', '#0ba900', '#0bb400'] : ['#666c70', '#53585b']}
          locations={cafeteria.active ? [0, 0.54, 1] : undefined}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.accepting}
        >
          {cafeteria.active && <View pointerEvents="none" style={styles.acceptingHighlight} />}
          <Text style={styles.acceptingText}>Приём заказов</Text>
          <Switch accessibilityLabel="Приём заказов" value={cafeteria.active} disabled={busy}
            trackColor={{ true: '#176d26', false: '#41474a' }} thumbColor="#fff"
            onValueChange={(active) => void mutate(
              () => sellerApi.switchStatus(token, active),
              async () => { setCafeteria(await sellerApi.cafeteria(token)); },
            )} />
        </LinearGradient>
      )}
      {section === 'orders' ? (
        <View style={styles.tabs}>
          {queues.map((queue) => {
            const count = orders.filter((order) => order.status === queue.status).length;
            return <Button key={queue.status} title={`${queue.label} · ${count}`}
              tone={status === queue.status ? 'black' : 'light'} onPress={() => setStatus(queue.status)} />;
          })}
        </View>
      ) : section === 'menu' && (
        <View style={styles.filters}>
          <Text style={styles.place}>{cafeteria?.title}</Text>
          <TextInput style={styles.input} placeholder="Поиск" placeholderTextColor="#686868"
            accessibilityLabel="Поиск в меню" value={query} onChangeText={setQuery} />
          <Text style={styles.heading}>Категории</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Button title="Все" tone={category === undefined ? 'black' : 'light'} onPress={() => setCategory(undefined)} />
            {categories.map((group) => <Button key={group.id} title={group.name}
              tone={group.id === category ? 'black' : 'light'} onPress={() => setCategory(group.id)} />)}
          </ScrollView>
        </View>
      )}
      <ScrollView style={styles.content} contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!cafeteria && !error && <ActivityIndicator color="#ff4a4c" />}
        {section === 'orders' && cafeteria && <>
          <Text style={styles.heading}>{activeQueue.title}</Text>
          {shownOrders.length === 0 && <Text style={styles.muted}>Заказов в этой очереди пока нет.</Text>}
          {shownOrders.map((order) => <OrderCard key={order.id} order={order} queue={activeQueue} busy={busy} onAction={orderAction} />)}
        </>}
        {section === 'history' && <>
          <View style={styles.historyDate}>
            <Pressable accessibilityRole="button" accessibilityLabel="Предыдущий день" hitSlop={8}
              onPress={() => setHistoryDate(moveDay(historyDate, -1))}>
              <Ionicons name="chevron-back" size={24} color="#151515" />
            </Pressable>
            <Text style={styles.cardTitle}>{displayDay(historyDate)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Следующий день" hitSlop={8}
              disabled={historyDate >= moscowToday()} onPress={() => setHistoryDate(moveDay(historyDate, 1))}>
              <Ionicons name="chevron-forward" size={24} color={historyDate >= moscowToday() ? '#a0a0a0' : '#151515'} />
            </Pressable>
          </View>
          <View style={styles.card}>
            <Text style={styles.muted}>Чек за день · выдано заказов: {issued.length}</Text>
            <Text style={styles.heading}>{money(dayTotal)}</Text>
          </View>
          {issued.length === 0 && <Text style={styles.muted}>В этот день выдач не было.</Text>}
          {issued.map((order) => <View key={order.id} style={styles.card}>
            <Text style={styles.cardTitle}>Заказ №{order.id}</Text>
            <Text style={styles.muted}>Выдан {displayDay(historyDate)} в {order.pickupTime?.slice(11, 16)}</Text>
            {!!order.clientName && <Text style={styles.muted}>{order.clientName}</Text>}
            {order.items.map((item) => <Text key={item.id} style={styles.muted}>{item.productName} · {item.count} шт.</Text>)}
            <Text style={styles.orderPrice}>{money(totalInKopecks(order) / 100)}</Text>
          </View>)}
        </>}
        {section === 'menu' && <>
          {shownPositions.length === 0 && <Text style={styles.muted}>Позиции не найдены.</Text>}
          {shownPositions.map((position) => <View key={position.id} style={[styles.card, styles.position]}>
            {position.product.pictureUrl
              ? <Image source={{ uri: position.product.pictureUrl }} style={styles.picture} />
              : <View style={styles.picture}><Ionicons name="restaurant-outline" size={24} color="#787878" /></View>}
            <View style={styles.positionBody}>
              <Text style={styles.cardTitle}>{position.product.name}</Text>
              <Text style={styles.price}>{rubles.format(position.pricePerUnit)}</Text>
              <View style={styles.row}>
                <Pressable accessibilityLabel="Уменьшить остаток" disabled={busy || position.availableCount === 0}
                  onPress={() => void mutate(
                    () => sellerApi.updatePosition(token, position.id, { availableCount: position.availableCount - 1, expectedVersion: position.version }), reloadMenu,
                  )}><Ionicons name="remove-circle-outline" size={26} color="#222" /></Pressable>
                <Text style={styles.darkText}>{position.availableCount}</Text>
                <Pressable accessibilityLabel="Увеличить остаток" disabled={busy}
                  onPress={() => void mutate(
                    () => sellerApi.updatePosition(token, position.id, { availableCount: position.availableCount + 1, expectedVersion: position.version }), reloadMenu,
                  )}><Ionicons name="add-circle-outline" size={26} color="#222" /></Pressable>
                <View style={styles.spacer} />
                <Pressable accessibilityLabel="Изменить позицию" disabled={busy}
                  onPress={() => setEditor({ positionId: position.id, version: position.version, product: position.product, count: String(position.availableCount), price: String(position.pricePerUnit) })}>
                  <Ionicons name="create-outline" size={22} color="#222" />
                </Pressable>
                <Pressable accessibilityLabel="Удалить позицию" disabled={busy}
                  onPress={() => Alert.alert('Удалить позицию?', position.product.name, [
                    { text: 'Назад', style: 'cancel' },
                    { text: 'Удалить', style: 'destructive', onPress: () => void mutate(
                      () => sellerApi.deletePosition(token, position.id), reloadMenu,
                    ) },
                  ])}><Ionicons name="trash-outline" size={22} color="#ac2827" /></Pressable>
              </View>
            </View>
          </View>)}
        </>}
      </ScrollView>
      {section !== 'history' && <View style={styles.footer}>
        {section === 'orders' ? <>
          <Button title="История заказов" tone="light" onPress={() => {
            setHistoryDate(moscowToday());
            setError('');
            setSection('history');
            void sellerApi.orders(token).then(setOrders).catch(() => setError('Не удалось обновить историю.'));
          }} />
          <Button title="Управление меню" tone="accent" disabled={!cafeteria} onPress={() => { setError(''); setSection('menu'); }} />
        </> : <Button title="+ Добавить позицию" tone="accent" disabled={busy} onPress={() => setEditor({ count: '0', price: '' })} />}
      </View>}
      <Modal visible={!!editor} animationType="slide" transparent onRequestClose={() => { if (!busy) setEditor(undefined); }}>
        {editor && <SafeAreaView style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.heading}>{editor.positionId ? 'Изменить позицию' : 'Добавить позицию'}</Text>
            {editor.product
              ? <Text style={styles.cardTitle}>{editor.product.name}</Text>
              : <ScrollView style={styles.productPicker} keyboardShouldPersistTaps="handled">
                {addable.length === 0 && <Text style={styles.muted}>Свободных товаров в каталоге нет.</Text>}
                {addable.map((product) => <Pressable key={product.id} style={styles.pick}
                  onPress={() => setEditor({ ...editor, product })}><Text style={styles.darkText}>{product.name}</Text></Pressable>)}
              </ScrollView>}
            <TextInput accessibilityLabel="Цена" placeholder="Цена, ₽" keyboardType="decimal-pad" style={styles.input}
              value={editor.price} editable={!busy} onChangeText={(price) => setEditor({ ...editor, price })} />
            <TextInput accessibilityLabel="Остаток" placeholder="Остаток" keyboardType="number-pad" style={styles.input}
              value={editor.count} editable={!busy} onChangeText={(count) => setEditor({ ...editor, count })} />
            <Button title="Сохранить" tone="accent" disabled={busy || !editor.product} onPress={savePosition} />
            <Button title="Закрыть" tone="light" disabled={busy} onPress={() => setEditor(undefined)} />
          </View>
        </SafeAreaView>}
      </Modal>
    </SafeAreaView>
  );
}

function moscowToday() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

function moveDay(day: string, delta: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function displayDay(day: string) {
  return day.split('-').reverse().join('.');
}

function totalInKopecks(order: SellerOrder) {
  return order.items.reduce((sum, item) => sum + Math.round(item.totalPrice * 100), 0);
}

function OrderCard({ order, queue, busy, onAction }: {
  order: SellerOrder; queue: Queue; busy: boolean; onAction: (order: SellerOrder, action: OrderAction) => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Заказ №{order.id}</Text>
      {!!order.clientName && <Text style={styles.muted}>{order.clientName}</Text>}
      {order.items.map((item) => <Text key={item.id} style={styles.muted}>{item.productName} · {item.count} шт.</Text>)}
      <Text style={styles.orderPrice}>{rubles.format(order.items.reduce((sum, item) => sum + item.totalPrice, 0))}</Text>
      <View style={styles.actions}>
        <View style={styles.spacer}><Button title={queue.button} disabled={busy} onPress={() => onAction(order, queue.action)} /></View>
        {queue.status !== 'READY' && <View style={styles.spacer}>
          <Button title={queue.status === 'PAID' ? 'Отклонить' : 'Отменить'} tone="light" disabled={busy}
            onPress={() => onAction(order, 'cancel')} />
        </View>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 18 },
  place: { flexShrink: 1, fontSize: 16, fontWeight: '600', color: '#151515' },
  heading: { flexShrink: 1, fontSize: 22, fontWeight: '700', color: '#151515' },
  accepting: { marginHorizontal: 16, borderRadius: 12, minHeight: 50, paddingHorizontal: 22,
    overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  welcome: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 520, justifyContent: 'center' },
  welcomeTitle: { textAlign: 'center', fontWeight: '400', color: '#000' },
  welcomeDropdown: { position: 'relative', zIndex: 3 },
  welcomeSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 8, paddingHorizontal: 14, backgroundColor: '#f0f0f0' },
  welcomePlaceholder: { flexShrink: 1, color: '#767676' },
  welcomeSelectedText: { color: '#151515' },
  welcomeDropdownList: { position: 'absolute', top: '100%', left: 0, right: 0,
    zIndex: 4, backgroundColor: '#fff', borderRadius: 12, padding: 5,
    borderWidth: 1, borderColor: '#e8e8e8',
    ...Shadows.popover },
  welcomeDropdownOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 12, paddingHorizontal: 14, minHeight: 46, borderRadius: 8 },
  welcomeDropdownSelected: { backgroundColor: '#f5f5f5' },
  welcomeAction: { backgroundColor: '#f00000', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  welcomeActionText: { color: '#fff', fontWeight: '700', textAlign: 'center' },
  welcomeFeedback: { marginTop: 10, textAlign: 'center' },
  historyDate: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10 },
  acceptingText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  acceptingHighlight: {
    position: 'absolute', right: -15, top: -13, width: 43, height: 80,
    backgroundColor: 'rgba(27, 249, 118, 0.25)', transform: [{ skewX: '-27deg' }],
  },
  tabs: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, padding: 14, borderBottomWidth: 3, borderBottomColor: '#ff4a4c' },
  filters: { paddingHorizontal: 16, paddingBottom: 12, gap: 12, borderBottomWidth: 3, borderBottomColor: '#ff4a4c' },
  chips: { gap: 8 },
  content: { flex: 1, backgroundColor: '#f9f9f9' },
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 16, gap: 8 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#151515' },
  darkText: { color: '#151515' },
  muted: { color: '#656565', fontSize: 15 },
  error: { color: '#a12626' },
  price: { color: '#151515', fontSize: 18, fontWeight: '700' },
  orderPrice: { color: '#151515', fontSize: 21, fontWeight: '700', alignSelf: 'flex-end' },
  actions: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  spacer: { flex: 1 },
  position: { flexDirection: 'row', gap: 12 },
  positionBody: { flex: 1, gap: 8 },
  picture: { width: '29%', minHeight: 94, borderRadius: 12, backgroundColor: '#f1f1f1', justifyContent: 'center', alignItems: 'center' },
  button: { minHeight: 40, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 12, backgroundColor: '#151515', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  buttonAccent: { backgroundColor: '#e6373b', minHeight: 54 },
  buttonLight: { backgroundColor: '#f1f1f1' },
  disabled: { opacity: 0.45 },
  input: { padding: 12, borderRadius: 12, backgroundColor: '#f1f1f1', color: '#151515' },
  footer: { padding: 14, backgroundColor: '#fff', gap: 8 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0006' },
  sheet: { gap: 12, padding: 20, backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  productPicker: { maxHeight: 220 },
  pick: { paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
});
