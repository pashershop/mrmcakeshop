export type CakeSizeLabel = '0.5 lb' | '1 lb' | '2 lb' | '3 lb';

export type EggOption = 'With Egg' | 'Eggless';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Cash on Delivery' | 'bKash' | 'Nagad';

export interface MediaAsset {
  url: string;
  alt: string;
  /** Reserved for Phase 3 Cloudinary integration */
  cloudinaryPublicId?: string;
}

export interface ProductSizeOption {
  size: CakeSizeLabel;
  price: number;
  originalPrice?: number;
  servings: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  basePrice: number;
  originalPrice?: number;
  isBestseller?: boolean;
  isFeatured?: boolean;
  isNew?: boolean;
  availabilityText: string;
  preparationTime: string;
  images: MediaAsset[];
  sizes: ProductSizeOption[];
  flavours: string[];
  eggOptions: EggOption[];
  ingredientsNote: string;
  storageNote: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: MediaAsset;
  productCount: number;
}

export interface Testimonial {
  id: string;
  customerFirstName: string;
  rating: number;
  reviewText: string;
  productName?: string;
  occasion?: string;
  isDemo: boolean;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface CartItem {
  id: string; // unique composite key: productId::size::flavour::eggOption
  productId: string;
  slug: string;
  name: string;
  image: MediaAsset;
  size: CakeSizeLabel;
  flavour: string;
  eggOption: EggOption;
  unitPrice: number;
  quantity: number;
}

export interface OrderLineItem {
  productName: string;
  size: CakeSizeLabel;
  flavour: string;
  eggOption: EggOption;
  quantity: number;
  unitPrice: number;
}

export interface OrderRecord {
  orderId: string;
  customerName: string;
  mobileNumber: string;
  district: string;
  area: string;
  address: string;
  deliveryDate: string;
  deliveryTimeSlot: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  items: OrderLineItem[];
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  createdAt: string;
  notes?: string;
}

export interface CustomCakeRequestRecord {
  id: string;
  customerName: string;
  mobileNumber: string;
  cakeType: string;
  cakeSize: string;
  flavour: string;
  eggOption: EggOption;
  preferredDeliveryDate: string;
  deliveryAddress: string;
  specialInstructions: string;
  hasReferenceImage: boolean;
  referenceImagePreview?: string;
  status: 'New Inquiry' | 'Quoted' | 'Confirmed' | 'Completed';
  createdAt: string;
}

export interface AdminCoupon {
  id: string;
  code: string;
  discountType: 'Percentage' | 'Fixed BDT';
  discountValue: number;
  minOrderAmount: number;
  expiryDate: string;
  isActive: boolean;
  usageCount: number;
}

export interface AdminReview {
  id: string;
  customerName: string;
  productName: string;
  rating: number;
  comment: string;
  submittedAt: string;
  status: 'Published' | 'Pending' | 'Hidden';
}

export interface AdminBanner {
  id: string;
  placement: 'Announcement Bar' | 'Homepage Hero' | 'Custom Cake Banner';
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  isActive: boolean;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  businessHours: string;
  standardDeliveryCharge: number;
  freeDeliveryThreshold: number;
  acceptingOrders: boolean;
}
