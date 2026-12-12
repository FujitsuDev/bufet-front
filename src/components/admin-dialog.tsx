import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Shadows } from '@/constants/theme';

export function AdminDialog({ title, children, footer, busy, onClose }: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  busy: boolean;
  onClose: () => void;
}) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => { if (!busy) onClose(); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Закрыть" disabled={busy}
              hitSlop={8} onPress={onClose} style={styles.close}>
              <Ionicons name="close" size={24} color="#161616" />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: '#0005', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 16, paddingVertical: 24,
  },
  dialog: {
    width: '100%', maxWidth: 460, maxHeight: '100%', padding: 18, gap: 12,
    borderRadius: 20, backgroundColor: '#fff', ...Shadows.popover,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, fontSize: 20, fontWeight: '700', color: '#161616' },
  close: { width: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  body: { gap: 12, paddingBottom: 2 },
});
