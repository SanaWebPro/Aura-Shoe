export type ProductCategory =
  | 'Men'
  | 'Women'
  | 'Kids'
  | 'Sports'
  | 'Training';

export type ProductTag = 'best-seller' | 'new-arrival' | 'featured' | 'sale';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface Product {
  id: string;
  name: string;
  brand: string;
  images: string[];
  description: string;
  originalPrice: number;
  salePrice: number;
  discountPercent: number;
  availableSizes: number[];
  availableColors: string[];
  stock: number;
  category: ProductCategory;
  rating: number;
  reviewCount: number;
  features: string[];
  material: string;
  shoeType: string;
  surface: string;
  tags: ProductTag[];
  createdAt: string;
}

export interface CartItem {
  key: string; // `${productId}__${size}__${color}`
  productId: string;
  size: number;
  color: string;
  quantity: number;
}

export interface CustomerDetails {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  notes: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  size: number;
  color: string;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  lineTotal: number;
}

export interface OrderRecord {
  orderId: string;
  userId?: string;
  createdAt: string;
  status: OrderStatus;
  customer: CustomerDetails;
  items: OrderItemSnapshot[];
  subtotal: number;
  totalDiscount: number;
  deliveryCharge: number;
  grandTotal: number;
  whatsappMessage: string;
}

export interface HeroBanner {
  id: string;
  kicker: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
}

export interface StoreSettings {
  storeName: string;
  announcementText: string;
  announcementActive: boolean;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  returnWindowDays: number;
  cityDispatchTime: string;
  supportEmail: string;
  supportPhone: string;
  storeAddress: string;
  chatbotWelcome: string;
  chatbotNotes: string;
  heroBanners: HeroBanner[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
}

export interface CustomerReview {
  id: string;
  name: string;
  role: string;
  city: string;
  rating: number;
  comment: string;
  productName: string;
  date: string;
}

export interface ToastNotice {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
}
