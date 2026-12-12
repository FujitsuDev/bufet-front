import { BlurView } from 'expo-blur';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { getMenuPositions } from '@/api/menu';
import { Product, ProductCard } from '@/components/product-card';
import { ProductDetailModal } from '@/components/product-detail-modal';
import { ThemedView } from '@/components/themed-view';
import { Bufet } from '@/components/top-layout/bufet-selector';
import { Category } from '@/components/top-layout/categories-bar';
import { CategoryHeadingStyle, TopLayout } from '@/components/top-layout/top-layout';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
type CatalogRow = { key: string; title: string } | { key: string; products: Product[] };

export default function HomeScreen() {
  const [headerHeight, setHeaderHeight] = useState(0);
  const hidden = useSharedValue(0);
  const upperHeight = useSharedValue(0);
  const previousY = useSharedValue(0);
  const focused = useSharedValue(false);
  const list = useRef<FlatList<CatalogRow>>(null);

  function resetScroll() {
    list.current?.scrollToOffset({ offset: 0, animated: false });
    previousY.set(0);
    hidden.set(0);
  }

  const onScroll = useAnimatedScrollHandler((event) => {
    const y = Math.max(0, Math.min(event.contentOffset.y, event.contentSize.height - event.layoutMeasurement.height));
    const delta = y - previousY.get();
    previousY.set(y);
    hidden.set(y === 0 || focused.get() ? 0 : Math.max(0, Math.min(upperHeight.get(), hidden.get() + delta)));
  });
  const tabBarInset = useTabBarInset();
  const [rows, setRows] = useState<CatalogRow[]>([]);
  const [categories, setCategories] = useState<Category[]>();
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [bufet, setBufet] = useState<Bufet | null>(null);
  const [categoryId, setCategoryId] = useState<Category['id'] | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!bufet || !categories) return;

    let cancelled = false;

    const groups = categoryId === undefined ? categories : categories.filter((category) => category.id === categoryId);
    const filters = groups.length ? groups : [{ id: categoryId, name: '' }];
    Promise.all(filters.map(async (category) => ({
      category,
      products: await getMenuPositions(bufet.id, { query: debouncedSearch, categoryId: category.id }),
    })))
      .then((data) => {
        if (cancelled) return;
        const next: CatalogRow[] = [];
        for (const { category, products } of data) {
          if (!products.length) continue;
          if (category.name) next.push({ key: `heading-${category.id}`, title: category.name });
          for (let index = 0; index < products.length; index += 2) {
            next.push({ key: `row-${products[index].id}`,
              products: products.slice(index, index + 2).map((product) => ({ ...product, cafeteriaName: bufet.name })) });
          }
        }
        setRows(next);
      })
      .catch((error) => {
        console.error('Ошибка загрузки:', error);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bufet, categories, categoryId, debouncedSearch, reloadKey]);

  const onRefresh = () => {
    setRefreshing(true);
    setReloadKey((key) => key + 1);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['left', 'right']} style={styles.safeArea}>
        {loading || !headerHeight ? (
          <ActivityIndicator size="large" style={{ flex: 1, marginTop: headerHeight }} />
        ) : (
          <Animated.FlatList
            ref={list} data={rows}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => 'title' in item
              ? <Text accessibilityRole="header" style={[CategoryHeadingStyle, styles.category]}>{item.title}</Text>
              : <View style={styles.row}>{item.products.map((product) =>
                <ProductCard key={product.id} product={product} onPress={() => setSelectedProduct(product)} />)}
              </View>}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: headerHeight + Spacing.two, paddingBottom: tabBarInset + Spacing.four }}
            onScroll={onScroll} scrollEventThrottle={16}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} progressViewOffset={headerHeight} />}
          />
        )}
      </SafeAreaView>
      <TopLayout hidden={hidden} upperHeight={upperHeight} onHeight={setHeaderHeight} onCategoriesLoaded={setCategories}
        onSearchFocusChange={(value) => { focused.set(value); if (value) hidden.set(0); }}
        onSelectBufet={(selected) => {
          if (selected.id !== bufet?.id) {
            resetScroll();
            setRows([]);
            setSelectedProduct(null);
            setLoading(true);
          }
          setBufet(selected);
        }}
        onSelectCategory={(category) => { if (category?.id !== categoryId) resetScroll(); setCategoryId(category?.id); }}
        onSearchChange={(text) => { resetScroll(); setSearch(text); }}
      />

      {selectedProduct && (
        <BlurView
          intensity={80}
          tint="dark"

          style={StyleSheet.absoluteFill}
        />
      )}

      <ProductDetailModal
        product={selectedProduct}
        visible={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
  },
  title: {
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  category: { marginHorizontal: 3, marginTop: 12, marginBottom: 8 },
});
