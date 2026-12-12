import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { Spacing } from '@/constants/theme';

interface SearchBarProps {
    value: string;
    onChangeText: (text: string) => void;
    onFocusChange?: (focused: boolean) => void;
    placeholder?: string;
}

export function SearchBar({
                              value,
                              onChangeText,
                              onFocusChange,
                              placeholder = 'Поиск',
                          }: SearchBarProps) {
    const triggerHaptic = () => {
        try {
            Haptics.selectionAsync();
        } catch {
        }
    };

    const handleClear = () => {
        triggerHaptic();
        onChangeText('');
    };

    return (
        <View style={styles.container}>
            <TextInput
                style={[styles.input, value.length === 0 && styles.inputPlaceholder]}
                value={value}
                onChangeText={onChangeText}
                onFocus={() => { triggerHaptic(); onFocusChange?.(true); }}
                onBlur={() => onFocusChange?.(false)}
                placeholder={placeholder}
                placeholderTextColor="#8E8E93"
                returnKeyType="search"
                autoCapitalize="none"
                clearButtonMode="never"
            />
            {value.length > 0 ? (
                <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
                    <Ionicons name="close-circle" size={18} color="#C7C7CC" />
                </TouchableOpacity>
            ) : (
                <Ionicons name="search" size={20} color="#8E8E93" style={styles.searchIcon} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
        borderRadius: 12,
        paddingHorizontal: 16,
        height: 41,
        marginVertical: Spacing.two,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#000000',
        paddingVertical: 0,
    },
    // Применяется, пока поле пустое, то есть жирным становится только надпись "Поиск"
    inputPlaceholder: {
        fontWeight: '500',
    },
    searchIcon: {
        marginLeft: 8,
    },
    clearButton: {
        padding: 4,
        marginLeft: 4,
    },
});
