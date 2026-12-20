import { AeroRefresh } from '@/components/aero-refresh';
import { AeroGloss } from '@/components/aero-gloss';
import { AeroEmpty, AeroLoading } from '@/components/aero-feedback';
import { AeroMist } from '@/components/aero-mist';
import { AeroBackdrop } from '@/components/aero-backdrop';
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfile, type Profile } from '@/api/auth';
import { clientOrders, isPastOrder, type ClientOrder } from '@/api/orders';
import { TabPageHeader } from '@/components/tab-page-header';
import { Aero, Shadows, TabCardInsets } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const numberFormat = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function orderLabel(count: number) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return 'заказов';
  if (last === 1) return 'заказ';
  if (last >= 2 && last <= 4) return 'заказа';
  return 'заказов';
}

export default function ProfileScreen() {
  const tabBarInset = useTabBarInset();
  const { accessToken, logout } = useAuth();
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  const [profile, setProfile] = useState<Profile>();
  const [orders, setOrders] = useState<ClientOrder[]>();
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [profileError, setProfileError] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const activeLoad = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    if (!accessToken) return;
    activeLoad.current?.abort();
    const controller = new AbortController();
    activeLoad.current = controller;
    const profileRequest = getProfile(accessToken, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      setProfile(data);
      setProfileError(false);
    }).catch(() => { if (!controller.signal.aborted) setProfileError(true); });
    const ordersRequest = clientOrders.list(accessToken).then((orders) => {
      if (controller.signal.aborted) return;
      setOrders(orders);
      setHistoryError(false);
    }).catch(() => { if (!controller.signal.aborted) setHistoryError(true); });
    void Promise.all([profileRequest, ordersRequest]).then(() => {
      if (!controller.signal.aborted) setRefreshing(false);
    });
  }, [accessToken]);

  useFocusEffect(useCallback(() => {
    load();
    return () => activeLoad.current?.abort();
  }, [load]));

  const name = profile?.name ?? profile?.preferred_username;
  const orderCount = orders?.length;
  const history = orders?.filter(isPastOrder);
  const byDay = new Map<string, ClientOrder[]>();
  for (const order of history ?? []) {
    const day = order.pickupTime?.slice(0, 10) ?? '';
    const group = byDay.get(day) ?? [];
    group.push(order);
    byDay.set(day, group);
  }
  const regular = fontsLoaded ? styles.regular : undefined;
  const semibold = fontsLoaded ? styles.semibold : undefined;
  const bold = fontsLoaded ? styles.bold : undefined;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <AeroBackdrop />
      <TabPageHeader title="Профиль" icon="person-outline" action={
        <Pressable accessibilityRole="button" accessibilityLabel="Выйти" onPress={logout} style={styles.logout}>
          <Image source={require('@/assets/bufet/profile-logout.png')} style={styles.logoutIcon} />
        </Pressable>
      } />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[TabCardInsets, { paddingBottom: tabBarInset + 18 }]}
        refreshControl={<AeroRefresh refreshing={refreshing} onRefresh={() => {
          setRefreshing(true);
          load();
        }} />}
      >


        <View style={styles.account}>
          <View style={styles.avatarFrame}>
            <AeroGloss finish="glass" />
            <Image source={require('@/assets/bufet/profile-avatar.png')} style={styles.avatar} resizeMode="cover" />
          </View>
          <View style={styles.accountInfo}>
            <Text style={[styles.name, semibold]}>{name ?? 'Профиль'}</Text>
            {!!profile?.preferred_username && <Text style={[styles.accountMeta, regular]}>@{profile.preferred_username}</Text>}
            {orderCount !== undefined && <Text style={[styles.accountMeta, styles.count, regular]}>
              {orderCount} {orderLabel(orderCount)}
            </Text>}
            {profileError && <Text style={[styles.message, regular]}>Не удалось загрузить данные профиля.</Text>}
          </View>
        </View>

        <View style={styles.history}>
          <Text accessibilityRole="header" style={[styles.historyTitle, bold]}>История:</Text>
          <View style={styles.groups}>
            {!history && !historyError && <AeroLoading />}
            {historyError && <Text accessibilityRole="alert" style={[styles.message, regular]}>
              Не удалось загрузить историю. Потяни вниз, чтобы повторить.
            </Text>}
            {history?.length === 0 && !historyError && (
              <AeroEmpty label="Завершённых и отменённых заказов пока нет" icon="time-outline" />
            )}
            {[...byDay.entries()].sort(([left], [right]) => right.localeCompare(left)).map(([day, group]) => (
              <View key={day} style={styles.day}>
                <Text style={[styles.date, semibold]}>{day ? dateFormat.format(new Date(`${day}T12:00:00Z`)) : 'Без даты'}</Text>
                {group.map((order) => {
                  const open = expanded.has(order.id);
                  const items = open ? order.items : order.items.slice(0, 3);
                  const hiddenItems = order.items.length - 3;
                  return (
                    <View key={order.id} style={styles.order}>
                      <AeroMist drops />
                      <View style={styles.orderHeading}>
                        <Text style={[styles.orderTitle, semibold]}>Заказ</Text>
                        <Text style={[styles.total, semibold]}>{numberFormat.format(order.totalPrice)} руб.</Text>
                      </View>
                      {order.status === 'CANCELLED' && <Text style={[styles.message, regular]}>Отменён</Text>}
                      {items.map((item, index) => (
                        <View key={item.id} style={styles.itemRow}>
                          <Text style={[styles.itemNumber, regular]}>{index + 1}.</Text>
                          <Text style={[styles.item, regular]}>{item.productName} {item.count} шт.</Text>
                        </View>
                      ))}
                      {hiddenItems > 0 && (
                        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
                          onPress={() => setExpanded((previous) => {
                            const next = new Set(previous);
                            if (next.has(order.id)) next.delete(order.id);
                            else next.add(order.id);
                            return next;
                          })}>
                          <Text style={[styles.message, regular]}>{open ? 'Свернуть' : `Ещё ${hiddenItems}…`}</Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const card = {
  backgroundColor: Aero.surface,
  borderWidth: 1,
  borderColor: Aero.rim,
  borderRadius: 16,
  ...Shadows.card,
} as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  screen: { alignSelf: 'center', width: '100%', maxWidth: 430 },
  regular: { fontFamily: 'Inter_400Regular' },
  semibold: { fontFamily: 'Inter_600SemiBold', fontWeight: 'normal' },
  bold: { fontFamily: 'Inter_700Bold', fontWeight: 'normal' },
  logout: { width: 36, minHeight: 29, alignItems: 'center', justifyContent: 'center' },
  logoutIcon: { width: 18, height: 18 },
  account: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 18, gap: 16, marginBottom: 12 },
  avatarFrame: {
    width: 116, height: 116, borderRadius: 58, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', borderWidth: 1, borderColor: '#f5ffff',
    boxShadow: '0 4px 12px #397fa358, 0 0 9px #dcffff',
  },
  avatar: { width: 104, height: 104, borderRadius: 52, borderWidth: 1, borderColor: '#edfbff' },
  accountInfo: { width: '100%', alignItems: 'center', gap: 4 },
  name: { fontSize: 24, lineHeight: 30, fontWeight: '600', color: Aero.ink, textAlign: 'center' },
  accountMeta: { fontSize: 15, lineHeight: 20, color: '#737373', textAlign: 'center' },
  count: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  history: { paddingTop: 13, paddingBottom: 12 },
  historyTitle: { color: Aero.ink, fontSize: 20, lineHeight: 24, fontWeight: '700' },
  groups: { marginTop: 22, gap: 12 },
  day: { gap: 8 },
  date: { color: Aero.ink, fontSize: 18, lineHeight: 22, fontWeight: '600' },
  order: { ...card, paddingTop: 14, paddingBottom: 14, paddingHorizontal: 18, gap: 6 },
  orderHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 6, marginBottom: 2 },
  orderTitle: { color: Aero.ink, fontSize: 18, lineHeight: 22, fontWeight: '600' },
  total: { color: Aero.ink, fontSize: 18, lineHeight: 22, fontWeight: '600' },
  itemRow: { flexDirection: 'row', gap: 8 },
  itemNumber: { color: '#808080', fontSize: 16, lineHeight: 21, minWidth: 14 },
  item: { flex: 1, color: '#808080', fontSize: 16, lineHeight: 21 },
  message: { color: '#777', fontSize: 15, lineHeight: 20 },
});
