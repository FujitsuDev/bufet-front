import { AeroOrb } from '@/components/aero-orb';
import type { Ionicons } from '@expo/vector-icons';
import { AeroGloss } from '@/components/aero-gloss';
import { BlurTargetView } from 'expo-blur';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { createRef, useEffect, useState, type ComponentProps, type RefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBackground, supportsAndroidBlur } from '@/components/glass-background';
import { Shadows } from '@/constants/theme';
import { getTabBarBottomOffset, TabBarHeight } from '@/hooks/use-tab-bar-inset';

type TabItems = Record<string, { label: string; caption?: string; icon: ComponentProps<typeof Ionicons>['name'] }>;

const buyerTabs: TabItems = {
  home: { label: 'Главная', icon: 'home-outline' },
  basket: { label: 'Корзина', icon: 'basket-outline' },
  orders: { label: 'Мои заказы', caption: 'Заказы', icon: 'receipt-outline' },
  profile: { label: 'Профиль', icon: 'person-outline' },
};
const barPadding = 2;
const selectionInset = 2;
const barCorners = { borderRadius: TabBarHeight / 2 };

function AppTabBar({ state, navigation, insets, blurTarget, items }: BottomTabBarProps & {
  blurTarget?: RefObject<View | null>;
  items: TabItems;
}) {
  const current = state.routes[state.index];
  const routes = state.routes.filter((route) => route.name in items);
  return <FloatingTabBar
    tabs={routes.map((route) => ({ id: route.name, ...items[route.name] }))}
    active={current.name} insets={insets} blurTarget={blurTarget} blurKey={current.key}
    onSelect={(id) => {
      const route = routes.find((entry) => entry.name === id);
      if (!route) return;
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (current.key !== route.key && !event.defaultPrevented) navigation.navigate(id);
    }}
    onLongPress={(id) => {
      const route = routes.find((entry) => entry.name === id);
      if (route) navigation.emit({ type: 'tabLongPress', target: route.key });
    }} />;
}

export function FloatingTabBar<Id extends string>({ tabs, active, onSelect, onLongPress, blurTarget, blurKey, insets }: {
  tabs: readonly ({ id: Id } & TabItems[string])[];
  active: Id;
  onSelect: (id: Id) => void;
  onLongPress?: (id: Id) => void;
  blurTarget?: RefObject<View | null>;
  blurKey?: string;
  insets?: BottomTabBarProps['insets'];
}) {
  const safeArea = useSafeAreaInsets();
  const { left, right, bottom } = insets ?? safeArea;
  const [barWidth, setBarWidth] = useState(0);
  const selectedIndex = tabs.findIndex((tab) => tab.id === active);
  const tabWidth = (barWidth - 2 * barPadding) / Math.max(tabs.length, 1);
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
      left,
      right,
      bottom: getTabBarBottomOffset(bottom),
    }]}>
      <View accessibilityRole="tablist" style={styles.bar}
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}>
        <GlassBackground key={blurKey} blurTarget={blurTarget} corners={barCorners} />
        {selectedIndex >= 0 && tabWidth > 2 * selectionInset && (
          <Animated.View pointerEvents="none"
            style={[styles.selection, { width: tabWidth - 2 * selectionInset }, selectionStyle]}>
            <AeroGloss finish="lagoon" />
          </Animated.View>
        )}
        {tabs.map((tab) => {
          const selected = active === tab.id;

          return (
            <Pressable key={tab.id}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              aria-selected={selected}
              onPress={() => onSelect(tab.id)}
              onLongPress={onLongPress ? () => onLongPress(tab.id) : undefined}
              style={styles.tab}>
              <View style={styles.icon} aria-hidden>
                <AeroOrb icon={tab.icon} size={24} lens={false} tone={selected ? "green" : "blue"} />
              </View>
              <Text style={[styles.label, selected && styles.selectedLabel]} numberOfLines={1}>
                {tab.caption ?? tab.label}
              </Text>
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
      screenLayout={supportsAndroidBlur ? ({ route, children }) => (
        <BlurTargetView ref={blurTargets[route.name]} style={styles.blurScene}>
          {children}
        </BlurTargetView>
      ) : undefined}
      tabBar={(props) => (
        <AppTabBar {...props} items={items}
          blurTarget={supportsAndroidBlur ? blurTargets[props.state.routes[props.state.index].name] : undefined} />
      )}>
      {Object.keys(items).map((name) => <Tabs.Screen key={name} name={name} options={{ title: items[name].label }} />)}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  blurScene: { flex: 1 },
  dock: { position: 'absolute', alignItems: 'center', zIndex: 1 },
  bar: {
    flexDirection: 'row', width: '89.2%', maxWidth: 384, height: TabBarHeight, ...barCorners,
    paddingHorizontal: barPadding, ...Shadows.navigation,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 30, paddingHorizontal: 3 },
  icon: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  label: { maxWidth: '100%', fontSize: 11, lineHeight: 14, color: '#41657c', textAlign: 'center' },
  selectedLabel: { color: '#063957', fontWeight: '700' },
  selection: {
    position: 'absolute', top: 3, bottom: 3, left: barPadding + selectionInset, borderRadius: (TabBarHeight - 6) / 2,
    backgroundColor: '#c4e8fb', overflow: 'hidden', borderWidth: 1, borderColor: '#1685b7', ...Shadows.navigationSelection,
  },
});
