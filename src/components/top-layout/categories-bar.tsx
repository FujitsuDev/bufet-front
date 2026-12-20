import { AeroPressReflection } from '@/components/aero-press-reflection';
import { AeroLoading } from '@/components/aero-feedback';
import { AeroCrystal } from '@/components/aero-crystal';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import {
    Platform,
    ScrollView,
    StyleSheet,
    Pressable,
    Vibration,
    View,
} from 'react-native';
import Animated, {
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import { getCategories } from '@/api/categories';
import { Aero, Spacing } from '@/constants/theme';

export interface Category {
    id: number | string;
    name: string;
}

interface CategoriesBarProps {
    onSelectCategory?: (category: Category | null) => void;
    onCategoriesLoaded: (categories: Category[]) => void;
}

const ALL_CATEGORY: Category = { id: 'all', name: 'Все' };

interface CategoryChipProps {
    name: string;
    isSelected: boolean;
    onPress: () => void;
}

// Одна вкладка. Хранит "прогресс" выбора (0 = не выбрана, 1 = выбрана)
// и плавно меняет его, а цвета и индикатор вычисляются из этого прогресса.
export function CategoryChip({ name, isSelected, onPress }: CategoryChipProps) {
    const progress = useSharedValue(isSelected ? 1 : 0);

    useEffect(() => {
        progress.value = withTiming(isSelected ? 1 : 0, { duration: 250 });
    }, [isSelected, progress]);

    const selectedGlass = useAnimatedStyle(() => ({ opacity: progress.value }));

    const textStyle = useAnimatedStyle(() => ({
        color: interpolateColor(progress.value, [0, 1], [Aero.ink, '#103759']),
    }));

    const indicatorStyle = useAnimatedStyle(() => ({
        opacity: progress.value,
        transform: [{ scaleX: progress.value }],
    }));

    return (
        <View style={styles.itemWrapper}>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: isSelected }} onPress={onPress}>
                {({ pressed }) => <View style={styles.chip}>
                    <AeroCrystal cover />
                    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, selectedGlass]}>
                        <AeroCrystal material="lagoon" cover />
                    </Animated.View>
                    <LinearGradient colors={['#fff2eb00', '#f8ebff85', '#f4ffffbd', '#e7fff300']}
                        start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} pointerEvents="none" style={styles.reflection} />
                    <AeroPressReflection pressed={pressed} />
                    <View pointerEvents="none" style={styles.glassRim} />
                    <Animated.Text style={[styles.chipText, textStyle]}>{name}</Animated.Text>
                </View>}
            </Pressable>

            <Animated.View style={[styles.activeIndicator, indicatorStyle]} />
        </View>
    );
}

export function CategoriesBar({ onSelectCategory, onCategoriesLoaded }: CategoriesBarProps) {
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedId, setSelectedId] = useState<number | string>('all');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getCategories()
            .then((data) => {
                if (Array.isArray(data)) {
                    setCategories([ALL_CATEGORY, ...data]);
                    onCategoriesLoaded(data);
                } else {
                    setCategories([ALL_CATEGORY]);
                    onCategoriesLoaded([]);
                }
            })
            .catch((err) => {
                console.error('Ошибка загрузки категорий:', err);
                setCategories([ALL_CATEGORY]);
                onCategoriesLoaded([]);
            })
            .finally(() => setLoading(false));
    }, [onCategoriesLoaded]);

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
                <AeroLoading size="small" />
            </View>
        );
    }

    return (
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
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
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
        borderWidth: 1,
        borderColor: '#79accd',
        boxShadow: '0 1px 3px #377ba23d',
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    reflection: { position: 'absolute', top: 0, right: 4, width: '45%', height: '48%', borderRadius: 16 },
    glassRim: {
        position: 'absolute', top: 1, left: 1, bottom: 1, right: 1, borderRadius: 19,
        borderWidth: 1, borderColor: '#ecfbffd9', borderBottomColor: '#aad8edbf',
    },
    chipText: {
        fontSize: 14,
        fontWeight: '600',
    },
    activeIndicator: {
        marginTop: 6,
        height: 3,
        width: 23,
        backgroundColor: '#4398cf',
        boxShadow: '0 0 5px #73d9ffbd',
        borderRadius: 2,
    },
});
