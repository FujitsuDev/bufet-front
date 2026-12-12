import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TabBarHeight = 54;

export function getTabBarBottomOffset(safeAreaBottom: number) {
  return Math.max(23, safeAreaBottom + 11);
}

export function useTabBarInset() {
  const { bottom } = useSafeAreaInsets();
  return TabBarHeight + getTabBarBottomOffset(bottom);
}
