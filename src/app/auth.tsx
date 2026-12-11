import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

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
    <ImageBackground source={require('@/assets/bufet/auth-background.png')} style={styles.background}>
      <KeyboardAvoidingView style={styles.background} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.title}>{registration ? 'Регистрация' : 'Вход'}</Text>
            {visibleFields.map(({ key, title }) => (
              <TextInput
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
            <Pressable accessibilityRole="button" disabled={busy} style={styles.button} onPress={submit}>
              <Text style={styles.buttonText}>{busy ? 'Подожди…' : registration ? 'Создать аккаунт' : 'Войти'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
              setRegistration(!registration);
              setError('');
            }}>
              <Text style={styles.link}>{registration ? 'Вернуться ко входу' : 'Зарегистрироваться'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 340, backgroundColor: '#FFF', borderRadius: 24, padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', color: '#000' },
  input: { backgroundColor: '#F5F5F5', color: '#111', borderRadius: 12, padding: 12 },
  error: { color: '#A12626', textAlign: 'center' },
  button: { backgroundColor: '#FF4141', borderRadius: 12, padding: 12, alignItems: 'center' },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  link: { color: '#A12626', textAlign: 'center', padding: 8 },
});
