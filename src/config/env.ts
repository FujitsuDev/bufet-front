const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error('Не задана переменная EXPO_PUBLIC_API_URL. Проверьте файл .env');
}

export const API_URL = apiUrl.replace(/\/+$/, '');
