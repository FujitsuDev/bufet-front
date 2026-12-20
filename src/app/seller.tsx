import { AeroSwitch } from '@/components/aero-switch';
import { AeroInput } from '@/components/aero-input';
import { AeroRefresh } from '@/components/aero-refresh';
import { AeroHeaderSurface } from '@/components/aero-header-surface';
import { AeroPopover, AeroScrim } from '@/components/aero-popover';
import { AeroIconButton } from '@/components/aero-icon-button';
import { AeroEmpty, AeroLoading } from '@/components/aero-feedback';
import { AeroOrb } from '@/components/aero-orb';
import { AeroMist } from '@/components/aero-mist';
import { AeroGlass } from '@/components/aero-glass';
import { AeroGloss } from '@/components/aero-gloss';
import { AeroBackdrop } from '@/components/aero-backdrop';
import { Ionicons } from '@expo/vector-icons';
import { BlurTargetView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert, FlatList, Image, Modal, Pressable,
  ScrollView, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { getProfile } from '@/api/auth';
import { getCategories } from '@/api/categories';
import { money } from '@/api/orders';
import {
  sellerApi, type CatalogProduct, type OrderAction, type OrderStatus,
  type SellerCafeteria, type SellerOrder, type SellerPosition,
} from '@/api/seller';
import { UiButton } from '@/components/ui-button';
import { FloatingTabBar } from '@/components/app-tabs';
import { supportsAndroidBlur } from '@/components/glass-background';
import { CategoryChip } from '@/components/top-layout/categories-bar';
import { SearchBar } from '@/components/top-layout/search-bar';
import { Aero, AeroField, Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useCollapsingHeader } from '@/hooks/use-collapsing-header';

const sellerTabs = [
  { id: 'orders', label: 'Заказы', icon: 'receipt-outline' as const },
  { id: 'menu', label: 'Управление меню', caption: 'Меню', icon: 'restaurant-outline' as const },
  { id: 'history', label: 'История заказов', caption: 'История', icon: 'time-outline' as const },
] as const;
const SellerSurface = supportsAndroidBlur ? BlurTargetView : View;

const queues = [
  { status: 'PAID', label: 'Новые', title: 'Новые заказы', action: 'accept', button: 'Принять' },
  { status: 'ACCEPTED', label: 'В работе', title: 'Готовятся', action: 'ready', button: 'Готов к выдаче' },
  { status: 'READY', label: 'Готовы', title: 'Готовы к выдаче', action: 'hand-over', button: 'Выдано' },
] as const;

type Queue = typeof queues[number];
type Category = Awaited<ReturnType<typeof getCategories>>[number];
type Editor = { positionId?: number; version?: number; product?: CatalogProduct; count: string; price: string };
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });

export default function SellerRoute() {
  const { accessToken, role, restoring, logout } = useAuth();
  if (restoring) return null;
  if (!accessToken) return <Redirect href="/auth" />;
  if (role !== 'SELLER') return <Redirect href="/(tabs)/home" />;
  return <SellerWorkspace token={accessToken} onLogout={logout} />;
}

function SellerWorkspace({ token, onLogout }: { token: string; onLogout: () => void }) {
  const tabBarInset = useTabBarInset();
  const blurTarget = useRef<View>(null);
  const [filtersHeight, setFiltersHeight] = useState(0);
  const { hidden, upperHeight, previousY, focused, onScroll } = useCollapsingHeader();
  const filterMotion = useAnimatedStyle(() => ({ transform: [{ translateY: -hidden.get() }] }));
  const { width } = useWindowDimensions();
  const welcomeScale = Math.min(width / 298, 1.45);
  const [sellerName, setSellerName] = useState<string>();
  const [cafeteria, setCafeteria] = useState<SellerCafeteria>();
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [positions, setPositions] = useState<SellerPosition[]>([]);
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [section, setSection] = useState<'orders' | 'menu' | 'history'>('orders');
  const [startsAt, setStartsAt] = useState('09:00');
  const [endsAt, setEndsAt] = useState('18:00');
  const [timePicker, setTimePicker] = useState<'start' | 'end'>();
  const shiftOpen = !!cafeteria?.shift;
  const [selectedCafeteria, setSelectedCafeteria] = useState<number>();
  const [showCafeterias, setShowCafeterias] = useState(false);
  const [historyDate, setHistoryDate] = useState(moscowToday);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [status, setStatus] = useState<OrderStatus>('PAID');
  const [category, setCategory] = useState<Category['id']>();
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<Editor>();
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const sheetOffset = useSharedValue(0);
  const editingProduct = !!editor?.product;
  const closeEditor = () => setEditor(undefined);
  const sheetGesture = Gesture.Pan()
    .enabled(editingProduct && !busy)
    .activeOffsetY(8)
    .failOffsetX([-18, 18])
    .onUpdate(({ translationY }) => sheetOffset.set(Math.max(0, translationY)))
    .onEnd(({ translationY, velocityY }) => {
      if (translationY > 64 || (translationY > 16 && velocityY > 550)) {
        scheduleOnRN(closeEditor);
      } else {
        sheetOffset.set(withTiming(0, { duration: 160 }));
      }
    })
    .onFinalize((_, success) => {
      if (!success) sheetOffset.set(withTiming(0, { duration: 160 }));
    });
  const sheetMotion = useAnimatedStyle(() => ({ transform: [{ translateY: sheetOffset.get() }] }));

  useEffect(() => {
    if (!editor) sheetOffset.set(0);
  }, [editor, sheetOffset]);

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
    const time = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;
    if (!time.test(startsAt) || !time.test(endsAt) || startsAt === endsAt) {
      setError('Укажи разное время начала и конца в формате ЧЧ:ММ.');
      return;
    }
    const today = moscowToday();
    const endDay = endsAt < startsAt ? moveDay(today, 1) : today;
    const start = new Date(`${today}T${startsAt}:00+03:00`);
    const end = new Date(`${endDay}T${endsAt}:00+03:00`);
    if (end.getTime() <= Date.now()) {
      setError('Время окончания смены уже прошло.');
      return;
    }
    setTimePicker(undefined);
    setBusy(true);
    setError('');
    try {
      await sellerApi.openShift(token, start.toISOString(), end.toISOString());
      setCafeteria(await sellerApi.cafeteria(token));
      setSection('orders');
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

  async function finishShift(logout: boolean) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await sellerApi.endShift(token);
      setCafeteria((current) => current && { ...current, shift: null });
      setSection('orders');
      if (logout) await onLogout();
    } catch {
      setError('Не удалось завершить смену. Проверь соединение и попробуй снова.');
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
        <AeroBackdrop vivid tone="mint" />
        <Pressable accessibilityRole="button" accessibilityLabel="Выйти" disabled={busy}
          onPress={() => void finishShift(true)} style={styles.welcomeLogout} hitSlop={8}>
          <Ionicons name="log-out-outline" size={23} color="#151515" />
        </Pressable>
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
              onPress={() => { setTimePicker(undefined); setShowCafeterias((open) => !open); }}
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
                <AeroPopover radius={12} />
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
                  {hasSelection && <Ionicons name="checkmark" size={20} color="#227340" />}
                </Pressable>
              </View>
            )}
          </View>

          <View style={[styles.welcomeTimes, { marginLeft: 29 * welcomeScale, marginRight: 13 * welcomeScale }]}>
            <ShiftTimePicker label="Начало" value={startsAt} expanded={timePicker === 'start'}
              controlHeight={controlHeight} disabled={busy}
              onToggle={() => { setShowCafeterias(false); setTimePicker(timePicker === 'start' ? undefined : 'start'); }}
              onSelect={(value) => { setStartsAt(value); setTimePicker(undefined); }} />
            <ShiftTimePicker label="Конец" value={endsAt} expanded={timePicker === 'end'}
              controlHeight={controlHeight} disabled={busy}
              onToggle={() => { setShowCafeterias(false); setTimePicker(timePicker === 'end' ? undefined : 'end'); }}
              onSelect={(value) => { setEndsAt(value); setTimePicker(undefined); }} />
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
            <AeroGloss finish="lime" />
            <Text style={[styles.welcomeActionText, { fontSize: 14 * welcomeScale }]}>
              {busy ? 'Открываем…' : 'Начать смену'}
            </Text>
          </Pressable>
          {!cafeteria && !error && <AeroLoading style={styles.welcomeFeedback} />}
          {!!error && <Text accessibilityRole="alert" style={[styles.error, styles.welcomeFeedback]}>{error}</Text>}
          {error && !cafeteria && (
            <UiButton title="Повторить" variant="light" onPress={() => void refresh()} disabled={refreshing} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const issued = orders.filter((order) => order.status === 'DONE' && order.pickupTime?.slice(0, 10) === historyDate)
    .sort((left, right) => (right.pickupTime ?? '').localeCompare(left.pickupTime ?? ''));
  const dayTotal = issued.reduce((sum, order) => sum + totalInKopecks(order), 0) / 100;
  const intakeColors = cafeteria?.onBreak
    ? ['#ffda56', '#f4bb23'] as const
    : cafeteria?.active ? ['#0bc82c', '#0ba900'] as const : ['#ee4648', '#c92030'] as const;
  const intakeTrack = cafeteria?.onBreak ? '#916500' : cafeteria?.active ? '#176d26' : '#861926';

  return (
    <View style={styles.root}>
      <AeroBackdrop tone="mint" />
      <SellerSurface ref={blurTarget} style={styles.root}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <View style={styles.header}>
        <AeroHeaderSurface tone="mint" />
        <View style={styles.headerTitle}>
          <AeroOrb icon={section === 'history' ? 'time-outline' : section === 'menu' ? 'restaurant-outline' : 'receipt-outline'} size={34} />
          <Text style={section !== 'orders' ? styles.heading : styles.place} numberOfLines={1}>
          {section === 'history' ? 'История выдач' : section === 'menu' ? 'Управление меню' : cafeteria?.title ?? 'Буфет'}
          </Text>
        </View>
        <Pressable accessibilityLabel="Выйти" disabled={busy} onPress={() => void finishShift(true)} hitSlop={8}>
          <Ionicons name="log-out-outline" size={23} color="#151515" />
        </Pressable>
      </View>
      {section === 'orders' && cafeteria && (<>
        <LinearGradient
          colors={intakeColors}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.accepting}
        >
          {!cafeteria.onBreak && <AeroGloss finish={cafeteria.active ? 'green' : 'danger'} />}
          <Text style={[styles.acceptingText, cafeteria.onBreak ? styles.breakText : !cafeteria.active && styles.closedText]}>
            {cafeteria.onBreak ? 'Буфет на перерыве' : 'Приём заказов'}
          </Text>
          <AeroSwitch label="Приём заказов" value={cafeteria.active} disabled={busy}
            trackColor={intakeTrack}
            onValueChange={(active) => void mutate(
              () => sellerApi.switchStatus(token, active),
              async () => { setCafeteria(await sellerApi.cafeteria(token)); },
            )} />
        </LinearGradient>
        <View style={styles.shiftActions}>
          <View style={styles.shiftTimes}>
            <UiButton title={cafeteria.onBreak ? 'Закончить перерыв' : 'Перерыв'} variant="light" disabled={busy} style={styles.shiftActionButton}
              onPress={() => void mutate(() => sellerApi.setBreak(token, !cafeteria.onBreak),
                async () => setCafeteria(await sellerApi.cafeteria(token)))} />
            <UiButton title="Завершить смену" variant="soft" disabled={busy} style={styles.shiftActionButton}
              onPress={() => void finishShift(false)} />
          </View>
        </View>
      </>)}
      {section === 'orders' ? (
        <View style={styles.tabs}>
          {queues.map((queue) => {
            const count = orders.filter((order) => order.status === queue.status).length;
            return <UiButton key={queue.status} title={`${queue.label} · ${count}`}
              variant={status === queue.status ? 'black' : 'light'} onPress={() => setStatus(queue.status)} />;
          })}
        </View>
      ) : null}
      <View style={styles.content}>
      <Animated.ScrollView key={section} style={styles.content}
        onScroll={section === 'menu' ? onScroll : undefined} scrollEventThrottle={16}
        contentContainerStyle={[styles.list, section === 'menu'
          ? { paddingTop: filtersHeight + 12, paddingBottom: tabBarInset + 48 + 20 }
          : { paddingBottom: tabBarInset + 16 }]}
        refreshControl={<AeroRefresh refreshing={refreshing} onRefresh={refresh}
          progressViewOffset={section === 'menu' ? filtersHeight : undefined} />}>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!cafeteria && !error && <AeroLoading />}
        {section === 'orders' && cafeteria && <>
          <Text style={styles.heading}>{activeQueue.title}</Text>
          {shownOrders.length === 0 && <AeroEmpty label="Заказов в этой очереди пока нет" icon="receipt-outline" />}
          {shownOrders.map((order) => <OrderCard key={order.id} order={order} queue={activeQueue} busy={busy} onAction={orderAction} />)}
        </>}
        {section === 'history' && <>
          <View style={styles.historyDate}>
            <Pressable accessibilityRole="button" accessibilityLabel="Предыдущий день" hitSlop={8}
              onPress={() => setHistoryDate(moveDay(historyDate, -1))}>
              <Ionicons name="chevron-back" size={24} color="#151515" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Выбрать дату, ${displayDay(historyDate)}`}
              onPress={() => setCalendarOpen(true)} style={styles.dateButton}>
              <Ionicons name="calendar-outline" size={18} color="#151515" />
              <Text style={styles.cardTitle}>{displayDay(historyDate)}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Следующий день" hitSlop={8}
              disabled={historyDate >= moscowToday()} onPress={() => setHistoryDate(moveDay(historyDate, 1))}>
              <Ionicons name="chevron-forward" size={24} color={historyDate >= moscowToday() ? '#a0a0a0' : '#151515'} />
            </Pressable>
          </View>
          <View style={styles.card}>
          <AeroGlass radius={20} />
            <Text style={styles.muted}>Чек за день · выдано заказов: {issued.length}</Text>
            <Text style={styles.heading}>{money(dayTotal)}</Text>
          </View>
          {issued.length === 0 && <Text style={styles.muted}>В этот день выдач не было.</Text>}
          {issued.map((order) => <View key={order.id} style={styles.card}>
            <AeroMist radius={20} drops />
            <Text style={styles.cardTitle}>Заказ №{order.id}</Text>
            <Text style={styles.muted}>Выдан {displayDay(historyDate)} в {order.pickupTime?.slice(11, 16)}</Text>
            {!!order.clientName && <Text style={styles.muted}>{order.clientName}</Text>}
            {order.items.map((item) => <Text key={item.id} style={styles.muted}>{item.productName} · {item.count} шт.</Text>)}
            <Text style={styles.orderPrice}>{money(totalInKopecks(order) / 100)}</Text>
          </View>)}
        </>}
        {section === 'menu' && <>
          {shownPositions.length === 0 && <AeroEmpty label="Позиции не найдены" icon="restaurant-outline" />}
          {shownPositions.map((position) => <View key={position.id} style={[styles.card, styles.position]}>
            <AeroGlass radius={20} />
            {position.product.pictureUrl
              ? <Image source={{ uri: position.product.pictureUrl }} style={styles.picture} />
              : <View style={styles.picture}><Ionicons name="restaurant-outline" size={24} color="#787878" /></View>}
            <View style={styles.positionBody}>
              <Text style={styles.cardTitle}>{position.product.name}</Text>
              <Text style={styles.price}>{rubles.format(position.pricePerUnit)}</Text>
              <View style={styles.row}>
                <AeroIconButton icon="remove" label="Уменьшить остаток" tone="blue" size={26} disabled={busy || position.availableCount === 0}
                  onPress={() => void mutate(
                    () => sellerApi.updatePosition(token, position.id, { availableCount: position.availableCount - 1, expectedVersion: position.version }), reloadMenu,
                  )} />
                <Text style={styles.darkText}>{position.availableCount}</Text>
                <AeroIconButton icon="add" label="Увеличить остаток" tone="lime" size={26} disabled={busy}
                  onPress={() => void mutate(
                    () => sellerApi.updatePosition(token, position.id, { availableCount: position.availableCount + 1, expectedVersion: position.version }), reloadMenu,
                  )} />
                <View style={styles.spacer} />
                <AeroIconButton icon="create-outline" label="Изменить позицию" tone="blue" size={26} disabled={busy}
                  onPress={() => setEditor({ positionId: position.id, version: position.version, product: position.product, count: String(position.availableCount), price: String(position.pricePerUnit) })} />
                <AeroIconButton icon="trash-outline" label="Удалить позицию" tone="danger" size={26} disabled={busy}
                  onPress={() => Alert.alert('Удалить позицию?', position.product.name, [
                    { text: 'Назад', style: 'cancel' },
                    { text: 'Удалить', style: 'destructive', onPress: () => void mutate(
                      () => sellerApi.deletePosition(token, position.id), reloadMenu,
                    ) },
                  ])} />
              </View>
            </View>
          </View>)}
        </>}
      </Animated.ScrollView>
      {section === 'menu' && <View pointerEvents="box-none" style={styles.filterViewport}>
        <Animated.View style={[styles.filters, filterMotion]} onLayout={(event) => setFiltersHeight(event.nativeEvent.layout.height)}>
          <View style={styles.filterUpper} onLayout={(event) => upperHeight.set(event.nativeEvent.layout.height)}>
            <Text style={styles.filterPlace}>{cafeteria?.title}</Text>
            <SearchBar value={query} onChangeText={setQuery}
              onFocusChange={(value) => { focused.set(value); if (value) hidden.set(0); }} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <CategoryChip name="Все" isSelected={category === undefined} onPress={() => setCategory(undefined)} />
            {categories.map((group) => <CategoryChip key={group.id} name={group.name}
              isSelected={group.id === category} onPress={() => setCategory(group.id)} />)}
          </ScrollView>
        </Animated.View>
      </View>}
      </View>
      {section === 'menu' && <View pointerEvents="box-none" style={[styles.addArea, { bottom: tabBarInset + 9 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Добавить позицию" disabled={busy || !cafeteria}
          onPress={() => setEditor({ count: '0', price: '' })}
          style={[styles.addButton, (busy || !cafeteria) && styles.disabled]}>
          <AeroGloss finish="lime" />
          <Ionicons name="add" size={27} color="#173900" />
        </Pressable>
      </View>}
      </SafeAreaView>
      </SellerSurface>
      <FloatingTabBar tabs={sellerTabs} active={section} blurTarget={supportsAndroidBlur ? blurTarget : undefined}
        onSelect={(next) => {
          if (next === section) return;
          hidden.set(0);
          previousY.set(0);
          focused.set(false);
          setError('');
          setSection(next);
          if (next === 'history') {
            setHistoryDate(moscowToday());
            void sellerApi.orders(token).then(setOrders).catch(() => setError('Не удалось обновить историю.'));
          }
        }} />
      <Modal visible={!!editor} animationType="slide" transparent onRequestClose={() => { if (!busy) setEditor(undefined); }}>
        <GestureHandlerRootView style={styles.gestureRoot}>
        {editor && <SafeAreaView style={styles.overlay}>
          <GestureDetector gesture={sheetGesture} touchAction={editingProduct ? 'none' : 'auto'}>
          <Animated.View style={[styles.sheet, sheetMotion]}>
            <AeroPopover radius={22} />
            <Text style={styles.heading}>{editor.positionId ? 'Изменить позицию' : 'Добавить позицию'}</Text>
            {editor.product
              ? <Text style={styles.cardTitle}>{editor.product.name}</Text>
              : <ScrollView style={styles.productPicker} keyboardShouldPersistTaps="handled">
                {addable.length === 0 && <Text style={styles.muted}>Свободных товаров в каталоге нет.</Text>}
                {addable.map((product) => <Pressable key={product.id} style={styles.pick}
                  onPress={() => setEditor({ ...editor, product })}><Text style={styles.darkText}>{product.name}</Text></Pressable>)}
              </ScrollView>}
            <AeroInput accessibilityLabel="Цена" placeholder="Цена, ₽" keyboardType="decimal-pad" style={styles.input}
              value={editor.price} editable={!busy} onChangeText={(price) => setEditor({ ...editor, price })} />
            <AeroInput accessibilityLabel="Остаток" placeholder="Остаток" keyboardType="number-pad" style={styles.input}
              value={editor.count} editable={!busy} onChangeText={(count) => setEditor({ ...editor, count })} />
            <UiButton title="Сохранить" disabled={busy || !editor.product} onPress={savePosition} />
            <UiButton title="Закрыть" variant="light" disabled={busy} onPress={() => setEditor(undefined)} />
          </Animated.View>
          </GestureDetector>
        </SafeAreaView>}
        </GestureHandlerRootView>
      </Modal>
      {calendarOpen && <HistoryCalendar selected={historyDate} onClose={() => setCalendarOpen(false)}
        onSelect={(day) => { setHistoryDate(day); setCalendarOpen(false); }} />}
    </View>
  );
}

const shiftTimeOptions = Array.from({ length: 96 }, (_, index) =>
  `${String(Math.floor(index / 4)).padStart(2, '0')}:${String((index % 4) * 15).padStart(2, '0')}`);
const timeOptionHeight = 42;

function ShiftTimePicker({ label, value, expanded, controlHeight, disabled, onToggle, onSelect }: {
  label: string;
  value: string;
  expanded: boolean;
  controlHeight: number;
  disabled: boolean;
  onToggle: () => void;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.welcomeTimeColumn}>
      <Text style={styles.darkText}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} смены, ${value}`}
        aria-expanded={expanded} disabled={disabled} onPress={onToggle}
        style={[styles.welcomeSelector, { minHeight: controlHeight, borderRadius: 12 }]}>
        <Text style={styles.place}>{value}</Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={15} color="#737373" />
      </Pressable>
      {expanded && <View style={styles.timeDropdown}>
        <AeroPopover radius={12} />
        <FlatList data={shiftTimeOptions} keyExtractor={(item) => item} nestedScrollEnabled
          initialScrollIndex={Math.max(0, shiftTimeOptions.indexOf(value) - 2)}
          getItemLayout={(_, index) => ({ index, length: timeOptionHeight, offset: index * timeOptionHeight })}
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" aria-selected={item === value} onPress={() => onSelect(item)}
              style={[styles.timeOption, item === value && styles.welcomeDropdownSelected]}>
              <Text style={styles.place}>{item}</Text>
              {item === value && <Ionicons name="checkmark" size={17} color="#227340" />}
            </Pressable>
          )} />
      </View>}
    </View>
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

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const monthFormat = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function HistoryCalendar({ selected, onSelect, onClose }: {
  selected: string;
  onSelect: (date: string) => void;
  onClose: () => void;
}) {
  const [month, setMonth] = useState(() => `${selected.slice(0, 7)}-01`);
  const today = moscowToday();
  const first = new Date(`${month}T12:00:00Z`);
  const leading = (first.getUTCDay() + 6) % 7;
  const next = new Date(first);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const dayCount = new Date(next.getTime() - 86400000).getUTCDate();

  function changeMonth(delta: number) {
    const date = new Date(first);
    date.setUTCMonth(date.getUTCMonth() + delta);
    setMonth(date.toISOString().slice(0, 10));
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.calendarBackdrop}>
        <AeroScrim />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View style={styles.calendar} accessibilityViewIsModal>
          <AeroPopover />
          <View style={styles.historyDate}>
            <Pressable accessibilityRole="button" accessibilityLabel="Предыдущий месяц" hitSlop={8} onPress={() => changeMonth(-1)}>
              <Ionicons name="chevron-back" size={22} color="#151515" />
            </Pressable>
            <Text accessibilityRole="header" style={styles.calendarMonth}>{monthFormat.format(first)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Следующий месяц" hitSlop={8}
              disabled={month.slice(0, 7) >= today.slice(0, 7)} onPress={() => changeMonth(1)}>
              <Ionicons name="chevron-forward" size={22} color={month.slice(0, 7) >= today.slice(0, 7) ? '#aaa' : '#151515'} />
            </Pressable>
          </View>
          <View style={styles.calendarGrid}>
            {weekdays.map((day) => <Text key={day} style={[styles.calendarCell, styles.calendarWeekday]}>{day}</Text>)}
            {Array.from({ length: leading }, (_, index) => <View key={`blank-${index}`} style={styles.calendarCell} />)}
            {Array.from({ length: dayCount }, (_, index) => {
              const date = moveDay(month, index);
              return (
                <Pressable key={date} style={styles.calendarCell} accessibilityRole="button"
                  accessibilityLabel={displayDay(date)} aria-selected={date === selected}
                  disabled={date > today} onPress={() => onSelect(date)}>
                  <Text style={[styles.calendarDay, date === selected && styles.calendarSelected,
                    date > today && styles.calendarFuture]}>{index + 1}</Text>
                </Pressable>
              );
            })}
          </View>
          <UiButton title="Закрыть" variant="light" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

function totalInKopecks(order: SellerOrder) {
  return order.items.reduce((sum, item) => sum + Math.round(item.totalPrice * 100), 0);
}

function OrderCard({ order, queue, busy, onAction }: {
  order: SellerOrder; queue: Queue; busy: boolean; onAction: (order: SellerOrder, action: OrderAction) => void;
}) {
  return (
    <View style={styles.card}>
      <AeroGlass radius={20} />
      <Text style={styles.cardTitle}>Заказ №{order.id}</Text>
      {!!order.clientName && <Text style={styles.muted}>{order.clientName}</Text>}
      {order.items.map((item) => <Text key={item.id} style={styles.muted}>{item.productName} · {item.count} шт.</Text>)}
      <Text style={styles.orderPrice}>{rubles.format(order.items.reduce((sum, item) => sum + item.totalPrice, 0))}</Text>
      <View style={styles.actions}>
        <View style={styles.spacer}><UiButton title={queue.button} variant="black" disabled={busy} onPress={() => onAction(order, queue.action)} /></View>
        {queue.status !== 'READY' && <View style={styles.spacer}>
          <UiButton title={queue.status === 'PAID' ? 'Отклонить' : 'Отменить'} variant="light" disabled={busy}
            onPress={() => onAction(order, 'cancel')} />
        </View>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 14, marginHorizontal: 12, marginTop: 6,
    borderRadius: 18, borderWidth: 1, borderColor: '#9ed3ed', boxShadow: '0 3px 8px #07568145' },
  headerTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  place: { flexShrink: 1, fontSize: 16, fontWeight: '600', color: Aero.ink },
  heading: { flexShrink: 1, fontSize: 22, fontWeight: '700', color: Aero.ink },
  accepting: { marginHorizontal: 16, borderRadius: 12, minHeight: 50, paddingHorizontal: 22,
    overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  welcome: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 520, justifyContent: 'center' },
  welcomeTitle: { textAlign: 'center', fontWeight: '400', color: Aero.ink },
  welcomeDropdown: { position: 'relative', zIndex: 3 },
  welcomeSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 8, paddingHorizontal: 14, backgroundColor: Aero.field },
  welcomePlaceholder: { flexShrink: 1, color: Aero.muted },
  welcomeSelectedText: { color: Aero.ink },
  welcomeDropdownList: { position: 'absolute', top: '100%', left: 0, right: 0,
    zIndex: 4, backgroundColor: Aero.surface, borderRadius: 12, padding: 5,
    borderWidth: 1, borderColor: Aero.rim,
    ...Shadows.popover },
  welcomeDropdownOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 12, paddingHorizontal: 14, minHeight: 46, borderRadius: 8 },
  welcomeDropdownSelected: { backgroundColor: Aero.field },
  welcomeAction: { backgroundColor: Aero.blue, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  welcomeActionText: { color: '#173900', fontWeight: '700', textAlign: 'center' },
  welcomeFeedback: { marginTop: 10, textAlign: 'center' },
  welcomeLogout: { alignSelf: 'flex-end', marginRight: 20, padding: 8, marginBottom: -39, zIndex: 5 },
  welcomeTimes: { flexDirection: 'row', gap: 10, marginTop: 14, zIndex: 2 },
  welcomeTimeColumn: { flex: 1, minWidth: 0, gap: 5 },
  timeDropdown: { height: timeOptionHeight * 4 + 10, padding: 5, borderRadius: 12,
    backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, ...Shadows.popover },
  timeOption: { height: timeOptionHeight, paddingHorizontal: 10, borderRadius: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shiftActions: { paddingHorizontal: 16, paddingTop: 8 },
  shiftTimes: { flexDirection: 'row', gap: 8 },
  shiftActionButton: { flex: 1, minWidth: 0, minHeight: 44, borderRadius: 12 },
  historyDate: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10 },
  dateButton: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 6 },
  calendarBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  calendar: { width: '100%', maxWidth: 384, backgroundColor: Aero.surface, borderRadius: 20, padding: 12, gap: 10 },
  calendarMonth: { color: Aero.ink, fontSize: 16, fontWeight: '700' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarCell: { width: '14.285%', minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  calendarWeekday: { color: Aero.muted, textAlign: 'center', lineHeight: 40 },
  calendarDay: { width: 32, lineHeight: 32, textAlign: 'center', color: Aero.ink, borderRadius: 16, overflow: 'hidden' },
  calendarSelected: { backgroundColor: Aero.blue, color: '#fff', fontWeight: '700' },
  calendarFuture: { color: '#aaa' },
  acceptingText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  closedText: { color: '#76261c' },
  breakText: { color: '#332500' },
  tabs: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, padding: 14, borderBottomWidth: 3, borderBottomColor: '#ff4a4c' },
  filterViewport: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  filters: { paddingHorizontal: 16, paddingBottom: 16, backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24, ...Shadows.header },
  filterUpper: { gap: 8, paddingBottom: 8 },
  filterPlace: { fontSize: 18, fontWeight: '600', color: Aero.ink, textAlign: 'center' },
  content: { flex: 1, backgroundColor: 'transparent' },
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, borderRadius: 20, padding: 16, gap: 8 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: Aero.ink },
  darkText: { color: Aero.ink },
  muted: { color: Aero.muted, fontSize: 15 },
  error: { color: '#a12626' },
  price: { color: Aero.ink, fontSize: 18, fontWeight: '700' },
  orderPrice: { color: Aero.ink, fontSize: 21, fontWeight: '700', alignSelf: 'flex-end' },
  actions: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  spacer: { flex: 1 },
  position: { flexDirection: 'row', gap: 12 },
  positionBody: { flex: 1, gap: 8 },
  picture: { width: '29%', minHeight: 94, borderRadius: 12, backgroundColor: Aero.field, justifyContent: 'center', alignItems: 'center' },
  disabled: { opacity: 0.45 },
  input: { ...AeroField, padding: 12, borderRadius: 12, },
  addArea: { position: 'absolute', right: 18 },
  addButton: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', backgroundColor: '#b5e958',
    alignItems: 'center', justifyContent: 'center', ...Shadows.popover },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { gap: 12, padding: 20, backgroundColor: Aero.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  gestureRoot: { flex: 1 },
  productPicker: { maxHeight: 220 },
  pick: { paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
});
