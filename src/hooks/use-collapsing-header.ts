import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

export function useCollapsingHeader() {
  const hidden = useSharedValue(0);
  const upperHeight = useSharedValue(0);
  const previousY = useSharedValue(0);
  const focused = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler((event) => {
    const y = Math.max(0, Math.min(event.contentOffset.y, event.contentSize.height - event.layoutMeasurement.height));
    const delta = y - previousY.get();
    previousY.set(y);
    hidden.set(y === 0 || focused.get() ? 0 : Math.max(0, Math.min(upperHeight.get(), hidden.get() + delta)));
  });
  return { hidden, upperHeight, previousY, focused, onScroll };
}
