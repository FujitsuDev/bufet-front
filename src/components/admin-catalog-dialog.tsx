import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { adminCategories, adminProducts, type AdminProduct } from '@/api/admin';
import type { CategoryDto } from '@/api/categories';
import { ApiError } from '@/api/client';
import { AdminDialog } from '@/components/admin-dialog';
import { ProductImageField, type SelectedProductImage } from '@/components/product-image-field';
import { UiButton } from '@/components/ui-button';
import { Colors } from '@/constants/theme';

export type CatalogEditor =
  | { kind: 'product'; item?: AdminProduct }
  | { kind: 'category'; item?: CategoryDto }
  | { kind: 'delete'; entry: 'product' | 'category'; id: number; name: string };

export function catalogError(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 401) return 'Сеанс закончился. Войдите снова.';
  if (error.status === 403) return 'Недостаточно прав для этой операции.';
  if (error.status === 413) return 'Размер изображения не должен превышать 5 МиБ.';
  if (error.status === 415) return 'Выберите изображение в формате JPEG, PNG или WebP.';
  if (error.status === 503 && error.code === 'STORAGE_UNAVAILABLE') return 'Хранилище изображений временно недоступно. Повторите сохранение.';
  if ([400, 409, 422].includes(error.status) && error.message !== `Ошибка сервера: ${error.status}`) {
    return error.message;
  }
  return fallback;
}

function initialCategoryId(editor: CatalogEditor, categories: CategoryDto[]) {
  if (editor.kind !== 'product' || !editor.item?.categoryTitle) return undefined;
  const matches = categories.filter(({ title }) => title === editor.item?.categoryTitle);
  return matches.length === 1 ? matches[0].id : undefined;
}

export function AdminCatalogDialog({ editor, token, categories, onClose, onSaved }: {
  editor: CatalogEditor;
  token: string;
  categories: CategoryDto[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const deleting = editor.kind === 'delete';
  const product = editor.kind === 'product';
  const [name, setName] = useState(() => {
    if (editor.kind === 'product') return editor.item?.name ?? '';
    if (editor.kind === 'category') return editor.item?.title ?? '';
    return '';
  });
  const [description, setDescription] = useState(deleting ? '' : editor.item?.description ?? '');
  const [image, setImage] = useState<SelectedProductImage>();
  const [categoryId, setCategoryId] = useState(() => initialCategoryId(editor, categories));
  const [showCategories, setShowCategories] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const selectedCategory = categories.find(({ id }) => id === categoryId);
  const titleCounts = new Map<string, number>();
  for (const { title } of categories) {
    titleCounts.set(title, (titleCounts.get(title) ?? 0) + 1);
  }

  function categoryLabel(category: CategoryDto) {
    return (titleCounts.get(category.title) ?? 0) > 1
      ? `${category.title} · №${category.id}`
      : category.title;
  }

  async function submit() {
    if (submitting.current) return;
    const trimmedName = name.trim();
    if (!deleting && !trimmedName) {
      setError('Введите название.');
      return;
    }
    if ([trimmedName, description.trim()].some((value) => value.length > 255)) {
      setError('Поля должны содержать не более 255 символов.');
      return;
    }
    if (product && !selectedCategory) {
      setError('Выберите категорию продукта.');
      return;
    }

    submitting.current = true;
    setBusy(true);
    setError('');
    let message: string;
    try {
      if (editor.kind === 'delete') {
        const api = editor.entry === 'product' ? adminProducts : adminCategories;
        await api.remove(token, editor.id);
        message = editor.entry === 'product' ? 'Продукт удалён' : 'Категория удалена';
      } else if (editor.kind === 'product' && selectedCategory) {
        await adminProducts.save(token, {
          name: trimmedName,
          categoryId: selectedCategory.id,
          description: description.trim(),
        }, editor.item?.id, image);
        message = editor.item ? 'Продукт обновлён' : 'Продукт добавлен';
      } else if (editor.kind === 'category') {
        await adminCategories.save(token, {
          title: trimmedName, description: description.trim(),
        }, editor.item?.id);
        message = editor.item ? 'Категория обновлена' : 'Категория добавлена';
      } else {
        return;
      }
    } catch (failure) {
      const fallback = deleting ? 'Не удалось удалить запись.' : 'Не удалось сохранить изменения.';
      setError(catalogError(failure, fallback));
      return;
    } finally {
      submitting.current = false;
      setBusy(false);
    }
    onSaved(message);
  }

  const subject = (deleting ? editor.entry === 'product' : product) ? 'продукт' : 'категорию';
  const title = deleting ? `Удалить ${subject}?` : `${editor.item ? 'Изменить' : 'Добавить'} ${subject}`;
  const action = deleting ? (busy ? 'Удаляем…' : 'Удалить') : (busy ? 'Сохраняем…' : 'Сохранить');

  return (
    <AdminDialog title={title} busy={busy} onClose={onClose} footer={
      <>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <UiButton title={action} disabled={busy} onPress={submit} />
      </>
    }>
      {deleting ? (
        <Text style={styles.label}>{editor.name}</Text>
      ) : (
        <>
          <CatalogField label="Название" value={name} onChangeText={setName} editable={!busy} />
          {product && (
            <View style={styles.field}>
              <Text style={styles.label}>Категория</Text>
              <UiButton title={selectedCategory ? categoryLabel(selectedCategory) : 'Выбрать категорию'}
                variant="light" disabled={busy} accessibilityState={{ expanded: showCategories }}
                onPress={() => setShowCategories(!showCategories)} />
              {showCategories && categories.map((category) => (
                <UiButton key={category.id} title={categoryLabel(category)}
                  variant={category.id === categoryId ? 'black' : 'light'} disabled={busy}
                  accessibilityState={{ selected: category.id === categoryId }}
                  onPress={() => { setCategoryId(category.id); setShowCategories(false); }} />
              ))}
            </View>
          )}
          <CatalogField label="Описание" value={description} onChangeText={setDescription}
            multiline editable={!busy} />
          {product && (
            <ProductImageField currentUri={editor.item?.pictureUrl} selection={image}
              disabled={busy} onSelect={setImage} />
          )}
        </>
      )}
    </AdminDialog>
  );
}

function CatalogField({ label, multiline, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...input} accessibilityLabel={label} maxLength={255} multiline={multiline}
        style={[styles.input, multiline && styles.multiline]} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.light.text },
  input: {
    minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
    color: Colors.light.text, backgroundColor: Colors.light.backgroundElement,
  },
  multiline: { minHeight: 74, textAlignVertical: 'top' },
  error: { color: '#a32323', fontSize: 14 },
});
