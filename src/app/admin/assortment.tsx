import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { adminCategories, adminProducts, type AdminProduct } from '@/api/admin';
import type { CategoryDto } from '@/api/categories';
import type { Page } from '@/api/types';
import { AdminCatalogDialog, catalogError, type CatalogEditor } from '@/components/admin-catalog-dialog';
import { AdminPageHeader } from '@/components/admin-page-header';
import { UiButton } from '@/components/ui-button';
import { ButtonAccent, Colors, MaxContentWidth, Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';

type Section = 'products' | 'categories';
type CatalogItem = AdminProduct | CategoryDto;
type Result<T> = { key: string } & ({ data: T; error?: never } | { error: string; data?: never });

const pageSize = 25;

export default function AssortmentRoute() {
  const { accessToken } = useAuth();
  if (!accessToken) return null;
  return <AssortmentScreen token={accessToken} />;
}

function AssortmentScreen({ token }: { token: string }) {
  const tabBarInset = useTabBarInset();
  const list = useRef<FlatList<CatalogItem>>(null);
  const [section, setSection] = useState<Section>('products');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [productResult, setProductResult] = useState<Result<Page<AdminProduct>>>();
  const [categoryResult, setCategoryResult] = useState<Result<CategoryDto[]>>();
  const [editor, setEditor] = useState<CatalogEditor>();
  const [notice, setNotice] = useState('');
  const showProducts = section === 'products';
  const query = search.trim();
  const productKey = JSON.stringify([query, page, revision]);
  const categoryKey = String(revision);
  const products = productResult?.key === productKey ? productResult : undefined;
  const categories = categoryResult?.key === categoryKey ? categoryResult : undefined;

  useFocusEffect(useCallback(() => {
    const abort = new AbortController();
    void adminCategories.list(token, abort.signal).then(
      (data) => {
        if (!abort.signal.aborted) setCategoryResult({ key: categoryKey, data });
      },
      (error: unknown) => {
        if (!abort.signal.aborted) {
          setCategoryResult({ key: categoryKey, error: catalogError(error, 'Не удалось загрузить категории.') });
        }
      },
    );
    return () => abort.abort();
  }, [categoryKey, token]));

  useFocusEffect(useCallback(() => {
    if (!showProducts) return;
    const abort = new AbortController();
    const timer = setTimeout(() => {
      void adminProducts.list(token, { name: query, page, size: pageSize }, abort.signal).then(
        (data) => {
          if (abort.signal.aborted) return;
          if (page > 0 && !data.content?.length) {
            setPage(Math.max(0, Math.min(page, data.totalPages ?? page) - 1));
            return;
          }
          setProductResult({ key: productKey, data });
        },
        (error: unknown) => {
          if (!abort.signal.aborted) {
            setProductResult({ key: productKey, error: catalogError(error, 'Не удалось загрузить продукты.') });
          }
        },
      );
    }, query ? 250 : 0);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [page, productKey, query, showProducts, token]));

  const result = showProducts ? products : categories;
  const productPage = products?.data;
  const entries = showProducts ? productPage?.content : categories?.data;
  const canEditProducts = !!categories?.data?.length;
  const reload = () => setRevision((value) => value + 1);

  function changeSection(next: Section) {
    if (section === next) return;
    list.current?.scrollToOffset({ offset: 0, animated: false });
    setNotice('');
    setSection(next);
  }

  function changePage(next: number) {
    list.current?.scrollToOffset({ offset: 0, animated: false });
    setPage(next);
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <AdminPageHeader title="Ассортимент" />
      <FlatList<CatalogItem>
        ref={list}
        data={entries ?? []}
        keyExtractor={(item) => `${section}-${item.id}`}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + 18 }]}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.actions}>
              <UiButton title="Продукты" variant={showProducts ? 'black' : 'light'}
                style={styles.flex} accessibilityState={{ selected: showProducts }}
                onPress={() => changeSection('products')} />
              <UiButton title="Категории" variant={showProducts ? 'light' : 'black'}
                style={styles.flex} accessibilityState={{ selected: !showProducts }}
                onPress={() => changeSection('categories')} />
            </View>
            {showProducts && (
              <View style={styles.search}>
                <Ionicons name="search-outline" size={20} color={Colors.light.textSecondary} />
                <TextInput value={search} accessibilityLabel="Поиск продуктов по названию"
                  placeholder="Поиск по названию" placeholderTextColor={Colors.light.textSecondary}
                  autoCorrect={false} returnKeyType="search" style={styles.searchInput}
                  onChangeText={(text) => { setSearch(text); setPage(0); }} />
              </View>
            )}
            <UiButton title={showProducts ? '+ Добавить продукт' : '+ Добавить категорию'}
              disabled={showProducts && !canEditProducts}
              onPress={() => setEditor({ kind: showProducts ? 'product' : 'category' })} />
            {showProducts && categories?.error && (
              <LoadError message={categories.error} retry={reload} />
            )}
            {showProducts && !categories && (
              <ActivityIndicator accessibilityLabel="Загрузка категорий" color={ButtonAccent} />
            )}
            {showProducts && categories?.data?.length === 0 && (
              <Text style={styles.muted}>Добавьте категорию, чтобы создавать и редактировать продукты.</Text>
            )}
            {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
          </View>
        }
        ListEmptyComponent={
          !result ? <ActivityIndicator accessibilityLabel="Загрузка списка" color={ButtonAccent} /> :
            result.error ? <LoadError message={result.error} retry={reload} /> :
              <Text style={styles.muted}>{showProducts ? 'Продукты не найдены' : 'Категорий пока нет'}</Text>
        }
        renderItem={({ item }) => {
          const category = 'title' in item ? item : undefined;
          const product = 'title' in item ? undefined : item;
          const name = category?.title || product?.name || `№${item.id}`;
          const edit = () => {
            if (category) setEditor({ kind: 'category', item: category });
            if (product) setEditor({ kind: 'product', item: product });
          };
          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                {!!product?.pictureUrl && (
                  <Image source={{ uri: product.pictureUrl }} recyclingKey={String(item.id)}
                    contentFit="cover" style={styles.thumbnail} />
                )}
                <View style={styles.details}>
                  <Text style={styles.name}>{name}</Text>
                  {!!product?.categoryTitle && <Text style={styles.muted}>{product.categoryTitle}</Text>}
                  {!!item.description && <Text style={styles.description}>{item.description}</Text>}
                </View>
              </View>
              <View style={styles.actions}>
                <UiButton title="Изменить" variant="light" style={styles.flex} onPress={edit}
                  accessibilityLabel={`Изменить ${name}`} disabled={!!product && !canEditProducts} />
                <UiButton title="Удалить" variant="soft" style={styles.flex}
                  accessibilityLabel={`Удалить ${name}`}
                  onPress={() => setEditor({ kind: 'delete', entry: product ? 'product' : 'category', id: item.id, name })} />
              </View>
            </View>
          );
        }}
        ListFooterComponent={showProducts && !!productPage && productPage.totalPages > 1 ? (
          <View style={styles.pagination}>
            <UiButton title="Назад" accessibilityLabel="Предыдущая страница" variant="light"
              onPress={() => changePage(page - 1)} disabled={page === 0} />
            <Text style={styles.muted}>{page + 1} из {productPage.totalPages}</Text>
            <UiButton title="Далее" accessibilityLabel="Следующая страница" variant="light"
              onPress={() => changePage(page + 1)} disabled={page + 1 >= productPage.totalPages} />
          </View>
        ) : null}
      />
      {editor && (
        <AdminCatalogDialog editor={editor} token={token} categories={categories?.data ?? []}
          onClose={() => setEditor(undefined)}
          onSaved={(message) => { setEditor(undefined); setNotice(message); reload(); }} />
      )}
    </SafeAreaView>
  );
}

function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="alert" style={styles.error}>{message}</Text>
      <UiButton title="Повторить" variant="light" onPress={retry} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.light.background },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: 16, gap: 12 },
  header: { gap: 10 },
  actions: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 12,
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: Colors.light.backgroundSelected,
  },
  searchInput: { flex: 1, minHeight: 44, color: Colors.light.text, fontSize: 15 },
  card: { padding: 14, gap: 12, borderRadius: 16, backgroundColor: '#fff', ...Shadows.card },
  cardHeader: { flexDirection: 'row', gap: 12 },
  thumbnail: { width: 52, height: 52, borderRadius: 10, backgroundColor: Colors.light.backgroundElement },
  details: { flex: 1, gap: 4 },
  name: { color: Colors.light.text, fontSize: 17, fontWeight: '700' },
  description: { color: Colors.light.text, fontSize: 14 },
  muted: { color: Colors.light.textSecondary, fontSize: 14 },
  notice: { color: '#236241', fontSize: 14 },
  error: { color: '#a32323', fontSize: 14 },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
