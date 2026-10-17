import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useState } from 'react';
import { useColorScheme, View } from 'react-native';

import { VideoSplash } from '@/components/video-splash';
import { AuthProvider } from '@/context/AuthContext';
import { BasketProvider } from '@/context/BasketContext';

// Не убираем системную заставку сами — её скроет VideoSplash, когда видео будет готово
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [videoDone, setVideoDone] = useState(false);
  const finishVideo = useCallback(() => setVideoDone(true), []);

  return (
    <AuthProvider>
      <BasketProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false }} />
            {!videoDone && <VideoSplash onFinish={finishVideo} />}
          </View>
        </ThemeProvider>
      </BasketProvider>
    </AuthProvider>
  );
}
