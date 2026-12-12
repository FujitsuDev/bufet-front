import { Ionicons } from '@expo/vector-icons';
import { getDocumentAsync } from 'expo-document-picker';
import { File as LocalFile } from 'expo-file-system';
import { Image } from 'expo-image';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { UiButton } from '@/components/ui-button';
import { Colors } from '@/constants/theme';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const imageExtensions = /\.(jpe?g|png|webp)$/i;
const maxBytes = 5 * 1024 * 1024;
const web = Platform.OS === 'web';

export type SelectedProductImage = { file: Blob; name: string; uri: string };

export function ProductImageField({ currentUri, selection, disabled, onSelect }: {
  currentUri?: string | null;
  selection?: SelectedProductImage;
  disabled: boolean;
  onSelect: (image?: SelectedProductImage) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const selectedUri = selection?.uri;
  const preview = selectedUri ?? currentUri;

  useEffect(() => {
    if (web && selectedUri) return () => URL.revokeObjectURL(selectedUri);
  }, [selectedUri]);

  function selectFile(file: Blob, name: string, type: string, uri?: string) {
    const knownMime = type && type !== 'application/octet-stream';
    if (knownMime ? !imageTypes.includes(type) : !imageExtensions.test(name)) {
      setError('Выберите изображение в формате JPEG, PNG или WebP.');
    } else if (file.size === 0 || file.size > maxBytes) {
      setError(file.size === 0 ? 'Выбранный файл пуст.' : 'Размер изображения не должен превышать 5 МиБ.');
    } else {
      setError('');
      onSelect({ file, name, uri: uri ?? URL.createObjectURL(file) });
    }
  }

  async function pickImage() {
    if (web) {
      input.current?.click();
      return;
    }
    if (picking) return;
    setPicking(true);
    try {
      const result = await getDocumentAsync({ type: imageTypes, copyToCacheDirectory: true });
      if (!result.canceled) {
        const { uri, name, mimeType } = result.assets[0];
        const file = new LocalFile(uri);
        selectFile(file, name, mimeType || file.type, uri);
      }
    } catch {
      setError('Не удалось открыть выбранное изображение.');
    } finally {
      setPicking(false);
    }
  }

  function dropImage(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (disabled) return;
    const { files } = event.dataTransfer;
    if (files.length > 1) {
      setError('Выберите одно изображение.');
    } else if (files[0]) {
      selectFile(files[0], files[0].name, files[0].type);
    }
  }

  const area = (
    <View style={[styles.area, dragging && !disabled && styles.dragging]}>
      {preview ? (
        <Image source={{ uri: preview }} contentFit="contain" style={styles.preview}
          accessibilityLabel={selection ? 'Предпросмотр нового изображения' : 'Текущее изображение продукта'} />
      ) : (
        <Ionicons name="image-outline" size={26} color={Colors.light.textSecondary} accessible={false} />
      )}
      {selection && <Text style={styles.fileName} numberOfLines={1}>{selection.name}</Text>}
      {!selection && !preview && web && <Text style={styles.hint}>Перетащите изображение сюда</Text>}
      <View style={styles.actions}>
        <UiButton title={preview ? 'Заменить изображение' : 'Выбрать файл'} variant="light"
          disabled={disabled || picking} onPress={pickImage} />
        {selection && (
          <UiButton title="Отменить выбор" variant="light" disabled={disabled}
            onPress={() => { setError(''); onSelect(undefined); }} />
        )}
      </View>
      <Text style={styles.hint}>JPEG, PNG или WebP до 5 МиБ</Text>
    </View>
  );

  return (
    <View style={styles.field}>
      <Text style={styles.label}>Изображение</Text>
      {web ? (
        <div onDragEnter={(event) => {
          event.preventDefault();
          if (Array.from(event.dataTransfer.types).includes('Files')) {
            dragDepth.current += 1;
            setDragging(true);
          }
        }} onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
        }} onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setDragging(false);
        }} onDrop={dropImage}>
          <input ref={input} type="file" accept={imageTypes.join(',')} hidden disabled={disabled}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) selectFile(file, file.name, file.type);
              event.currentTarget.value = '';
            }} />
          {area}
        </div>
      ) : area}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.light.text },
  area: {
    alignItems: 'center', gap: 8, padding: 12, borderWidth: 1, borderStyle: 'dashed',
    borderRadius: 12, borderColor: '#b7b7bd', backgroundColor: Colors.light.background,
  },
  dragging: { backgroundColor: '#fff0ef', borderColor: '#bd3439' },
  preview: { width: '100%', height: 128, borderRadius: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  fileName: { maxWidth: '100%', fontSize: 14, fontWeight: '600', color: Colors.light.text },
  hint: { fontSize: 12, color: Colors.light.textSecondary, textAlign: 'center' },
  error: { color: '#a32323', fontSize: 14 },
});
