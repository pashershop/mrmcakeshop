import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useStorefront } from '@/src/context/StorefrontContext';
import { CakeSizeLabel, CartItem, EggOption, Product } from '@/src/types';

const CART_STORAGE_KEY = 'maison_cake_cart_v1';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  deliveryCharge: number;
  estimatedTotal: number;
  addItem: (
    product: Product,
    size: CakeSizeLabel,
    flavour: string,
    eggOption: EggOption,
    quantity?: number,
    overridePrice?: number
  ) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  updateItemSize: (itemId: string, newSize: CakeSizeLabel) => void;
  clearCart: () => void;
  toastMessage: string | null;
  dismissToast: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function buildCartItemId(
  productId: string,
  size: CakeSizeLabel,
  flavour: string,
  eggOption: EggOption
): string {
  return `${productId}::${size}::${flavour}::${eggOption}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { products, shopSettings } = useStorefront();

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage write errors
    }
  }, [items]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const addItem = (
    product: Product,
    size: CakeSizeLabel,
    flavour: string,
    eggOption: EggOption,
    quantity = 1,
    overridePrice?: number
  ) => {
    const sizeOption = product.sizes.find((s) => s.size === size) ?? product.sizes[0];
    const unitPrice = typeof overridePrice === 'number' ? overridePrice : sizeOption.price;
    const id = buildCartItemId(product.id, sizeOption.size, flavour, eggOption);

    setItems((prev) => {
      const existing = prev.find((item) => item.id === id);
      if (existing) {
        return prev.map((item) =>
          item.id === id ? { ...item, unitPrice, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          id,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.images[0],
          size: sizeOption.size,
          flavour,
          eggOption,
          unitPrice,
          quantity,
        },
      ];
    });

    setToastMessage(`Added ${product.name} (${sizeOption.size}) to your bag.`);
  };

  const removeItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, quantity } : item))
    );
  };

  const updateItemSize = (itemId: string, newSize: CakeSizeLabel) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === itemId);
      if (!target) return prev;
      const product = products.find((p) => p.id === target.productId);
      const matchedSize = product?.sizes.find((s) => s.size === newSize);
      const nextPrice = matchedSize ? matchedSize.price : target.unitPrice;
      const nextId = buildCartItemId(
        target.productId,
        newSize,
        target.flavour,
        target.eggOption
      );

      if (nextId === itemId) return prev;

      const duplicate = prev.find((item) => item.id === nextId);
      if (duplicate) {
        return prev
          .filter((item) => item.id !== itemId)
          .map((item) =>
            item.id === nextId
              ? { ...item, quantity: item.quantity + target.quantity }
              : item
          );
      }

      return prev.map((item) =>
        item.id === itemId
          ? { ...item, id: nextId, size: newSize, unitPrice: nextPrice }
          : item
      );
    });
  };

  const clearCart = () => setItems([]);

  const { itemCount, subtotal, deliveryCharge, estimatedTotal } = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const sub = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const insideFee =
      shopSettings.delivery_settings.inside_delivery_charge_bdt ??
      shopSettings.delivery_settings.standard_fee_bdt;
    const freeAbove = shopSettings.delivery_settings.free_above_bdt;
    const fee =
      items.length === 0
        ? 0
        : freeAbove > 0 && sub >= freeAbove
        ? 0
        : insideFee;
    return {
      itemCount: count,
      subtotal: sub,
      deliveryCharge: fee,
      estimatedTotal: sub + fee,
    };
  }, [items, shopSettings]);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        deliveryCharge,
        estimatedTotal,
        addItem,
        removeItem,
        updateQuantity,
        updateItemSize,
        clearCart,
        toastMessage,
        dismissToast: () => setToastMessage(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
