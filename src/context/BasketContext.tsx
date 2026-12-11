import React, { createContext, useContext, useRef, useState } from 'react';

import type { Product } from '@/components/product-card';

export interface BasketItem extends Product {
  quantity: number;
}

interface BasketContextType {
  items: BasketItem[];
  addToBasket: (product: Product, quantity: number) => string | undefined;
  updateQuantity: (id: number, delta: number) => void;
  removeFromBasket: (id: number) => void;
  refreshPricesAndStock: (menu: Product[]) => void;
  checkoutBusy: boolean;
  setCheckoutBusy: (busy: boolean) => void;
  clearBasket: () => void;
  checkoutKey: (fingerprint: string) => string;
  forgetCheckoutKey: (fingerprint: string) => void;
  totalAmount: number;
}

const BasketContext = createContext<BasketContextType | undefined>(undefined);

export function BasketProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<BasketItem[]>([]);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const attempts = useRef(new Map<string, string>());

  function checkoutKey(fingerprint: string) {
    const existing = attempts.current.get(fingerprint);
    if (existing) return existing;
    const key = `bufet-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    attempts.current.set(fingerprint, key);
    return key;
  }

  function addToBasket(product: Product, quantity: number) {
    if (checkoutBusy) return 'Подожди завершения оформления.';
    if (items.length && items[0].cafeteriaId !== product.cafeteriaId) {
      return 'В корзине товары из другого буфета. Оформи их или убери из корзины.';
    }
    const existing = items.find((item) => item.id === product.id);
    if ((existing?.quantity ?? 0) + quantity > product.availableCount) {
      return `Доступно ${product.availableCount} шт.`;
    }
    setItems((previous) => {
      const current = previous.find((item) => item.id === product.id);
      if (current) {
        return previous.map((item) => item.id === current.id
          ? { ...product, quantity: Math.min(item.quantity + quantity, product.availableCount) }
          : item);
      }
      return [...previous, { ...product, quantity }];
    });
  }

  function updateQuantity(id: number, delta: number) {
    if (checkoutBusy) return;
    setItems((previous) => previous.flatMap((item) => {
      if (item.id !== id) return [item];
      const quantity = Math.min(item.availableCount, item.quantity + delta);
      return quantity > 0 ? [{ ...item, quantity }] : [];
    }));
  }

  function removeFromBasket(id: number) {
    if (!checkoutBusy) setItems((previous) => previous.filter((item) => item.id !== id));
  }

  function refreshPricesAndStock(menu: Product[]) {
    const positions = new Map(menu.map((product) => [product.productId, product]));
    setItems((previous) => previous.flatMap((item) => {
      const current = positions.get(item.productId);
      if (!current || current.availableCount === 0) return [];
      return [{
        ...current,
        cafeteriaName: item.cafeteriaName,
        quantity: Math.min(item.quantity, current.availableCount),
      }];
    }));
  }

  const totalAmount = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100;

  return (
    <BasketContext.Provider value={{
      items, addToBasket, updateQuantity, removeFromBasket, refreshPricesAndStock, totalAmount,
      checkoutBusy, setCheckoutBusy, clearBasket: () => setItems([]), checkoutKey,
      forgetCheckoutKey: (fingerprint) => { attempts.current.delete(fingerprint); },
    }}>
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket() {
  const context = useContext(BasketContext);
  if (!context) throw new Error('useBasket должен использоваться внутри BasketProvider');
  return context;
}
