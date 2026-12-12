import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { adminApi, roleLabels, type Account, type AccountInput, type Role } from '@/api/admin';
import { ApiError } from '@/api/client';
import { TabPageHeader } from '@/components/tab-page-header';
import { UiButton } from '@/components/ui-button';
import { Colors, MaxContentWidth, Shadows, TabCardInsets } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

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

export default function AdminRoute() {
  const { accessToken, role, restoring, logout, userId } = useAuth();
  if (restoring) return null;
  if (!accessToken) return <Redirect href="/auth" />;
  if (role !== 'ADMIN') return <Redirect href="/" />;
  return <AdminUsers token={accessToken} onLogout={logout} userId={userId} />;
}

function AdminUsers({ token, onLogout, userId }: { token: string; onLogout: () => void; userId?: string }) {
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
    <SafeAreaView style={styles.screen}>
      <TabPageHeader title="Пользователи" maxWidth={MaxContentWidth} action={
        <Pressable accessibilityRole="button" accessibilityLabel="Выйти" hitSlop={8}
          onPress={onLogout} style={styles.iconButton}>
          <Ionicons name="log-out-outline" size={23} color="#161616" />
        </Pressable>
      } />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.filters}>
          <View style={[styles.toolbar, wide && styles.wideToolbar]}>
            <View style={[styles.search, wide && styles.wideSearch]}>
              <Ionicons name="search-outline" size={20} color={Colors.light.textSecondary} />
              <TextInput value={query} onChangeText={(text) => { setQuery(text); setPage(0); }}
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
        {!current && <ActivityIndicator accessibilityLabel="Загрузка пользователей" color="#e6373b" style={styles.loading} />}
        {current?.error && (
          <View style={styles.empty}>
            <Text accessibilityLiveRegion="polite" style={styles.error}>{current.error}</Text>
            <UiButton title="Повторить" variant="light" onPress={() => setRevision((value) => value + 1)} />
          </View>
        )}
        {current?.data && (
          <View style={styles.accounts}>
            <Text style={styles.muted}>Найдено: {resultPage?.totalElements ?? 0}</Text>
            {current.data.content.length === 0 && <Text style={styles.empty}>Пользователи не найдены</Text>}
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
                  <View style={wide ? styles.identity : styles.identityDetails}>
                    <Text style={styles.name}>{account.firstName} {account.lastName}</Text>
                    <Text style={styles.muted}>@{account.username}{ownAccount ? ' · Вы' : ''}</Text>
                    <Text style={styles.muted}>{account.email}</Text>
                  </View>
                  <View style={wide ? styles.roleColumn : undefined}>
                    <Text style={styles.role}>{account.role ? roleLabels[account.role] : 'Без роли'}</Text>
                  </View>
                  <View style={wide ? styles.statusColumn : undefined}>
                    <Text style={[styles.status, account.enabled ? styles.active : styles.blocked]}>
                      {account.enabled ? 'Активен' : 'Заблокирован'}
                    </Text>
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
    <Modal visible transparent animationType="fade" onRequestClose={() => { if (!saving.current) onClose(); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.dialogHeader}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {confirm ? `${statusAction} аккаунт?` : account ? 'Управление аккаунтом' : 'Создать аккаунт'}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Закрыть" disabled={busy}
              hitSlop={8} onPress={onClose} style={styles.iconButton}>
              <Ionicons name="close" size={24} color="#161616" />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.dialogBody}>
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
                    <TextInput accessibilityLabel={label} value={form[key]} editable={!busy}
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
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.light.background },
  content: {
    alignSelf: 'center', width: '100%', maxWidth: MaxContentWidth,
    ...TabCardInsets, paddingBottom: 28, gap: 16,
  },
  iconButton: { width: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  filters: { backgroundColor: '#fff', borderRadius: 16, padding: 14, gap: 14, ...Shadows.card },
  toolbar: { gap: 14 },
  wideToolbar: { flexDirection: 'row', alignItems: 'center' },
  wideFilters: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  search: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 12,
    gap: 8, backgroundColor: Colors.light.backgroundElement,
  },
  wideSearch: { flex: 1 },
  searchInput: { flex: 1, minHeight: 44, color: '#161616', fontSize: 15 },
  createButton: { minHeight: 44, alignSelf: 'flex-start', paddingHorizontal: 16 },
  filterGroup: { gap: 6 },
  label: { fontWeight: '600', color: '#161616' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  accounts: { gap: 10 },
  muted: { color: Colors.light.textSecondary, fontSize: 14 },
  name: { color: '#161616', fontSize: 16, fontWeight: '700' },
  role: { color: '#161616', fontSize: 14 },
  status: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, fontSize: 13 },
  active: { color: '#267345', backgroundColor: '#eaf6ee' },
  blocked: { color: '#9a2828', backgroundColor: '#faeded' },
  account: { padding: 14, gap: 8, borderRadius: 16, backgroundColor: '#fff', ...Shadows.card },
  wideAccount: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tableHeading: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 },
  identity: { flexGrow: 1, flexBasis: 0, minWidth: 0, gap: 3 },
  identityDetails: { gap: 3 },
  roleColumn: { width: 126 },
  statusColumn: { width: 125 },
  actionColumn: { width: 100 },
  pagination: { flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', paddingTop: 4 },
  loading: { marginTop: 16 },
  empty: { padding: 16, gap: 10, alignItems: 'center', color: Colors.light.textSecondary, textAlign: 'center' },
  notice: { color: '#267345' },
  error: { color: '#a02125' },
  backdrop: {
    flex: 1, backgroundColor: '#0005', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 16, paddingVertical: 24,
  },
  dialog: {
    width: '100%', maxWidth: 460, maxHeight: '100%', padding: 18, gap: 12,
    borderRadius: 20, backgroundColor: '#fff', ...Shadows.popover,
  },
  dialogHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  dialogTitle: { flexShrink: 1, fontSize: 20, fontWeight: '700', color: '#161616' },
  dialogBody: { gap: 12, paddingBottom: 2 },
  field: { gap: 4 },
  input: { borderRadius: 10, paddingHorizontal: 12, minHeight: 40, color: '#161616', backgroundColor: '#f1f1f1' },
});
