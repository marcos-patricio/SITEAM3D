import { Coupon, Product, ProductVariation, StoreSettings } from './types';

export function formatBRL(value: number | null | undefined): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return 'R$ 0,00';
  return `R$ ${num.toFixed(2).replace('.', ',')}`;
}

export function getProductBasePrice(product: Product): number | null {
  if (product.on_request) return null;
  if (product.promo_price && product.promo_price > 0) {
    return Number(product.promo_price);
  }
  if (product.discount_price && product.discount_price > 0) {
    return Number(product.discount_price);
  }
  if (product.price > 0) {
    return Number(product.price);
  }
  return null;
}

export function getProductPreviousPrice(product: Product): number | null {
  if (product.on_request) return null;
  if (product.previous_price && product.previous_price > 0) {
    const current = getProductBasePrice(product);
    if (current !== null && product.previous_price > current) {
      return Number(product.previous_price);
    }
  }
  if ((product.promo_price && product.promo_price > 0 && product.promo_price < product.price) ||
      (product.discount_price && product.discount_price > 0 && product.discount_price < product.price)) {
    return Number(product.price);
  }
  return null;
}

export function getProductUnitPrice(
  product: Product,
  options?: {
    variation?: ProductVariation | null;
    sizeName?: string | null;
  }
): number | null {
  if (product.on_request) return null;

  const variationOverride = options?.variation?.price_override;
  const base = variationOverride && variationOverride > 0
    ? Number(variationOverride)
    : getProductBasePrice(product);

  if (base === null) return null;

  let sizeAddition = 0;
  if (options?.sizeName && Array.isArray(product.sizes)) {
    const matchedSize = product.sizes.find((s) => s.nome === options.sizeName);
    if (matchedSize && Number(matchedSize.adicional) > 0) {
      sizeAddition = Number(matchedSize.adicional);
    }
  }

  return Number((base + sizeAddition).toFixed(2));
}

export function getProductAvailability(product: Product): {
  status: 'out_of_stock' | 'in_stock' | 'made_to_order';
  label: string;
  available: boolean;
} {
  if (product.out_of_stock || (typeof product.stock_quantity === 'number' && product.stock_quantity <= 0 && product.in_stock && !product.made_to_order)) {
    return { status: 'out_of_stock', label: 'Esgotado', available: false };
  }
  if (product.in_stock && (product.stock_quantity === null || product.stock_quantity === undefined || product.stock_quantity > 0)) {
    return {
      status: 'in_stock',
      label: typeof product.stock_quantity === 'number' ? `Pronta entrega (${product.stock_quantity})` : 'Pronta entrega',
      available: true,
    };
  }
  if (product.made_to_order !== false) {
    return {
      status: 'made_to_order',
      label: product.production_deadline ? `Sob encomenda · ${product.production_deadline}` : 'Sob encomenda',
      available: true,
    };
  }
  return { status: 'made_to_order', label: 'Sob encomenda', available: true };
}

export function calculateOrderTotals(params: {
  subtotal: number;
  coupon?: Pick<Coupon, 'code' | 'discount_type' | 'discount_value' | 'min_purchase'> | null;
  settings?: Partial<StoreSettings> | null;
  deliveryMode: 'retirada' | 'frete_fixo' | 'sob_consulta';
  applyPixDiscount?: boolean;
}) {
  const subtotal = Math.max(0, Number(params.subtotal) || 0);
  let couponDiscount = 0;

  if (params.coupon && subtotal >= (params.coupon.min_purchase || 0)) {
    if (params.coupon.discount_type === 'percentage') {
      couponDiscount = subtotal * (Number(params.coupon.discount_value) / 100);
    } else {
      couponDiscount = Number(params.coupon.discount_value);
    }
  }
  couponDiscount = Math.min(subtotal, Number(couponDiscount.toFixed(2)));

  const pixPercent = params.settings?.pix_discount_enabled ? Number(params.settings?.pix_discount_percent || 0) : 0;
  const pixDiscountAmount =
    params.applyPixDiscount !== false && pixPercent > 0
      ? Number(((subtotal - couponDiscount) * (pixPercent / 100)).toFixed(2))
      : 0;

  let shippingCost: number | null = 0;
  if (params.deliveryMode === 'retirada') {
    shippingCost = 0;
  } else if (params.deliveryMode === 'sob_consulta') {
    shippingCost = null;
  } else {
    const fixedCost = Number(params.settings?.shipping_cost || 0);
    const freeThreshold = Number(params.settings?.free_shipping_threshold || 0);
    shippingCost = freeThreshold > 0 && subtotal >= freeThreshold ? 0 : fixedCost;
  }

  const discountedSubtotal = Math.max(0, subtotal - couponDiscount - pixDiscountAmount);
  const total = shippingCost === null ? null : Number((discountedSubtotal + shippingCost).toFixed(2));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    couponDiscount,
    pixDiscountAmount,
    shippingCost,
    total,
  };
}
