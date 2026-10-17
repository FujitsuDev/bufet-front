import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';

interface VideoSplashProps {
  onFinish: () => void;
}

export function VideoSplash({ onFinish }: VideoSplashProps) {
  const player = useVideoPlayer(require('@/assets/video/bufet-zastavka.mp4'), (p) => {
    p.muted = true;
    p.loop = false;
    p.play();
  });

  // Видео закончилось — сообщаем наверх, чтобы убрать заставку
  useEffect(() => {
    const sub = player.addListener('playToEnd', onFinish);
    return () => sub.remove();
  }, [player, onFinish]);

  return (
    // Нажатие пропускает заставку
    <Pressable style={styles.container} onPress={onFinish}>
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
        // Прячем системную заставку, когда уже нарисован первый кадр видео
        onFirstFrameRender={() => SplashScreen.hideAsync()}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0A0A0A',
    zIndex: 100,
  },
  video: {
    flex: 1,
  },
});
