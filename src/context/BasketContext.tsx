import React, { createContext, useContext, useState } from 'react';

export interface BasketItem {
    id: number | string;
    title: string;
    price: number;
    image?: any;
    quantity: number;
}

interface BasketContextType {
    items: BasketItem[];
    addToBasket: (product: any, quantity: number) => void;
    updateQuantity: (id: number | string, delta: number) => void;
    removeFromBasket: (id: number | string) => void;
    totalAmount: number;
}

const BasketContext = createContext<BasketContextType | undefined>(undefined);

export function BasketProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<BasketItem[]>([]);

    // Добавление товара из модалки
    const addToBasket = (product: any, quantity: number) => {
        setItems((prevItems) => {
            const existingIndex = prevItems.findIndex((item) => item.id === product.id);
            if (existingIndex > -1) {
                const updated = [...prevItems];
                updated[existingIndex].quantity += quantity;
                return updated;
            }
            return [
                ...prevItems,
                {
                    id: product.id,
                    title: product.title || product.name,
                    price: product.price,
                    image: product.image || product.imageUrl,
                    quantity,
                },
            ];
        });
    };

    // Изменение количества (+1 / -1)
    const updateQuantity = (id: number | string, delta: number) => {
        setItems((prevItems) =>
            prevItems
                .map((item) => {
                    if (item.id === id) {
                        const newQty = item.quantity + delta;
                        return newQty > 0 ? { ...item, quantity: newQty } : null;
                    }
                    return item;
                })
                .filter(Boolean) as BasketItem[]
        );
    };

    // Удаление товара (крестик)
    const removeFromBasket = (id: number | string) => {
        setItems((prevItems) => prevItems.filter((item) => item.id !== id));
    };

    // Подсчёт итоговой суммы
    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
        <BasketContext.Provider
            value={{ items, addToBasket, updateQuantity, removeFromBasket, totalAmount }}
        >
            {children}
        </BasketContext.Provider>
    );
}

export function useBasket() {
    const context = useContext(BasketContext);
    if (!context) {
        throw new Error('useBasket должен использоваться внутри BasketProvider');
    }
    return context;
}