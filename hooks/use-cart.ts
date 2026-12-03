import { useState, useEffect, useCallback } from 'react';
import {
  getCart,
  saveCart,
  addToCart as addToCartFn,
  removeFromCart as removeFromCartFn,
  updateCartQuantity as updateQtyFn,
  clearCart as clearCartFn,
  getCartTotal,
  getCartCount,
  AddToCartOptions,
} from '@/lib/cart-store';
import { CartItem, Product, ProductVariation } from '@/lib/types';

export function useCart() {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    const localCart = getCart();
    setCart(localCart);

    // Hydrate from DB-backed session cart if localStorage is empty
    if (localCart.length === 0) {
      fetch('/api/cart')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.items && Array.isArray(data.items) && data.items.length > 0 && getCart().length === 0) {
            saveCart(data.items, true);
          }
        })
        .catch(() => {});
    }

    const handler = () => setCart(getCart());
    window.addEventListener('cart-updated', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('cart-updated', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  const addToCart = useCallback(
    (product: Product, qty: number, variationOrOptions?: ProductVariation | AddToCartOptions) => {
      addToCartFn(product, qty, variationOrOptions);
    },
    []
  );

  const removeFromCart = useCallback((idOrKey: string, variationId?: string) => {
    removeFromCartFn(idOrKey, variationId);
  }, []);

  const updateQuantity = useCallback((idOrKey: string, qty: number, variationId?: string) => {
    updateQtyFn(idOrKey, qty, variationId);
  }, []);

  const clearCart = useCallback(() => {
    clearCartFn();
  }, []);

  return {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    total: getCartTotal(cart),
    count: getCartCount(cart),
    hasOnRequestItems: cart.some((item) => item.on_request),
  };
}
