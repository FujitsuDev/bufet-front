import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Bufet, BufetSelector } from './bufet-selector';
import { CategoriesBar, Category } from './categories-bar';
import { SearchBar } from './search-bar';

interface TopLayoutProps {
    onSelectBufet?: (bufet: Bufet) => void;
    onSearchChange?: (text: string) => void;
    onSelectCategory?: (category: Category | null) => void;
}

export function TopLayout({
                              onSelectBufet,
                              onSearchChange,
                              onSelectCategory,
                          }: TopLayoutProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const insets = useSafeAreaInsets();
    const theme = useTheme();

    const handleSearchChange = (text: string) => {
        setSearchQuery(text);
        onSearchChange?.(text);
    };

    return (
        <View style={[styles.shadow, { backgroundColor: theme.menuBar }]}>
            <View
                style={[
                    styles.content,
                    { backgroundColor: theme.menuBar, paddingTop: insets.top + Spacing.two },
                ]}
            >
                <BufetSelector onSelectBufet={onSelectBufet} />
                <SearchBar value={searchQuery} onChangeText={handleSearchChange} />
                <CategoriesBar onSelectCategory={onSelectCategory} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    shadow: {
        width: '100%',
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        shadowColor: Platform.select({ android: '#9A9A9A', default: '#000' }),
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        marginBottom: Spacing.two,
    },
    content: {
        paddingHorizontal: Spacing.three,
        paddingBottom: Spacing.three,
        gap: 16,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        overflow: 'hidden',
    },
});
