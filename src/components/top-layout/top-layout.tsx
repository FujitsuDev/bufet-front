import { AeroOrb } from '@/components/aero-orb';
import { AeroHeaderSurface } from '@/components/aero-header-surface';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Aero, Shadows, Spacing } from '@/constants/theme';

import { Bufet, BufetSelector } from './bufet-selector';
import { CategoriesBar, Category } from './categories-bar';
import { SearchBar } from './search-bar';

interface TopLayoutProps {
    onCategoriesLoaded: (categories: Category[]) => void;
    hidden: SharedValue<number>;
    upperHeight: SharedValue<number>;
    onHeight: (height: number) => void;
    onSearchFocusChange: (focused: boolean) => void;
    onSelectBufet?: (bufet: Bufet) => void;
    onSearchChange?: (text: string) => void;
    onSelectCategory?: (category: Category | null) => void;
}

export function TopLayout({
                              hidden, upperHeight, onHeight, onSearchFocusChange, onCategoriesLoaded,
                              onSelectBufet,
                              onSearchChange,
                              onSelectCategory,
                          }: TopLayoutProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const insets = useSafeAreaInsets();
    const [upper, setUpper] = useState(0);
    const [categories, setCategories] = useState(0);
    const top = insets.top + Spacing.two;
    useEffect(() => {
        upperHeight.set(upper);
    }, [upper, upperHeight]);
    useEffect(() => {
        if (upper && categories) onHeight(top + upper + categories + Spacing.three);
    }, [upper, categories, top, onHeight]);
    const movement = useAnimatedStyle(() => ({ transform: [{ translateY: -hidden.get() }] }));

    const handleSearchChange = (text: string) => {
        setSearchQuery(text);
        onSearchChange?.(text);
    };

    return (
        <View pointerEvents="box-none" style={styles.overlay}>
        <View pointerEvents="none" style={[styles.statusBackground, { height: top }]} />
        <View pointerEvents="box-none" style={styles.viewport}>
        <Animated.View style={[styles.shadow, movement]}>
            <View
                style={[
                    styles.content,
                    { paddingLeft: insets.left + Spacing.three, paddingRight: insets.right + Spacing.three },
                ]}
            >
                <AeroHeaderSurface radius={0} />
                <View>
                    <View style={styles.upper} onLayout={(event) => setUpper(event.nativeEvent.layout.height)}>
                        <BufetSelector onSelectBufet={onSelectBufet} />
                        <SearchBar value={searchQuery} onChangeText={handleSearchChange} onFocusChange={onSearchFocusChange} />
                        <View style={styles.categoryTitle}>
                            <AeroOrb icon="grid-outline" size={25} />
                            <Text style={CategoryHeadingStyle}>Категории</Text>
                        </View>
                    </View>
                </View>
                <View onLayout={(event) => setCategories(event.nativeEvent.layout.height)}>
                    <CategoriesBar onSelectCategory={onSelectCategory} onCategoriesLoaded={onCategoriesLoaded} />
                </View>
            </View>
        </Animated.View>
        </View>
        </View>
    );
}

export const CategoryHeadingStyle = { fontSize: 18, fontWeight: '700', color: Aero.ink } as const;
const styles = StyleSheet.create({
    viewport: { overflow: 'hidden' },
    overlay: { position: 'absolute', top: 0, left: 0, right: 0 },
    statusBackground: { backgroundColor: Aero.card },
    upper: { flexShrink: 0, gap: 8, paddingBottom: 20 },
    categoryTitle: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 7 },
    shadow: {
        backgroundColor: Aero.card,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        ...Shadows.header,
    },
    content: {
        paddingHorizontal: Spacing.three,
        paddingBottom: Spacing.three,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        overflow: 'hidden',
    },
});
