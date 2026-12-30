import type { CustomerDetails, OrderItemSnapshot } from '../types';
import { formatPKR } from '../data/seedData';

export function sanitizeWhatsappNumber(raw: string): string {
  const digits = (raw || '').replace(/[^0-9]/g, '');
  return digits || '923001234567';
}

export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildOrderWhatsAppMessage(params: {
  orderId: string;
  customer: CustomerDetails;
  items: OrderItemSnapshot[];
  subtotal: number;
  totalDiscount: number;
  deliveryCharge: number;
  grandTotal: number;
}): string {
  const { orderId, customer, items, totalDiscount, deliveryCharge, grandTotal } = params;

  const itemBlocks = items
    .map((item, idx) => {
      const prefix = items.length > 1 ? `Item ${idx + 1}:\n` : '';
      return `${prefix}Product Name: ${item.name}
Product ID: ${item.productId}
Selected Size: EU ${item.size}
Selected Color: ${item.color}
Quantity: ${item.quantity}
Unit Price: ${formatPKR(item.unitPrice)}`;
    })
    .join('\n\n');

  const emailLine = customer.email?.trim() ? `\nEmail: ${customer.email.trim()}` : '';
  const notesLine = customer.notes?.trim() || 'None';

  return `NEW ORDER - AURA into the Future
Order Ref: ${orderId}

Customer Details:
Name: ${customer.fullName.trim()}
Phone: ${customer.phone.trim()}${emailLine}
City: ${customer.city.trim()}
Delivery Address: ${customer.address.trim()}

Order Details:
${itemBlocks}

Discount: ${totalDiscount > 0 ? `- ${formatPKR(totalDiscount)}` : 'Rs. 0'}
Delivery Charges: ${deliveryCharge === 0 ? 'FREE' : formatPKR(deliveryCharge)}
Grand Total: ${formatPKR(grandTotal)}

Order Notes:
${notesLine}

Please confirm my order.`;
}

export function buildSingleProductWhatsAppMessage(params: {
  productName: string;
  productId: string;
  size: number;
  color: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  deliveryCharge: number;
}): string {
  const grandTotal = params.unitPrice * params.quantity + params.deliveryCharge;
  return `NEW ORDER - AURA into the Future

Order Details:
Product Name: ${params.productName}
Product ID: ${params.productId}
Selected Size: EU ${params.size}
Selected Color: ${params.color}
Quantity: ${params.quantity}
Unit Price: ${formatPKR(params.unitPrice)}
Discount: ${params.discount > 0 ? `- ${formatPKR(params.discount)}` : 'Rs. 0'}
Delivery Charges: ${params.deliveryCharge === 0 ? 'FREE' : formatPKR(params.deliveryCharge)}
Grand Total: ${formatPKR(grandTotal)}

Please confirm availability and my order.`;
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const cleanPhone = sanitizeWhatsappNumber(phoneNumber);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
