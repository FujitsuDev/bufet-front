import { AeroInput } from '@/components/aero-input';
import { AeroEmpty, AeroLoading } from '@/components/aero-feedback';
import { AeroBadge } from '@/components/aero-badge';
import { AeroGlass } from '@/components/aero-glass';
import { AeroBackdrop } from '@/components/aero-backdrop';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable, ScrollView,
  StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { adminApi, roleLabels, type Account, type AccountInput, type Role } from '@/api/admin';
import { ApiError } from '@/api/client';
import { AdminDialog } from '@/components/admin-dialog';
import { AdminPageHeader } from '@/components/admin-page-header';
import { UiButton } from '@/components/ui-button';
import { Aero, AeroField, Colors, MaxContentWidth, Shadows, TabCardInsets } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';

const roles: Role[] = ['CLIENT', 'SELLER', 'ADMIN'];
const statuses = [
  { value: undefined, label: 'Все' },
  { value: true, label: 'Активные' },
  { value: false, label: 'Заблокированные' },
] as const;
const emptyForm: AccountInput = {
  firstName: '', lastName: '', email: '', username: '', password: '', role: 'CLIENT',
};
const fields = [
  { key: 'firstName', label: 'Имя' },
  { key: 'lastName', label: 'Фамилия' },
  { key: 'username', label: 'Логин' },
  { key: 'email', label: 'Почта' },
  { key: 'password', label: 'Пароль' },
] as const;
type AccountPage = Awaited<ReturnType<typeof adminApi.list>>;
type Editor = { mode: 'create' } | { mode: 'edit'; account: Account };

function accountError(error: unknown, fallback: string) {
  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
    return 'Сеанс администратора закончился. Войдите снова.';
  }
  return fallback;
}

export default function AdminUsersRoute() {
  const { accessToken, userId } = useAuth();
  if (!accessToken) return null;
  return <AdminUsers token={accessToken} userId={userId} />;
}

function AdminUsers({ token, userId }: { token: string; userId?: string }) {
  const tabBarInset = useTabBarInset();
  const { width } = useWindowDimensions();
  const wide = width >= 700;
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<Role>();
  const [enabled, setEnabled] = useState<boolean>();
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState<Editor>();
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<{ key: string; data?: AccountPage; error?: string }>();
  const criteria = query.trim();
  const requestKey = JSON.stringify([criteria, role, enabled, page, revision]);
  const current = result?.key === requestKey ? result : undefined;

  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(() => {
      adminApi.list(token, { query: criteria, role, enabled, page }, abort.signal).then(
        (data) => {
          if (!abort.signal.aborted) setResult({ key: requestKey, data });
        },
        (error: unknown) => {
          if (!abort.signal.aborted) {
            setResult({ key: requestKey, error: accountError(error, 'Не удалось загрузить пользователей') });
          }
        },
      );
    }, criteria ? 250 : 0);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [criteria, enabled, page, requestKey, role, token]);

  const resultPage = current?.data?.page;
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <AeroBackdrop tone="sapphire" />
      <AdminPageHeader title="Пользователи" icon="people-outline" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + 18 }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.filters}>
          <AeroGlass />
          <View style={[styles.toolbar, wide && styles.wideToolbar]}>
            <View style={[styles.search, wide && styles.wideSearch]}>
              <Ionicons name="search-outline" size={20} color={Colors.light.textSecondary} />
              <AeroInput value={query} onChangeText={(text) => { setQuery(text); setPage(0); }}
                accessibilityLabel="Поиск по имени, логину или почте" placeholder="Имя, логин или почта"
                autoCapitalize="none" autoCorrect={false} returnKeyType="search"
                placeholderTextColor={Colors.light.textSecondary} style={styles.searchInput} />
              {query.length > 0 && (
                <Pressable accessibilityRole="button" accessibilityLabel="Очистить поиск" hitSlop={8}
                  onPress={() => { setQuery(''); setPage(0); }}>
                  <Ionicons name="close-circle" size={20} color={Colors.light.textSecondary} />
                </Pressable>
              )}
            </View>
            <UiButton title="+ Создать аккаунт" onPress={() => { setNotice(''); setEditor({ mode: 'create' }); }}
              style={styles.createButton} />
          </View>
          <View style={[styles.toolbar, wide && styles.wideFilters]}>
            <View style={styles.filterGroup}>
              <Text style={styles.label}>Роль</Text>
              <RoleButtons value={role} showAll onChange={(next) => { setRole(next); setPage(0); }} />
            </View>
            <View style={styles.filterGroup}>
              <Text style={styles.label}>Статус</Text>
              <View style={styles.chips}>
                {statuses.map(({ value, label }) => (
                  <UiButton key={label} title={label} variant={value === enabled ? 'black' : 'light'}
                    accessibilityState={{ selected: value === enabled }}
                    onPress={() => { setEnabled(value); setPage(0); }} />
                ))}
              </View>
            </View>
          </View>
        </View>
        {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
        {!current && <AeroLoading label="Загрузка пользователей" style={styles.loading} />}
        {current?.error && (
          <View style={styles.empty}>
            <Text accessibilityLiveRegion="polite" style={styles.error}>{current.error}</Text>
            <UiButton title="Повторить" variant="light" onPress={() => setRevision((value) => value + 1)} />
          </View>
        )}
        {current?.data && (
          <View style={styles.accounts}>
            <Text style={styles.muted}>Найдено: {resultPage?.totalElements ?? 0}</Text>
            {current.data.content.length === 0 && <AeroEmpty label="Пользователи не найдены" icon="people-outline" />}
            {wide && current.data.content.length > 0 && (
              <View style={styles.tableHeading}>
                <Text style={[styles.label, styles.identity]}>Пользователь</Text>
                <Text style={[styles.label, styles.roleColumn]}>Роль</Text>
                <Text style={[styles.label, styles.statusColumn]}>Статус</Text>
                <View style={styles.actionColumn} />
              </View>
            )}
            {current.data.content.map((account) => {
              const ownAccount = account.id === userId;
              return (
                <View key={account.id} style={[styles.account, wide && styles.wideAccount]}>
                  <AeroGlass />
                  <View style={wide ? styles.identity : styles.identityDetails}>
                    <Text style={styles.name}>{account.firstName} {account.lastName}</Text>
                    <Text style={styles.muted}>@{account.username}{ownAccount ? ' · Вы' : ''}</Text>
                    <Text style={styles.muted}>{account.email}</Text>
                  </View>
                  <View style={wide ? styles.roleColumn : undefined}>
                    <Text style={styles.role}>{account.role ? roleLabels[account.role] : 'Без роли'}</Text>
                  </View>
                  <View style={wide ? styles.statusColumn : undefined}>
                    <AeroBadge label={account.enabled ? 'Активен' : 'Заблокирован'}
                      tone={account.enabled ? 'green' : 'red'} />
                  </View>
                  <View style={wide ? styles.actionColumn : undefined}>
                    {!ownAccount && <UiButton title="Управлять" accessibilityLabel={`Управлять @${account.username}`}
                      variant="light" onPress={() => { setNotice(''); setEditor({ mode: 'edit', account }); }} />}
                  </View>
                </View>
              );
            })}
            {!!resultPage && resultPage.totalPages > 1 && (
              <View style={styles.pagination}>
                <UiButton title="Назад" variant="light" disabled={page === 0} onPress={() => setPage(page - 1)} />
                <Text style={styles.muted}>{resultPage.number + 1} из {resultPage.totalPages}</Text>
                <UiButton title="Дальше" variant="light" disabled={page + 1 >= resultPage.totalPages}
                  onPress={() => setPage(page + 1)} />
              </View>
            )}
          </View>
        )}
      </ScrollView>
      {editor && <AccountEditor editor={editor} token={token} onClose={() => setEditor(undefined)} onSaved={(message) => {
        setEditor(undefined);
        setNotice(message);
        setPage(0);
        setRevision((value) => value + 1);
      }} />}
    </SafeAreaView>
  );
}

function RoleButtons({ value, showAll, disabled, onChange }: {
  value?: Role;
  showAll?: boolean;
  disabled?: boolean;
  onChange: (role?: Role) => void;
}) {
  return (
    <View style={styles.chips}>
      {showAll && <UiButton title="Все" variant={value === undefined ? 'black' : 'light'}
        accessibilityState={{ selected: value === undefined }} onPress={() => onChange(undefined)} />}
      {roles.map((role) => (
        <UiButton key={role} title={roleLabels[role]} variant={role === value ? 'black' : 'light'}
          disabled={disabled} accessibilityState={{ selected: role === value }} onPress={() => onChange(role)} />
      ))}
    </View>
  );
}

function AccountEditor({ editor, token, onClose, onSaved }: {
  editor: Editor;
  token: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const account = editor.mode === 'edit' ? editor.account : undefined;
  const [form, setForm] = useState(emptyForm);
  const [role, setRole] = useState<Role | undefined>(account?.role ?? undefined);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);

  async function save(change: 'create' | 'role' | 'status') {
    if (saving.current) return;
    setError('');
    if (change === 'create' && fields.some(({ key }) => !form[key].trim())) {
      setError('Заполните все поля');
      return;
    }
    if (change === 'create' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Проверьте адрес почты');
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      if (change === 'create') {
        const created = await adminApi.create(token, {
          ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(),
          username: form.username.trim(), email: form.email.trim(),
        });
        onSaved(`Аккаунт @${created.username} создан`);
      } else if (account && change === 'role' && role) {
        await adminApi.update(token, account.id, { role });
        onSaved(`Роль @${account.username} обновлена`);
      } else if (account && change === 'status') {
        await adminApi.update(token, account.id, { enabled: !account.enabled });
        onSaved(`Аккаунт @${account.username} ${account.enabled ? 'заблокирован' : 'разблокирован'}`);
      }
    } catch (cause) {
      const fallback = cause instanceof ApiError && cause.status === 409
        ? account ? 'Нельзя изменить доступ своего аккаунта' : 'Этот логин или почта уже заняты'
        : cause instanceof ApiError && cause.status === 400
          ? 'Проверьте данные аккаунта'
          : 'Не удалось сохранить изменения';
      setError(accountError(cause, fallback));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const statusAction = account?.enabled ? 'Заблокировать' : 'Разблокировать';
  return (
    <AdminDialog
      title={confirm ? `${statusAction} аккаунт?` : account ? 'Управление аккаунтом' : 'Создать аккаунт'}
      busy={busy} onClose={() => { if (!saving.current) onClose(); }}>
      {account ? (
        <>
          <Text style={styles.name}>{account.firstName} {account.lastName}</Text>
          <Text style={styles.muted}>@{account.username}</Text>
          {confirm ? (
            <>
              <Text style={styles.label}>
                {account.enabled ? 'Пользователь потеряет доступ к приложению.' : 'Пользователь снова сможет войти.'}
              </Text>
              <UiButton title={statusAction} disabled={busy} onPress={() => void save('status')} />
              <UiButton title="Назад" variant="light" disabled={busy} onPress={() => { setError(''); setConfirm(false); }} />
            </>
          ) : (
            <>
              <Text style={styles.label}>Роль</Text>
              <RoleButtons value={role} disabled={busy} onChange={setRole} />
              <UiButton title="Сохранить роль" disabled={busy || !role || role === account.role}
                onPress={() => void save('role')} />
              <UiButton title={statusAction} variant="soft" disabled={busy} onPress={() => { setError(''); setConfirm(true); }} />
            </>
          )}
        </>
      ) : (
        <>
          {fields.map(({ key, label }) => (
            <View key={key} style={styles.field}>
              <Text style={styles.label}>{label}</Text>
              <AeroInput accessibilityLabel={label} value={form[key]} editable={!busy}
                onChangeText={(value) => setForm((previous) => ({ ...previous, [key]: value }))}
                maxLength={255} secureTextEntry={key === 'password'} autoCorrect={false}
                autoCapitalize={key === 'firstName' || key === 'lastName' ? 'words' : 'none'}
                keyboardType={key === 'email' ? 'email-address' : 'default'} style={styles.input} />
            </View>
          ))}
          <Text style={styles.label}>Роль</Text>
          <RoleButtons value={form.role} disabled={busy}
            onChange={(next) => { if (next) setForm((previous) => ({ ...previous, role: next })); }} />
          <UiButton title={busy ? 'Создаём…' : 'Создать аккаунт'} disabled={busy} onPress={() => void save('create')} />
        </>
      )}
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </AdminDialog>
  );
}

const styles = StyleSheet.create({
  empty: { padding: 16, gap: 10, alignItems: 'center' },
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: {
    alignSelf: 'center', width: '100%', maxWidth: MaxContentWidth,
    ...TabCardInsets, gap: 16,
  },
  filters: { backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, borderRadius: 16, padding: 14, gap: 14, ...Shadows.card },
  toolbar: { gap: 14 },
  wideToolbar: { flexDirection: 'row', alignItems: 'center' },
  wideFilters: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  search: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 12,
    gap: 8, backgroundColor: Colors.light.backgroundElement,
  },
  wideSearch: { flex: 1 },
  searchInput: { flex: 1, minHeight: 44, color: Aero.ink, fontSize: 15 },
  createButton: { minHeight: 44, alignSelf: 'flex-start', paddingHorizontal: 16 },
  filterGroup: { gap: 6 },
  label: { fontWeight: '600', color: Aero.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  accounts: { gap: 10 },
  muted: { color: Colors.light.textSecondary, fontSize: 14 },
  name: { color: Aero.ink, fontSize: 16, fontWeight: '700' },
  role: { color: Aero.ink, fontSize: 14 },
  account: { padding: 14, gap: 8, borderRadius: 16, backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, ...Shadows.card },
  wideAccount: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tableHeading: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 },
  identity: { flexGrow: 1, flexBasis: 0, minWidth: 0, gap: 3 },
  identityDetails: { gap: 3 },
  roleColumn: { width: 126 },
  statusColumn: { width: 125 },
  actionColumn: { width: 100 },
  pagination: { flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', paddingTop: 4 },
  loading: { marginTop: 16 },
  notice: { color: '#267345' },
  error: { color: '#a02125' },
  field: { gap: 4 },
  input: { ...AeroField, borderRadius: 10, paddingHorizontal: 12, minHeight: 40, },
});
