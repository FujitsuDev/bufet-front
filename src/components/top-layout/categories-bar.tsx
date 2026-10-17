import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    Vibration,
    View,
} from 'react-native';
import Animated, {
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

export interface Category {
    id: number | string;
    name: string;
}

interface CategoriesBarProps {
    onSelectCategory?: (category: Category | null) => void;
}

const ALL_CATEGORY: Category = { id: 'all', name: 'Все' };

interface CategoryChipProps {
    name: string;
    isSelected: boolean;
    onPress: () => void;
}

// Одна вкладка. Хранит "прогресс" выбора (0 = не выбрана, 1 = выбрана)
// и плавно меняет его, а цвета и индикатор вычисляются из этого прогресса.
function CategoryChip({ name, isSelected, onPress }: CategoryChipProps) {
    const progress = useSharedValue(isSelected ? 1 : 0);

    useEffect(() => {
        progress.value = withTiming(isSelected ? 1 : 0, { duration: 250 });
    }, [isSelected, progress]);

    const chipStyle = useAnimatedStyle(() => ({
        backgroundColor: interpolateColor(progress.value, [0, 1], ['#F2F2F7', '#000000']),
    }));

    const textStyle = useAnimatedStyle(() => ({
        color: interpolateColor(progress.value, [0, 1], ['#000000', '#FFFFFF']),
    }));

    const indicatorStyle = useAnimatedStyle(() => ({
        opacity: progress.value,
        transform: [{ scaleX: progress.value }],
    }));

    return (
        <View style={styles.itemWrapper}>
            <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
                <Animated.View style={[styles.chip, chipStyle]}>
                    <Animated.Text style={[styles.chipText, textStyle]}>{name}</Animated.Text>
                </Animated.View>
            </TouchableOpacity>

            <Animated.View style={[styles.activeIndicator, indicatorStyle]} />
        </View>
    );
}

export function CategoriesBar({ onSelectCategory }: CategoriesBarProps) {
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedId, setSelectedId] = useState<number | string>('all');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('https://e215102f72d7b594.mokky.dev/categories')
            .then((res) => res.json())
            .then((data: Category[]) => {
                if (Array.isArray(data)) {
                    setCategories([ALL_CATEGORY, ...data]);
                } else {
                    setCategories([ALL_CATEGORY]);
                }
            })
            .catch((err) => {
                console.error('Ошибка загрузки категорий:', err);
                setCategories([ALL_CATEGORY]);
            })
            .finally(() => setLoading(false));
    }, []);

    const triggerHaptic = () => {
        try {
            Haptics.selectionAsync();
        } catch {
            if (Platform.OS === 'ios') {
                Vibration.vibrate([0, 50]);
            } else {
                Vibration.vibrate(50);
            }
        }
    };

    const handleSelect = (category: Category) => {
        triggerHaptic();
        setSelectedId(category.id);
        onSelectCategory?.(category.id === 'all' ? null : category);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#FF6542" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Категории</ThemedText>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {categories.map((item) => (
                    <CategoryChip
                        key={item.id}
                        name={item.name}
                        isSelected={selectedId === item.id}
                        onPress={() => handleSelect(item)}
                    />
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: Spacing.one,
    },
    loadingContainer: {
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000000',
        marginBottom: 20,
    },
    scrollContent: {
        paddingRight: Spacing.two,
        alignItems: 'flex-start',
    },
    itemWrapper: {
        alignItems: 'center',
        marginRight: 8,
    },
    chip: {
        paddingVertical: 7,
        paddingHorizontal: 16,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    chipText: {
        fontSize: 14,
        fontWeight: '600',
    },
    activeIndicator: {
        marginTop: 6,
        height: 3,
        width: 23,
        backgroundColor: '#FF3B30',
        borderRadius: 2,
    },
});