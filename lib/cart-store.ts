import { CartItem, Product, ProductVariation } from './types';
import { getProductUnitPrice } from './pricing';

const CART_KEY = 'am3d_cart';

export interface AddToCartOptions {
  variation?: ProductVariation;
  color?: string;
  size?: string;
  material?: string;
  customizationText?: string;
  openDrawer?: boolean;
}

export function buildCartItemKey(
  productId: string,
  options?: {
    variationId?: string;
    color?: string;
    size?: string;
    material?: string;
    customizationText?: string;
  }
): string {
  return [
    productId,
    options?.variationId || '',
    (options?.color || '').trim().toLowerCase(),
    (options?.size || '').trim().toLowerCase(),
    (options?.material || '').trim().toLowerCase(),
    (options?.customizationText || '').trim().toLowerCase(),
  ].join('::');
}

export function getCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      cartItemKey:
        item.cartItemKey ||
        buildCartItemKey(item.id, {
          variationId: item.selectedVariation?.id,
          color: item.selectedColor,
          size: item.selectedSize,
          material: item.selectedMaterial,
          customizationText: item.customizationText,
        }),
    }));
  } catch {
    return [];
  }
}

let syncTimeout: ReturnType<typeof setTimeout> | null = null;

function syncCartToServer(cart: CartItem[]) {
  if (typeof window === 'undefined') return;
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    fetch('/api/cart', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart }),
    }).catch(() => {
      // Offline / optional DB cart sync fails silently without breaking UX
    });
  }, 350);
}

export function saveCart(cart: CartItem[], skipServerSync = false) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event('cart-updated'));
  if (!skipServerSync) {
    syncCartToServer(cart);
  }
}

export function addToCart(
  product: Product,
  quantity: number = 1,
  variationOrOptions?: ProductVariation | AddToCartOptions
) {
  const opts: AddToCartOptions =
    variationOrOptions && 'id' in variationOrOptions && 'name' in variationOrOptions
      ? { variation: variationOrOptions }
      : (variationOrOptions as AddToCartOptions) || {};

  const cart = getCart();
  const key = buildCartItemKey(product.id, {
    variationId: opts.variation?.id,
    color: opts.color,
    size: opts.size,
    material: opts.material,
    customizationText: opts.customizationText,
  });

  const existing = cart.find(
    (item) =>
      item.cartItemKey === key ||
      (!opts.color &&
        !opts.size &&
        !opts.material &&
        !opts.customizationText &&
        item.id === product.id &&
        item.selectedVariation?.id === opts.variation?.id &&
        !item.selectedColor &&
        !item.selectedSize &&
        !item.selectedMaterial &&
        !item.customizationText)
  );

  const safeQty = Math.max(1, Math.min(99, quantity));

  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + safeQty);
  } else {
    const unitPrice = getProductUnitPrice(product, {
      variation: opts.variation || null,
      sizeName: opts.size || null,
    });
    const image_url = opts.variation?.image_url || product.image_url;

    cart.push({
      ...product,
      cartItemKey: key,
      price: unitPrice ?? 0,
      on_request: unitPrice === null || Boolean(product.on_request),
      image_url,
      quantity: safeQty,
      selectedVariation: opts.variation,
      selectedColor: opts.color || undefined,
      selectedSize: opts.size || undefined,
      selectedMaterial: opts.material || undefined,
      customizationText: opts.customizationText?.trim() || undefined,
    });
  }

  saveCart(cart);
  if (typeof window !== 'undefined' && opts.openDrawer !== false) {
    window.dispatchEvent(new Event('open-cart'));
  }
}

export function removeFromCart(productIdOrKey: string, variationId?: string) {
  const cart = getCart().filter((item) => {
    if (item.cartItemKey && item.cartItemKey === productIdOrKey) {
      return false;
    }
    return !(item.id === productIdOrKey && item.selectedVariation?.id === variationId);
  });
  saveCart(cart);
}

export function updateCartQuantity(productIdOrKey: string, quantity: number, variationId?: string) {
  const cart = getCart();
  const item = cart.find((i) => {
    if (i.cartItemKey && i.cartItemKey === productIdOrKey) {
      return true;
    }
    return i.id === productIdOrKey && i.selectedVariation?.id === variationId;
  });
  if (item) {
    item.quantity = Math.max(1, Math.min(99, quantity));
  }
  saveCart(cart);
}

export function clearCart() {
  saveCart([]);
}

export function getCartTotal(cart: CartItem[]) {
  return cart.reduce((total, item) => {
    if (item.on_request) return total;
    return total + Number(item.price || 0) * item.quantity;
  }, 0);
}

export function getCartCount(cart: CartItem[]) {
  return cart.reduce((count, item) => count + item.quantity, 0);
}
