import { AeroInput } from '@/components/aero-input';
import { AeroGlass } from '@/components/aero-glass';
import { AeroOrb } from '@/components/aero-orb';
import { Aero, AeroField } from '@/constants/theme';
import { UiButton } from '@/components/ui-button';
import { AeroBackdrop } from '@/components/aero-backdrop';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { registerClient, signIn, type Registration } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';

const initialFields: Registration = {
  username: '', password: '', firstName: '', lastName: '', email: '',
};

const credentials = [
  { key: 'username', title: 'Логин' },
  { key: 'password', title: 'Пароль' },
] as const;

const profileFields = [
  { key: 'firstName', title: 'Имя' },
  { key: 'lastName', title: 'Фамилия' },
  { key: 'email', title: 'Почта' },
] as const;

export default function AuthScreen() {
  const { login, isAuthenticated, restoring } = useAuth();
  const [registration, setRegistration] = useState(false);
  const [fields, setFields] = useState(initialFields);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const visibleFields = registration ? [...profileFields, ...credentials] : credentials;

  async function submit() {
    if (busy) return;
    if (visibleFields.some(({ key }) => !fields[key].trim())) {
      setError('Заполни все поля');
      return;
    }
    const username = fields.username.trim();
    setBusy(true);
    setError('');
    try {
      if (registration) {
        await registerClient({
          ...fields, username, email: fields.email.trim(),
          firstName: fields.firstName.trim(), lastName: fields.lastName.trim(),
        });
        setRegistration(false);
      }
      await login(await signIn(username, fields.password));
      setFields(initialFields);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось войти');
    } finally {
      setBusy(false);
    }
  }

  if (restoring) return null;
  if (isAuthenticated) return <Redirect href="/(tabs)/home" />;

  return (
    <View style={styles.background}>
      <AeroBackdrop vivid />
      <KeyboardAvoidingView style={styles.background} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <AeroGlass radius={24} />
            <View style={styles.brand}>
              <AeroOrb icon="restaurant-outline" size={54} />
              <Text style={styles.brandName}>Буфет</Text>
            </View>
            <Text style={styles.title}>{registration ? 'Регистрация' : 'Вход'}</Text>
            {visibleFields.map(({ key, title }) => (
              <AeroInput
                key={key}
                accessibilityLabel={title}
                placeholder={title}
                placeholderTextColor="#666"
                style={styles.input}
                value={fields[key]}
                editable={!busy}
                onChangeText={(value) => setFields((current) => ({ ...current, [key]: value }))}
                autoCapitalize={key === 'firstName' || key === 'lastName' ? 'words' : 'none'}
                autoCorrect={false}
                keyboardType={key === 'email' ? 'email-address' : 'default'}
                secureTextEntry={key === 'password'}
              />
            ))}
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
            <UiButton disabled={busy} onPress={submit}
              title={busy ? 'Подожди…' : registration ? 'Создать аккаунт' : 'Войти'} />
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
              setRegistration(!registration);
              setError('');
            }}>
              <Text style={styles.link}>{registration ? 'Вернуться ко входу' : 'Зарегистрироваться'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 340, backgroundColor: Aero.surface, borderWidth: 1, borderColor: Aero.rim, borderRadius: 24, overflow: 'hidden', padding: 24, gap: 12, boxShadow: '0 10px 40px rgba(0, 66, 116, 0.43)' },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 4 },
  brandName: { color: Aero.ink, fontSize: 28, fontWeight: '800', textShadowColor: '#fff', textShadowRadius: 3 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', color: Aero.ink },
  input: { ...AeroField, borderRadius: 12, padding: 12 },
  error: { color: '#A12626', textAlign: 'center' },
  link: { color: Aero.blue, textAlign: 'center', padding: 8 },
});
