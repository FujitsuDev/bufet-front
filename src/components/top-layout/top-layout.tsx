import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

import { Bufet, BufetSelector } from './bufet-selector';
import { CategoriesBar, Category } from './categories-bar';
import { SearchBar } from './search-bar';

interface TopLayoutProps {
    onSelectBufet?: (bufet: Bufet) => void;
    onSearchChange?: (text: string) => void;
    onSelectCategory?: (category: Category | null) => void;
    refreshKey?: number;
}

export function TopLayout({
                              onSelectBufet,
                              onSearchChange,
                              onSelectCategory,
                              refreshKey,
                          }: TopLayoutProps) {
    const [searchQuery, setSearchQuery] = useState('');

    const handleSearchChange = (text: string) => {
        setSearchQuery(text);
        onSearchChange?.(text);
    };

    return (
        <ThemedView style={styles.container}>
            <BufetSelector onSelectBufet={onSelectBufet} />
            <SearchBar value={searchQuery} onChangeText={handleSearchChange} />
            <CategoriesBar onSelectCategory={onSelectCategory} refreshKey={refreshKey} />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#FFFFFF',
        paddingVertical: Spacing.three,
        paddingHorizontal: Spacing.two,
        width: '100%',
        borderRadius: 16,
        marginBottom: Spacing.two,
        gap: 16,
    },
});