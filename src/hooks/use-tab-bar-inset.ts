import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TabBarHeight = 60;

export function getTabBarBottomOffset(safeAreaBottom: number) {
  return Math.max(17, safeAreaBottom + 5);
}

export function useTabBarInset() {
  const { bottom } = useSafeAreaInsets();
  return TabBarHeight + getTabBarBottomOffset(bottom);
}
