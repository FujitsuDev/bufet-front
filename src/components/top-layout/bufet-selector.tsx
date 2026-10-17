import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export interface Bufet {
    id: number | string;
    name: string;
}

interface BufetSelectorProps {
    onSelectBufet?: (bufet: Bufet) => void;
}

export function BufetSelector({ onSelectBufet }: BufetSelectorProps) {
    const [bufets, setBufets] = useState<Bufet[]>([]);
    const [selectedBufet, setSelectedBufet] = useState<Bufet | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [modalVisible, setModalVisible] = useState<boolean>(false);

    const fetchBufets = () => {
        setLoading(true);
        setError(null);

        fetch('https://e215102f72d7b594.mokky.dev/cafeteria-list')
            .then((res) => {
                if (!res.ok) {
                    throw new Error('Ошибка сети');
                }
                return res.json();
            })
            .then((data: Bufet[]) => {
                if (Array.isArray(data) && data.length > 0) {
                    setBufets(data);
                    setSelectedBufet(data[0]);
                    onSelectBufet?.(data[0]);
                } else {
                    setError('Йоу, буфеты не найдены');
                }
            })
            .catch((err) => {
                console.error('Ошибка при загрузке буфетов:', err);
                setError('Йоу, нет соединения');
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchBufets();
    }, []);

    const handleSelect = (bufet: Bufet) => {
        setSelectedBufet(bufet);
        setModalVisible(false);
        onSelectBufet?.(bufet);
    };

    if (loading) {
        return (
            <View style={styles.statusContainer}>
                <ActivityIndicator size="small" color="#FF6542" />
            </View>
        );
    }

    if (error) {
        return (
            <TouchableOpacity
                style={styles.statusContainer}
                onPress={fetchBufets}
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
                    {selectedBufet ? selectedBufet.name : 'Выберите буфет'}
                </ThemedText>

            </TouchableOpacity>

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
                    <TouchableWithoutFeedback>
                        <ThemedView style={styles.modalContent}>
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
                                            <Ionicons name="checkmark" size={20} color="#FF6542" />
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

const styles = StyleSheet.create({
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
        color: '#FF6542',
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
        color: '#000000',
    },
    icon: {
        marginLeft: 6,
        marginRight: 5, // примерно ширина одного пробела при шрифте 18
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: Spacing.four,
    },
    modalContent: {
        width: '100%',
        borderRadius: 20,
        padding: Spacing.three,
        backgroundColor: '#FFFFFF',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    modalTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: Spacing.two,
        textAlign: 'center',
        color: '#8E8E93',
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
        backgroundColor: '#FFF5F2',
    },
    optionPressed: {
        opacity: 0.7,
    },
    optionText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#000000',
    },
    optionTextSelected: {
        color: '#FF6542',
        fontWeight: '600',
    },
});