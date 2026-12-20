import { AeroOrb } from '@/components/aero-orb';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { Aero, AeroField, Spacing } from '@/constants/theme';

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
    const [focused, setFocused] = useState(false);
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
        <View style={[styles.container, focused && styles.focused]}>
            <LinearGradient colors={focused ? ['#a7d6ef', '#e9f9ff', '#fafeff', '#cceafb'] : ['#b5d8ed', '#e7f7ff', '#fafcff', '#d2eafb']}
                locations={[0, 0.20, 0.52, 1]} pointerEvents="none" style={StyleSheet.absoluteFill} />
            <AeroOrb icon="search-outline" size={27} />
            <TextInput
                accessibilityLabel={placeholder}
                style={[styles.input, value.length === 0 && styles.inputPlaceholder]}
                value={value}
                onChangeText={onChangeText}
                onFocus={() => { setFocused(true); triggerHaptic(); onFocusChange?.(true); }}
                onBlur={() => { setFocused(false); onFocusChange?.(false); }}
                placeholder={placeholder}
                placeholderTextColor="#4c7085"
                returnKeyType="search"
                autoCapitalize="none"
                clearButtonMode="never"
            />
            {value.length > 0 && (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Очистить поиск"
                    onPress={handleClear} style={styles.clearButton} hitSlop={6}>
                    <Ionicons name="close-circle" size={18} color="#236b91" />
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        ...AeroField,
        borderRadius: 16,
        overflow: 'hidden',
        paddingHorizontal: 9,
        gap: 9,
        height: 41,
        marginVertical: Spacing.two,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: Aero.ink,
        paddingVertical: 0,
    },
    // Применяется, пока поле пустое, то есть жирным становится только надпись "Поиск"
    inputPlaceholder: {
        fontWeight: '500',
    },
    focused: {
        borderColor: '#398cbd',
        boxShadow: '0 0 7px #70c4f780, inset 0 1px 5px #347fa648',
    },
    clearButton: {
        padding: 4,
        marginLeft: 4,
    },
});
