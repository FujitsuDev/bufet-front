import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMenuPositions } from '@/api/menu';
import { Product, ProductCard } from '@/components/product-card';
import { ProductDetailModal } from '@/components/product-detail-modal';
import { ThemedView } from '@/components/themed-view';
import { Bufet } from '@/components/top-layout/bufet-selector';
import { Category } from '@/components/top-layout/categories-bar';
import { TopLayout } from '@/components/top-layout/top-layout';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';


export default function HomeScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [bufetId, setBufetId] = useState<Bufet['id'] | null>(null);
  const [categoryId, setCategoryId] = useState<Category['id'] | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (bufetId === null) return;

    let cancelled = false;

    getMenuPositions(bufetId, { query: debouncedSearch, categoryId })
      .then((data) => {
        if (!cancelled) setProducts(data);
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
  }, [bufetId, categoryId, debouncedSearch, reloadKey]);

  const onRefresh = () => {
    setRefreshing(true);
    setReloadKey((key) => key + 1);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>

        <TopLayout
          onSelectBufet={(bufet) => setBufetId(bufet.id)}
          onSelectCategory={(category) => setCategoryId(category?.id)}
          onSearchChange={setSearch}
        />

        {loading ? (
          <ActivityIndicator size="large" style={{ flex: 1 }} />
        ) : (
          <FlatList
            data={products}
            keyExtractor={(item) => String(item.id)}

            renderItem={({ item }) => (
              <ProductCard
                product={item}
                onPress={() => setSelectedProduct(item)}
              />
            )}
            numColumns={2}
            columnWrapperStyle={styles.row}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            style={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
              />
            }
          />
        )}

        {/* Размытие и затемнение основного экрана */}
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
          onAddToCart={(product, quantity) => {
            console.log(`Добавлено в корзину: ${product.title}, кол-во: ${quantity}`);
          }}
        />
      </SafeAreaView>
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
    justifyContent: 'space-between',
  },
  listContent: {
    paddingBottom: BottomTabInset + Spacing.four,
  },
});