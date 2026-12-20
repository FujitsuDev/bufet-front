import { AeroPopover, AeroScrim } from '@/components/aero-popover';
import { AeroLoading } from '@/components/aero-feedback';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';

import { getBufets } from '@/api/bufets';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Aero, Shadows, Spacing } from '@/constants/theme';

export interface Bufet {
    id: number | string;
    name: string;
    status?: 'open' | 'break' | 'closed';
    closesAt?: string | null;
}

interface BufetSelectorProps {
    onSelectBufet?: (bufet: Bufet) => void;
}

export function BufetSelector({ onSelectBufet }: BufetSelectorProps) {
    const [bufets, setBufets] = useState<Bufet[]>([]);
    const [selectedId, setSelectedId] = useState<Bufet['id']>();
    const selection = useRef<Bufet['id'] | undefined>(undefined);
    const notifySelection = useRef(onSelectBufet);
    const reload = useRef<(() => Promise<void>) | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [modalVisible, setModalVisible] = useState<boolean>(false);

    useEffect(() => {
        notifySelection.current = onSelectBufet;
    }, [onSelectBufet]);

    useFocusEffect(useCallback(() => {
        const abort = new AbortController();
        let pending = false;
        const load = async () => {
            if (pending) return;
            pending = true;
            try {
                const data = await getBufets(abort.signal);
                if (abort.signal.aborted) return;
                setBufets(data);
                const match = data.find((item) => item.id === selection.current) ?? data[0];
                if (match) {
                    selection.current = match.id;
                    setSelectedId(match.id);
                    notifySelection.current?.(match);
                }
                setError(match ? null : 'Буфеты не найдены');
            } catch {
                if (!abort.signal.aborted && selection.current === undefined) setError('Нет соединения');
            } finally {
                pending = false;
                if (!abort.signal.aborted) setLoading(false);
            }
        };
        reload.current = load;
        void load();
        const timer = setInterval(() => void load(), 30000);
        return () => { reload.current = null; abort.abort(); clearInterval(timer); };
    }, []));

    const selectedBufet = bufets.find((item) => item.id === selectedId);

    const handleSelect = (bufet: Bufet) => {
        selection.current = bufet.id;
        setSelectedId(bufet.id);
        setModalVisible(false);
        onSelectBufet?.(bufet);
    };

    if (loading) {
        return (
            <View style={styles.statusContainer}>
                <AeroLoading size="small" />
            </View>
        );
    }

    if (error) {
        return (
            <TouchableOpacity
                style={styles.statusContainer}
                onPress={() => { setLoading(true); setError(null); void reload.current?.(); }}
                activeOpacity={0.7}
            >
                <Ionicons name="wifi-outline" size={16} color="#FF6542" style={{ marginRight: 6 }} />
                <ThemedText style={styles.errorText}>{error} (нажмите, чтобы повторить)</ThemedText>
            </TouchableOpacity>
        );
    }

    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={styles.triggerButton}
                activeOpacity={0.7}
                onPress={() => setModalVisible(true)}
            >
                <Ionicons name="chevron-down" size={18} color="#000" style={styles.icon} />
                <ThemedText style={styles.triggerText}>
                    {selectedBufet?.name ?? 'Выберите буфет'}
                </ThemedText>

            </TouchableOpacity>
            {selectedBufet && <BufetStatus bufet={selectedBufet} />}

            <Modal
                visible={modalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setModalVisible(false)}
                >
                    <AeroScrim />
                    <TouchableWithoutFeedback>
                        <ThemedView style={styles.modalContent}>
                            <AeroPopover />
                            <ThemedText style={styles.modalTitle}>Выберите буфет</ThemedText>

                            {bufets.map((item) => {
                                const isSelected = selectedBufet?.id === item.id;
                                return (
                                    <Pressable
                                        key={item.id}
                                        style={({ pressed }) => [
                                            styles.optionItem,
                                            isSelected && styles.optionItemSelected,
                                            pressed && styles.optionPressed,
                                        ]}
                                        onPress={() => handleSelect(item)}
                                    >
                                        <ThemedText
                                            style={[
                                                styles.optionText,
                                                isSelected && styles.optionTextSelected,
                                            ]}
                                        >
                                            {item.name}
                                        </ThemedText>
                                        {isSelected && (
                                            <Ionicons name="checkmark" size={20} color="#227340" />
                                        )}
                                    </Pressable>
                                );
                            })}
                        </ThemedView>
                    </TouchableWithoutFeedback>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}

const closingTime = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow',
});

function BufetStatus({ bufet }: { bufet: Bufet }) {
    const end = bufet.closesAt ? new Date(bufet.closesAt) : null;
    const status = bufet.status;
    if (!status) return null;
    const text = status === 'break' ? 'На перерыве' : status === 'closed' ? 'Не работает'
        : end && Number.isFinite(end.getTime()) ? `Открыт до ${closingTime.format(end)}` : 'Открыт';
    return <ThemedText style={[styles.status, statusColors[status]]}>{text}</ThemedText>;
}

const statusColors = StyleSheet.create({
    open: { color: '#23743c' },
    break: { color: '#926600' },
    closed: { color: '#bd333a' },
});

const styles = StyleSheet.create({
    status: { fontSize: 12, lineHeight: 16, fontWeight: '400', marginBottom: 2 },
    container: {
        alignItems: 'center',
        marginVertical: Spacing.one,
    },
    statusContainer: {
        height: 40,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: Spacing.one,
    },
    errorText: {
        fontSize: 14,
        color: '#17577c',
        fontWeight: '500',
    },
    triggerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 6,
        paddingHorizontal: 12,
    },
    triggerText: {
        fontSize: 18,
        fontWeight: '600',
        color: Aero.ink,
    },
    icon: {
        marginLeft: 6,
        marginRight: 5, // примерно ширина одного пробела при шрифте 18
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: Spacing.four,
    },
    modalContent: {
        width: '100%',
        borderRadius: 20,
        padding: Spacing.three,
        backgroundColor: Aero.surface,
        ...Shadows.popover,
    },
    modalTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: Spacing.two,
        textAlign: 'center',
        color: Aero.ink,
    },
    optionItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: Spacing.two,
        borderRadius: 12,
    },
    optionItemSelected: {
        backgroundColor: '#d8edf9',
    },
    optionPressed: {
        opacity: 0.7,
    },
    optionText: {
        fontSize: 16,
        fontWeight: '500',
        color: Aero.ink,
    },
    optionTextSelected: {
        color: '#17577c',
        fontWeight: '600',
    },
});
