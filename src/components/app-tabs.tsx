import { Tabs } from 'expo-router';
import { Image, Pressable, View, useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

const DEFAULT_ICON_SIZE = 24;

const icons: Record<string, { source: any; size?: number }> = {
  home: { source: require('@/assets/bufet/home-icon.png') },
  basket: { source: require('@/assets/bufet/basket-icon.png'), size: 32 },
  orders: { source: require('@/assets/bufet/orders-icon.png') },
  profile: { source: require('@/assets/bufet/profile-icon.png') },
};

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Обязательно: делаем контейнер табов прозрачным и абсолютным
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
        },
      }}
      tabBar={(props) => (
        /* Внешняя обёртка отвечает за ТЕНЬ (на iOS тень не работает вместе с overflow: hidden) */
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.14,
            shadowRadius: 8,
            // На Android тень строится по фону и скруглению этой обёртки
            backgroundColor: colors.menuBar,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            elevation: 20, // Тень на Android
          }}
        >
          {/* Внутренняя обёртка отвечает за СКРУГЛЕНИЕ и ФОН */}
          <View
            style={{
              flexDirection: 'row',
              height: 74,
              width: '100%',
              paddingHorizontal: 6,
              backgroundColor: colors.menuBar,
              alignItems: 'center',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              overflow: 'hidden',
            }}
          >
            {props.state.routes
              .filter((route) => route.name in icons)
              .map((route) => {
                const isFocused =
                  props.state.routes[props.state.index]?.key === route.key;
                const color = isFocused ? colors.text : colors.text + '80';

                const iconConfig = icons[route.name];
                const size = iconConfig.size || DEFAULT_ICON_SIZE;

                return (
                  <Pressable
                    key={route.key}
                    onPress={() => props.navigation.navigate(route.name)}
                    android_ripple={{ color: 'transparent' }}
                    style={{
                      flex: 1,
                      paddingBottom: 8,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Image
                      source={iconConfig.source}
                      style={{ width: size, height: size, tintColor: color }}
                      resizeMode="contain"
                    />
                  </Pressable>
                );
              })}
          </View>
        </View>
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="basket" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}