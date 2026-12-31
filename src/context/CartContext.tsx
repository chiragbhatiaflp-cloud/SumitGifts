'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export interface CartItem {
  key: string;
  id: string;
  name: string;
  price: number;
  thumb: string;
  qty: number;
  customNote?: string;
  designUrl?: string;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, 'key'>) => void;
  updateQty: (key: string, delta: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'sumit_gifts_cart_v1';
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.filter((i) => i && i.qty > 0));
      }
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addItem = (item: Omit<CartItem, 'key'>) => {
    const key =
      item.id +
      (item.customNote ? `::${item.customNote}` : '') +
      (item.designUrl ? '::design' : '');
    const existing = items.find((i) => i.key === key);
    if (existing) {
      persist(items.map((i) => (i.key === key ? { ...i, qty: i.qty + item.qty } : i)));
    } else {
      persist([...items, { ...item, key }]);
    }
  };

  const updateQty = (key: string, delta: number) => {
    persist(
      items
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeItem = (key: string) => {
    persist(items.filter((i) => i.key !== key));
  };

  const clearCart = () => persist([]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + Number(i.price || 0) * i.qty, 0);

  return (
    <CartContext.Provider value={{ items, count, subtotal, addItem, updateQty, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
