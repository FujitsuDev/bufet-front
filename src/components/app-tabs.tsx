import { BlurTargetView, BlurView } from 'expo-blur';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { createRef, useEffect, useState, type ReactNode, type RefObject } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Shadows } from '@/constants/theme';
import { getTabBarBottomOffset, TabBarHeight } from '@/hooks/use-tab-bar-inset';

type TabItems = Record<string, { label: string; icon: ReactNode }>;

function tabImage(source: ImageSourcePropType, size: number) {
  return <Image source={source} resizeMode="contain" style={{ width: size, height: size }} />;
}

const buyerTabs: TabItems = {
  home: { label: 'Главная', icon: tabImage(require('@/assets/bufet/home-icon.png'), 22.5) },
  basket: { label: 'Корзина', icon: tabImage(require('@/assets/bufet/basket-icon.png'), 30.5) },
  orders: { label: 'Мои заказы', icon: tabImage(require('@/assets/bufet/orders-icon.png'), 23) },
  profile: { label: 'Профиль', icon: tabImage(require('@/assets/bufet/profile-icon.png'), 22) },
};
const barPadding = 2;
const selectionInset = 4;
const androidBlur = Platform.OS === 'android' && Number(Platform.Version) >= 31;

function AppTabBar({ state, navigation, insets, blurTarget, items }: BottomTabBarProps & {
  blurTarget?: RefObject<View | null>;
  items: TabItems;
}) {
  const [barWidth, setBarWidth] = useState(0);
  const current = state.routes[state.index];
  const routes = state.routes.filter((route) => route.name in items);
  const selectedIndex = routes.findIndex((route) => route.key === current.key);
  const tabWidth = (barWidth - 2 * barPadding) / Math.max(routes.length, 1);
  const position = useSharedValue(Math.max(0, selectedIndex));

  useEffect(() => {
    if (selectedIndex >= 0) {
      position.set(withTiming(selectedIndex, {
        duration: 240,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }));
    }
  }, [position, selectedIndex]);

  const selectionStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.get() * tabWidth }],
  }));

  return (
    <View pointerEvents="box-none" style={[styles.dock, {
      left: insets.left,
      right: insets.right,
      bottom: getTabBarBottomOffset(insets.bottom),
    }]}>
      <View accessibilityRole="tablist" style={styles.bar}
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}>
        <BlurView key={current.key} pointerEvents="none" style={styles.glass}
          tint="light" intensity={42} blurTarget={blurTarget}
          blurMethod={androidBlur ? 'dimezisBlurViewSdk31Plus' : 'none'}>
          <View style={styles.glassTint} />
        </BlurView>
        {selectedIndex >= 0 && tabWidth > 2 * selectionInset && (
          <Animated.View pointerEvents="none"
            style={[styles.selection, { width: tabWidth - 2 * selectionInset }, selectionStyle]} />
        )}
        {routes.map((route) => {
          const tab = items[route.name];
          const selected = current.key === route.key;

          return (
            <Pressable key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              aria-selected={selected}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.tab}>
              {tab.icon}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function AppTabs({ items = buyerTabs }: { items?: TabItems }) {
  const [blurTargets] = useState(() => Object.fromEntries(
    Object.keys(items).map((name) => [name, createRef<View>()]),
  ));

  return (
    <Tabs screenOptions={{ headerShown: false }}
      screenLayout={androidBlur ? ({ route, children }) => (
        <BlurTargetView ref={blurTargets[route.name]} style={styles.blurScene}>
          {children}
        </BlurTargetView>
      ) : undefined}
      tabBar={(props) => (
        <AppTabBar {...props} items={items}
          blurTarget={androidBlur ? blurTargets[props.state.routes[props.state.index].name] : undefined} />
      )}>
      {Object.keys(items).map((name) => <Tabs.Screen key={name} name={name} options={{ title: items[name].label }} />)}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  blurScene: { flex: 1 },
  dock: { position: 'absolute', alignItems: 'center', zIndex: 1 },
  bar: {
    flexDirection: 'row', width: '89.2%', maxWidth: 384, height: TabBarHeight, borderRadius: TabBarHeight / 2,
    paddingHorizontal: barPadding, ...Shadows.navigation,
  },
  glass: {
    ...StyleSheet.absoluteFill, borderRadius: TabBarHeight / 2, overflow: 'hidden',
  },
  glassTint: {
    ...StyleSheet.absoluteFill, borderRadius: TabBarHeight / 2, backgroundColor: 'rgba(255, 255, 255, 0.64)',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 30 },
  selection: {
    position: 'absolute', top: 5, bottom: 5, left: barPadding + selectionInset, borderRadius: 25,
    backgroundColor: 'rgba(250, 250, 250, 0.72)', ...Shadows.navigationSelection,
  },
});
