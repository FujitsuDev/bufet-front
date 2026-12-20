import { AeroInput } from '@/components/aero-input';
import { AeroEmpty, AeroLoading } from '@/components/aero-feedback';
import { AeroBadge } from '@/components/aero-badge';
import { AeroGlass } from '@/components/aero-glass';
import { AeroBackdrop } from '@/components/aero-backdrop';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { adminApi, adminCafeterias, type Account, type AdminCafeteria, type CafeteriaSeller } from '@/api/admin';
import { ApiError } from '@/api/client';
import { AdminDialog } from '@/components/admin-dialog';
import { AdminPageHeader } from '@/components/admin-page-header';
import { UiButton } from '@/components/ui-button';
import { Aero, AeroField, Colors, MaxContentWidth, Shadows, TabCardInsets } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';

type Editor = { kind: 'create' } | { kind: 'assign' | 'delete'; cafeteria: AdminCafeteria };
type AccountPage = Awaited<ReturnType<typeof adminApi.list>>;

function cafeteriaName(cafeteria: AdminCafeteria) {
  return cafeteria.title || `Буфет №${cafeteria.id}`;
}

function sellerName(seller: CafeteriaSeller | Account) {
  return [seller.firstName, seller.lastName].filter(Boolean).join(' ') || seller.username || 'Недоступный аккаунт';
}

function errorText(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return 'Сеанс администратора закончился. Войдите снова.';
    if (error.status === 404) return 'Буфет уже удалён. Обновите список.';
  }
  return fallback;
}

export default function CafeteriasRoute() {
  const { accessToken } = useAuth();
  if (!accessToken) return null;
  return <CafeteriasScreen token={accessToken} />;
}

function CafeteriasScreen({ token }: { token: string }) {
  const tabBarInset = useTabBarInset();
  const [cafeterias, setCafeterias] = useState<AdminCafeteria[]>();
  const [loadError, setLoadError] = useState('');
  const [editor, setEditor] = useState<Editor>();
  const activeLoad = useRef<AbortController | null>(null);

  const reload = useCallback(() => {
    activeLoad.current?.abort();
    const abort = new AbortController();
    activeLoad.current = abort;
    void adminCafeterias.list(token, abort.signal).then(
      (data) => {
        if (abort.signal.aborted) return;
        setCafeterias(data);
        setLoadError('');
      },
      (error: unknown) => {
        if (!abort.signal.aborted) setLoadError(errorText(error, 'Не удалось загрузить буфеты'));
      },
    );
  }, [token]);

  useFocusEffect(useCallback(() => {
    reload();
    return () => activeLoad.current?.abort();
  }, [reload]));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <AeroBackdrop tone="sapphire" />
      <AdminPageHeader title="Буфеты" icon="storefront-outline" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + 18 }]}>
        <UiButton title="+ Создать буфет" style={styles.create} onPress={() => setEditor({ kind: 'create' })} />
        {!!loadError && <>
          <Text accessibilityRole="alert" style={styles.error}>{loadError}</Text>
          <UiButton title="Повторить" variant="light" onPress={reload} />
        </>}
        {!cafeterias && !loadError && <AeroLoading label="Загрузка буфетов" />}
        {cafeterias?.length === 0 && <AeroEmpty label="Буфетов пока нет" icon="storefront-outline" />}
        {cafeterias?.map((cafeteria) => {
          const name = cafeteriaName(cafeteria);
          return (
            <View key={cafeteria.id} style={styles.card}>
              <AeroGlass />
              <View style={styles.cardHeader}>
                <Text accessibilityRole="header" style={styles.name}>{name}</Text>
                <AeroBadge label={cafeteria.active ? 'Открыт' : 'Закрыт'}
                  tone={cafeteria.active ? 'green' : 'red'} />
              </View>
              {!!cafeteria.address && <Text style={styles.muted}>{cafeteria.address}</Text>}
              <View style={styles.field}>
                <Text style={styles.seller}>{cafeteria.sellers.length ? 'Продавщицы' : 'Продавщицы не назначены'}</Text>
                {cafeteria.sellers.map((seller) => (
                  <Text key={seller.id} style={styles.muted}>
                    {sellerName(seller)}{seller.username ? ` · @${seller.username}` : ''}
                    {!seller.available && seller.username ? ' · недоступна' : ''}
                  </Text>
                ))}
              </View>
              <View style={styles.actions}>
                <UiButton title={cafeteria.sellers.length ? 'Изменить продавщиц' : 'Назначить продавщиц'}
                  accessibilityLabel={`Назначение продавщиц · ${name}`} variant="light"
                  onPress={() => setEditor({ kind: 'assign', cafeteria })} />
                <UiButton title="Удалить" accessibilityLabel={`Удалить буфет ${name}`} variant="soft"
                  onPress={() => setEditor({ kind: 'delete', cafeteria })} />
              </View>
            </View>
          );
        })}
      </ScrollView>
      {editor && (
        <CafeteriaEditor editor={editor} token={token} cafeterias={cafeterias ?? []}
          onClose={() => setEditor(undefined)} onSaved={() => {
            setEditor(undefined);
            setCafeterias(undefined);
            reload();
          }} />
      )}
    </SafeAreaView>
  );
}

function CafeteriaEditor({ editor, token, cafeterias, onClose, onSaved }: {
  editor: Editor;
  token: string;
  cafeterias: AdminCafeteria[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const cafeteria = editor.kind === 'create' ? undefined : editor.cafeteria;
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [selected, setSelected] = useState<CafeteriaSeller[]>(cafeteria?.sellers ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const selectedIds = new Set(selected.map((seller) => seller.id));
  const unchanged = cafeteria?.sellers.length === selected.length
    && cafeteria.sellers.every((seller) => selectedIds.has(seller.id));
  const transfers = cafeterias
    .filter((item) => item.id !== cafeteria?.id)
    .flatMap((item) => item.sellers.filter((seller) => selectedIds.has(seller.id))
      .map((seller) => ({ seller, cafeteria: item })));

  function toggleSeller(seller: Account) {
    setSelected((current) => current.some((item) => item.id === seller.id)
      ? current.filter((item) => item.id !== seller.id)
      : [...current, { ...seller, available: true }]);
  }

  async function save() {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      switch (editor.kind) {
        case 'create':
          await adminCafeterias.create(token, title.trim(), address.trim());
          break;
        case 'delete':
          await adminCafeterias.remove(token, editor.cafeteria.id);
          break;
        case 'assign':
          await adminCafeterias.assignSellers(token, editor.cafeteria.id, [...selectedIds]);
          break;
      }
      onSaved();
    } catch (cause) {
      const conflict = cause instanceof ApiError && cause.status === 409;
      const fallback = editor.kind === 'delete'
        ? conflict ? 'Буфет связан с активными заказами. Завершите их перед удалением.' : 'Не удалось удалить буфет'
        : editor.kind === 'assign'
          ? conflict ? 'Один из аккаунтов больше недоступен для назначения. Обновите список продавщиц.' : 'Не удалось сохранить назначения'
          : 'Не удалось создать буфет. Проверьте название и адрес.';
      setError(errorText(cause, fallback));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const dialogTitle = editor.kind === 'create' ? 'Создать буфет'
    : editor.kind === 'delete' ? 'Удалить буфет?' : 'Назначить продавщиц';

  return (
    <AdminDialog title={dialogTitle} busy={busy} onClose={() => { if (!saving.current) onClose(); }}>
      {cafeteria && <Text style={styles.name}>{cafeteriaName(cafeteria)}</Text>}
      {editor.kind === 'create' && <>
        <View style={styles.field}>
          <Text style={styles.seller}>Название</Text>
          <AeroInput accessibilityLabel="Название буфета" value={title} onChangeText={setTitle}
            style={styles.input} maxLength={255} editable={!busy} />
        </View>
        <View style={styles.field}>
          <Text style={styles.seller}>Адрес</Text>
          <AeroInput accessibilityLabel="Адрес буфета" value={address} onChangeText={setAddress}
            style={styles.input} maxLength={255} editable={!busy} />
        </View>
        <UiButton title={busy ? 'Создаём…' : 'Создать буфет'} onPress={() => void save()}
          disabled={busy || !title.trim() || !address.trim()} />
      </>}
      {editor.kind === 'assign' && <>
        <View style={styles.actions}>
          {selected.map((seller) => (
            <Pressable key={seller.id} accessibilityRole="button"
              accessibilityLabel={`Убрать из выбора · ${sellerName(seller)}${seller.username ? ` · @${seller.username}` : ''}`}
              disabled={busy} onPress={() => setSelected((current) => current.filter((item) => item.id !== seller.id))}
              style={styles.chip}>
              <Text style={styles.seller}>{sellerName(seller)}</Text>
              <Ionicons name="close" size={16} color="#922221" />
            </Pressable>
          ))}
        </View>
        <SellerDropdown token={token} selected={selectedIds} disabled={busy} onToggle={toggleSeller} />
        {transfers.map(({ seller, cafeteria: previous }) => (
          <Text key={seller.id} style={styles.muted}>
            {sellerName(seller)} будет снята с буфета «{cafeteriaName(previous)}».
          </Text>
        ))}
        <UiButton title={busy ? 'Сохраняем…' : 'Сохранить назначения'} onPress={() => void save()}
          disabled={busy || unchanged} />
      </>}
      {editor.kind === 'delete' && <>
        <Text style={styles.muted}>Вместе с буфетом будут удалены позиции его меню и сняты назначения продавщиц.</Text>
        <UiButton title={busy ? 'Удаляем…' : 'Удалить буфет'} onPress={() => void save()} disabled={busy} />
      </>}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </AdminDialog>
  );
}

type PickerProps = {
  token: string;
  selected: Set<string>;
  disabled: boolean;
  onToggle: (seller: Account) => void;
};

function SellerDropdown({ token, selected, disabled, onToggle }: PickerProps) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.dropdown}>
      <Pressable accessibilityRole="button" aria-expanded={expanded}
        accessibilityLabel={`Выбрать продавщиц, выбрано ${selected.size}`}
        disabled={disabled} onPress={() => setExpanded(!expanded)} style={styles.option}>
        <Text style={styles.seller}>Продавщицы</Text>
        <Text style={styles.muted}>Выбрано {selected.size}</Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color="#60646c" />
      </Pressable>
      {expanded && <SellerPicker token={token} selected={selected} disabled={disabled} onToggle={onToggle} />}
    </View>
  );
}

function SellerPicker({ token, selected, disabled, onToggle }: PickerProps) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: AccountPage; error?: string }>();
  const criteria = query.trim();
  const key = JSON.stringify([criteria, page, revision]);
  const current = result?.key === key ? result : undefined;

  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(() => {
      void adminApi.list(token, { query: criteria, role: 'SELLER', enabled: true, page, size: 6 }, abort.signal).then(
        (data) => { if (!abort.signal.aborted) setResult({ key, data }); },
        (error: unknown) => {
          if (!abort.signal.aborted) setResult({ key, error: errorText(error, 'Не удалось загрузить продавщиц') });
        },
      );
    }, criteria ? 250 : 0);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [criteria, key, page, token]);

  return (
    <View style={styles.choices}>
      <AeroInput accessibilityLabel="Поиск продавщиц" placeholder="Имя или логин"
        placeholderTextColor={Colors.light.textSecondary} value={query} editable={!disabled}
        onChangeText={(text) => { setQuery(text); setPage(0); }}
        autoCapitalize="none" autoCorrect={false} style={styles.input} />
      {!current && <AeroLoading label="Загрузка продавщиц" />}
      {!!current?.error && <>
        <Text accessibilityRole="alert" style={styles.error}>{current.error}</Text>
        <UiButton title="Повторить" variant="light" onPress={() => setRevision((value) => value + 1)} disabled={disabled} />
      </>}
      {current?.data?.content.length === 0 && <Text style={styles.muted}>Активные продавщицы не найдены</Text>}
      {current?.data?.content.map((seller) => (
        <SellerOption key={seller.id} title={sellerName(seller)} username={seller.username}
          selected={selected.has(seller.id)} disabled={disabled} onPress={() => onToggle(seller)} />
      ))}
      {!!current?.data && current.data.page.totalPages > 1 && (
        <View style={styles.pagination}>
          <UiButton title="Назад" variant="light" disabled={disabled || page === 0} onPress={() => setPage(page - 1)} />
          <Text style={styles.muted}>{page + 1} из {current.data.page.totalPages}</Text>
          <UiButton title="Дальше" variant="light" disabled={disabled || page + 1 >= current.data.page.totalPages}
            onPress={() => setPage(page + 1)} />
        </View>
      )}
    </View>
  );
}

function SellerOption({ title, username, selected, disabled, onPress }: {
  title: string; username?: string; selected: boolean; disabled: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="checkbox" aria-checked={selected} disabled={disabled}
      accessibilityLabel={username ? `${title}, @${username}` : title}
      onPress={onPress} style={[styles.option, selected && styles.selected]}>
      <View style={styles.optionText}>
        <Text style={styles.seller}>{title}</Text>
        {username && <Text style={styles.muted}>@{username}</Text>}
      </View>
      <Ionicons name={selected ? 'checkbox' : 'square-outline'} size={20} color={selected ? '#9a2828' : '#60646c'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { alignSelf: 'center', width: '100%', maxWidth: MaxContentWidth, ...TabCardInsets, gap: 12 },
  create: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 16 },
  card: { padding: 14, gap: 8, borderRadius: 16, backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, ...Shadows.card },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  name: { color: Aero.ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  muted: { color: Colors.light.textSecondary, fontSize: 14 },
  seller: { color: Aero.ink, fontSize: 14, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  error: { color: '#a02125' },
  field: { gap: 4 },
  input: { ...AeroField, paddingHorizontal: 12, minHeight: 44, borderRadius: 10, },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 10,
    borderRadius: 10, backgroundColor: '#f8eaea',
  },
  dropdown: { borderWidth: 1, borderColor: '#ececef', borderRadius: 12, padding: 4, gap: 4 },
  choices: { gap: 6, padding: 4 },
  option: {
    padding: 10, minHeight: 44, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 8, borderRadius: 10, backgroundColor: Aero.field,
  },
  selected: { backgroundColor: '#f8eaea' },
  optionText: { flexShrink: 1, gap: 2 },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
