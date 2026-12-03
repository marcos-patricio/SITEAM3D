import { formatBRL } from './pricing';
import { OrderItemSnapshot } from './types';

export function normalizeWhatsappNumber(raw?: string | null): string {
  const digits = (raw || '5547933851551').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

export function buildWhatsAppLink(phone?: string | null, message?: string): string {
  const normalized = normalizeWhatsappNumber(phone);
  if (!normalized) return '';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${text}`;
}

export function buildOrderWhatsAppMessage(params: {
  referenceCode?: string | null;
  customerName?: string;
  customerWhatsapp?: string;
  cep?: string;
  city?: string;
  deliveryMode: 'retirada' | 'frete_fixo' | 'sob_consulta';
  items: OrderItemSnapshot[];
  subtotal: number;
  couponCode?: string | null;
  discountAmount?: number;
  pixDiscountAmount?: number;
  shippingCost: number | null;
  total: number | null;
  notes?: string;
  originUrl?: string;
}): string {
  const lines: string[] = [];
  lines.push(
    params.referenceCode
      ? `*Pedido ${params.referenceCode} — AM3D Impressões*`
      : `*Novo Pedido — AM3D Impressões*`
  );
  lines.push('');

  params.items.forEach((item) => {
    const details = [item.variation_name, item.material, item.size, item.color].filter(Boolean).join(' · ');
    const priceLabel = item.on_request || item.subtotal === null ? 'Sob consulta' : formatBRL(item.subtotal);
    lines.push(`▸ ${item.name}${details ? ` (${details})` : ''} ×${item.quantity} — ${priceLabel}`);
    if (item.customization) {
      lines.push(`   Personalização: ${item.customization}`);
    }
  });

  lines.push('');
  lines.push(`Subtotal: ${formatBRL(params.subtotal)}`);

  if (params.couponCode && params.discountAmount && params.discountAmount > 0) {
    lines.push(`Cupom (${params.couponCode}): -${formatBRL(params.discountAmount)}`);
  }
  if (params.pixDiscountAmount && params.pixDiscountAmount > 0) {
    lines.push(`Desconto PIX: -${formatBRL(params.pixDiscountAmount)}`);
  }

  if (params.deliveryMode === 'retirada') {
    lines.push('Entrega: Retirada local (Grátis)');
  } else if (params.deliveryMode === 'frete_fixo') {
    lines.push(`Frete: ${params.shippingCost === 0 ? 'Grátis' : formatBRL(params.shippingCost || 0)}`);
  } else {
    lines.push('Frete: Sob consulta');
  }

  lines.push(
    params.total === null
      ? '*Total: A confirmar com frete/consulta*'
      : `*Total: ${formatBRL(params.total)}*`
  );

  if (params.customerName) lines.push(`\nCliente: ${params.customerName}`);
  if (params.customerWhatsapp) lines.push(`WhatsApp: ${params.customerWhatsapp}`);
  if (params.cep) lines.push(`CEP: ${params.cep}${params.city ? ` (${params.city})` : ''}`);
  if (params.notes) lines.push(`Observações: ${params.notes}`);
  if (params.originUrl) lines.push(`\nOrigem: ${params.originUrl}`);

  return lines.join('\n');
}
