import { AeroPopover, AeroScrim } from '@/components/aero-popover';
import { AeroIconButton } from '@/components/aero-icon-button';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Aero, Shadows } from '@/constants/theme';

export function AdminDialog({ title, children, busy, onClose }: {
  title: string;
  children: ReactNode;
  busy: boolean;
  onClose: () => void;
}) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => { if (!busy) onClose(); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <AeroScrim />
        <View style={styles.dialog} accessibilityViewIsModal>
          <AeroPopover />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            <AeroIconButton icon="close" label="Закрыть" disabled={busy} hitSlop={8} onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 16, paddingVertical: 24,
  },
  dialog: {
    width: '100%', maxWidth: 460, maxHeight: '100%', padding: 18, gap: 12,
    borderRadius: 20, backgroundColor: Aero.surface, ...Shadows.popover,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, fontSize: 20, fontWeight: '700', color: Aero.ink },
  body: { gap: 12, paddingBottom: 2 },
});
