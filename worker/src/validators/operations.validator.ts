import { badRequest } from '../utils/errors.ts';
import {
  validateOptionalSafeUrl,
  validateTrustedImageUrl,
} from './product.validator.ts';

export const ALLOWED_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatusType = (typeof ALLOWED_ORDER_STATUSES)[number];

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatusType, OrderStatusType[]> = {
  Pending: ['Confirmed', 'Preparing', 'Cancelled'],
  Confirmed: ['Preparing', 'Ready for Delivery', 'Cancelled'],
  Preparing: ['Ready for Delivery', 'Out for Delivery', 'Cancelled'],
  'Ready for Delivery': ['Out for Delivery', 'Delivered', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

export const ALLOWED_PAYMENT_STATUSES = [
  'Unpaid',
  'Pending Verification',
  'Paid',
  'Failed',
  'Refunded',
] as const;

export type PaymentStatusType = (typeof ALLOWED_PAYMENT_STATUSES)[number];

export const ALLOWED_CUSTOM_REQUEST_STATUSES = [
  'New',
  'Reviewing',
  'Quoted',
  'Accepted',
  'Rejected',
  'Completed',
] as const;

export type CustomRequestStatusType = (typeof ALLOWED_CUSTOM_REQUEST_STATUSES)[number];

export const ALLOWED_CLOUDINARY_CATEGORIES = [
  'products',
  'categories',
  'banners',
  'brand',
  'custom-requests',
] as const;

export type CloudinaryFolderCategory = (typeof ALLOWED_CLOUDINARY_CATEGORIES)[number];

function requireText(value: unknown, field: string, minLen: number, maxLen: number): string {
  if (typeof value !== 'string') {
    throw badRequest(`${field} must be a string`, 'VALIDATION_ERROR');
  }
  const trimmed = value.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    throw badRequest(`${field} must be ${minLen}–${maxLen} characters`, 'VALIDATION_ERROR');
  }
  return trimmed;
}

function optionalText(value: unknown, field: string, maxLen: number): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw badRequest(`${field} must be a string`, 'VALIDATION_ERROR');
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw badRequest(`${field} cannot exceed ${maxLen} characters`, 'VALIDATION_ERROR');
  }
  return trimmed;
}

export interface CreateOrderItemInput {
  product_id: string;
  variant_id?: string;
  size?: string;
  flavour?: string;
  egg_type?: 'With Egg' | 'Eggless';
  quantity: number;
}

export interface CreateCustomerOrderInput {
  full_name: string;
  phone: string;
  email: string;
  delivery_address: string;
  district: string;
  area: string;
  delivery_date: string;
  delivery_time: string;
  payment_method: 'Cash on Delivery' | 'bKash' | 'Nagad';
  payment_reference: string;
  sender_number: string;
  coupon_code: string;
  order_notes: string;
  idempotency_key: string;
  items: CreateOrderItemInput[];
}

export function validateCreateCustomerOrderBody(body: unknown): CreateCustomerOrderInput {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid order payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;

  const full_name = requireText(data.full_name, 'Full name', 2, 100);
  const phone = requireText(data.phone, 'Phone number', 7, 25);
  const email = optionalText(data.email, 'Email', 254);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw badRequest('Invalid email format', 'VALIDATION_ERROR');
  }
  const delivery_address = requireText(data.delivery_address, 'Delivery address', 5, 400);
  const district = requireText(data.district, 'District', 2, 80);
  const area = requireText(data.area, 'Delivery area', 2, 100);
  const delivery_date = requireText(data.delivery_date, 'Delivery date', 4, 40);
  const delivery_time = requireText(data.delivery_time, 'Delivery time', 2, 60);

  let payment_method: 'Cash on Delivery' | 'bKash' | 'Nagad' = 'Cash on Delivery';
  if (data.payment_method === 'bKash' || data.payment_method === 'Manual bKash') {
    payment_method = 'bKash';
  } else if (data.payment_method === 'Nagad' || data.payment_method === 'Manual Nagad') {
    payment_method = 'Nagad';
  } else if (data.payment_method !== 'Cash on Delivery') {
    throw badRequest('Invalid payment method', 'VALIDATION_ERROR');
  }

  const payment_reference = optionalText(data.payment_reference, 'Payment reference', 100);
  const sender_number = optionalText(data.sender_number, 'Sender number', 30);
  const coupon_code = optionalText(data.coupon_code, 'Coupon code', 40).toUpperCase();
  const order_notes = optionalText(data.order_notes, 'Order notes', 600);
  const idempotency_key = optionalText(data.idempotency_key, 'Idempotency key', 120);

  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw badRequest('Order must contain at least one item', 'VALIDATION_ERROR');
  }
  if (data.items.length > 30) {
    throw badRequest('Too many line items in a single order', 'VALIDATION_ERROR');
  }

  const items: CreateOrderItemInput[] = data.items.map((raw, idx) => {
    if (!raw || typeof raw !== 'object') {
      throw badRequest(`Item #${idx + 1} is invalid`, 'VALIDATION_ERROR');
    }
    const item = raw as Record<string, unknown>;
    const product_id = requireText(item.product_id, `Item #${idx + 1} product_id`, 1, 100);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw badRequest(`Item #${idx + 1} quantity must be between 1 and 50`, 'VALIDATION_ERROR');
    }

    const egg_type =
      item.egg_type === 'Eggless'
        ? 'Eggless'
        : item.egg_type === 'With Egg'
          ? 'With Egg'
          : undefined;

    return {
      product_id,
      variant_id: typeof item.variant_id === 'string' ? item.variant_id.trim() : undefined,
      size: typeof item.size === 'string' ? item.size.trim().slice(0, 40) : undefined,
      flavour: typeof item.flavour === 'string' ? item.flavour.trim().slice(0, 80) : undefined,
      egg_type,
      quantity,
    };
  });

  return {
    full_name,
    phone,
    email,
    delivery_address,
    district,
    area,
    delivery_date,
    delivery_time,
    payment_method,
    payment_reference,
    sender_number,
    coupon_code,
    order_notes,
    idempotency_key,
    items,
  };
}

export function validateOrderStatusBody(body: unknown): {
  status: OrderStatusType;
  note: string;
  internal_notes?: string;
} {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid order status payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const status = data.status;
  if (typeof status !== 'string' || !ALLOWED_ORDER_STATUSES.includes(status as OrderStatusType)) {
    throw badRequest('Invalid order status', 'VALIDATION_ERROR');
  }
  const note = optionalText(data.note, 'Status note', 500);
  const internal_notes =
    data.internal_notes !== undefined
      ? optionalText(data.internal_notes, 'Internal notes', 1000)
      : undefined;

  return {
    status: status as OrderStatusType,
    note,
    internal_notes,
  };
}

export function validateOrderPaymentBody(body: unknown): {
  payment_status: PaymentStatusType;
  transaction_reference: string;
  sender_number: string;
  notes: string;
} {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid payment update payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const payment_status = data.payment_status;
  if (
    typeof payment_status !== 'string' ||
    !ALLOWED_PAYMENT_STATUSES.includes(payment_status as PaymentStatusType)
  ) {
    throw badRequest('Invalid payment_status value', 'VALIDATION_ERROR');
  }

  return {
    payment_status: payment_status as PaymentStatusType,
    transaction_reference: optionalText(data.transaction_reference, 'Transaction reference', 120),
    sender_number: optionalText(data.sender_number, 'Sender number', 30),
    notes: optionalText(data.notes, 'Verification notes', 500),
  };
}

export function validateCouponBody(body: unknown) {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid coupon payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const code = requireText(data.code, 'Coupon code', 2, 40)
    .toUpperCase()
    .replace(/\s+/g, '');

  const discount_type =
    data.discount_type === 'Percentage' || data.discount_type === 'Fixed BDT'
      ? data.discount_type
      : null;
  if (!discount_type) {
    throw badRequest('discount_type must be Percentage or Fixed BDT', 'VALIDATION_ERROR');
  }

  const rawVal = Number(data.discount_value);
  if (!Number.isFinite(rawVal) || rawVal <= 0) {
    throw badRequest('discount_value must be greater than 0', 'VALIDATION_ERROR');
  }
  if (discount_type === 'Percentage' && rawVal > 90) {
    throw badRequest('Percentage discount cannot exceed 90%', 'VALIDATION_ERROR');
  }
  if (discount_type === 'Fixed BDT' && rawVal > 500_000) {
    throw badRequest('Fixed discount exceeds maximum limit', 'VALIDATION_ERROR');
  }

  const minOrderBdt = Number(data.minimum_order ?? 0);
  if (!Number.isFinite(minOrderBdt) || minOrderBdt < 0 || minOrderBdt > 1_000_000) {
    throw badRequest('minimum_order must be non-negative', 'VALIDATION_ERROR');
  }

  const starts_at = optionalText(data.starts_at, 'Start date', 40) || null;
  const expires_at = optionalText(data.expires_at, 'Expiry date', 40) || null;
  if (starts_at && Number.isNaN(Date.parse(starts_at))) {
    throw badRequest('Invalid coupon start date', 'VALIDATION_ERROR');
  }
  if (expires_at && Number.isNaN(Date.parse(expires_at))) {
    throw badRequest('Invalid coupon expiry date', 'VALIDATION_ERROR');
  }
  if (starts_at && expires_at && Date.parse(starts_at) > Date.parse(expires_at)) {
    throw badRequest('Coupon expiry date must be after start date', 'VALIDATION_ERROR');
  }

  return {
    code,
    discount_type,
    // Store Percentage and Fixed BDT uniformly in * 100 minor units
    discount_value: Math.round(rawVal * 100),
    minimum_order: Math.round(minOrderBdt * 100),
    is_active: data.is_active === false || data.is_active === 0 ? 0 : 1,
    starts_at,
    expires_at,
  };
}

export function validateReviewModerationBody(body: unknown): {
  is_approved: number;
} {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid review payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  if (typeof data.is_approved === 'boolean') {
    return { is_approved: data.is_approved ? 1 : 0 };
  }
  if (data.status === 'Published') return { is_approved: 1 };
  if (data.status === 'Pending' || data.status === 'Hidden' || data.status === 'Rejected') {
    return { is_approved: 0 };
  }
  throw badRequest('Specify is_approved boolean or status', 'VALIDATION_ERROR');
}

export function validateBannerBody(body: unknown, cloudinaryCloudName?: string) {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid banner payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const title = requireText(data.title, 'Banner title', 2, 140);
  const subtitle = optionalText(data.subtitle, 'Banner subtitle', 300);
  const image_url = validateTrustedImageUrl(
    data.image_url,
    'Banner image URL',
    cloudinaryCloudName
  );
  const button_text = optionalText(data.button_text, 'Button text', 60);
  const button_link = validateOptionalSafeUrl(data.button_link || '/cakes', 'Button link') || '/cakes';
  const sort_order =
    typeof data.sort_order === 'number' && Number.isInteger(data.sort_order)
      ? Math.max(-1000, Math.min(10000, data.sort_order))
      : 0;

  return {
    title,
    subtitle,
    image_url,
    button_text,
    button_link,
    is_active: data.is_active === false || data.is_active === 0 ? 0 : 1,
    sort_order,
  };
}

export function validatePublicCustomRequestBody(
  body: unknown,
  cloudinaryCloudName?: string
) {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid custom cake inquiry payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const customer_name = requireText(data.customer_name, 'Customer name', 2, 100);
  const phone = requireText(data.phone, 'Phone number', 7, 25);
  const cake_type = requireText(data.cake_type, 'Cake type', 2, 100);
  const cake_size = requireText(data.cake_size, 'Cake size', 1, 60);
  const flavour = requireText(data.flavour, 'Flavour', 2, 100);
  const egg_type = data.egg_type === 'Eggless' ? 'Eggless' : 'With Egg';
  const delivery_date = requireText(data.delivery_date, 'Delivery date', 4, 40);
  const delivery_address = requireText(data.delivery_address, 'Delivery address', 5, 400);
  const reference_image_url = validateTrustedImageUrl(
    data.reference_image_url,
    'Reference image URL',
    cloudinaryCloudName
  );
  const special_instructions = optionalText(
    data.special_instructions,
    'Special instructions',
    1500
  );

  return {
    customer_name,
    phone,
    cake_type,
    cake_size,
    flavour,
    egg_type,
    delivery_date,
    delivery_address,
    reference_image_url,
    special_instructions,
  };
}

export function validateUpdateCustomRequestBody(body: unknown): {
  status?: CustomRequestStatusType;
  note?: string;
} {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid custom request update payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  let status: CustomRequestStatusType | undefined;
  if (data.status !== undefined) {
    if (
      typeof data.status !== 'string' ||
      !ALLOWED_CUSTOM_REQUEST_STATUSES.includes(data.status as CustomRequestStatusType)
    ) {
      throw badRequest('Invalid custom request status', 'VALIDATION_ERROR');
    }
    status = data.status as CustomRequestStatusType;
  }
  const note = data.note !== undefined ? optionalText(data.note, 'Internal note', 1000) : undefined;
  if (!status && !note) {
    throw badRequest('Provide status or internal note to update', 'VALIDATION_ERROR');
  }
  return { status, note };
}

export function validateImageSignBody(body: unknown): {
  category: CloudinaryFolderCategory;
} {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid image upload sign request', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const category = data.category;
  if (
    typeof category !== 'string' ||
    !ALLOWED_CLOUDINARY_CATEGORIES.includes(category as CloudinaryFolderCategory)
  ) {
    throw badRequest(
      'category must be one of: products, categories, banners, brand, custom-requests',
      'VALIDATION_ERROR'
    );
  }
  return { category: category as CloudinaryFolderCategory };
}

export function validateImageConfirmBody(body: unknown) {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid image confirmation payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const public_id = requireText(data.public_id, 'public_id', 3, 250);
  const secure_url = validateOptionalSafeUrl(data.secure_url, 'secure_url');
  if (!secure_url || !secure_url.startsWith('https://')) {
    throw badRequest('secure_url must be a valid HTTPS URL', 'VALIDATION_ERROR');
  }
  const folder = optionalText(data.folder, 'folder', 150) || 'maison-cake/products';
  const width = Number.isFinite(Number(data.width)) ? Math.max(0, Math.round(Number(data.width))) : 0;
  const height = Number.isFinite(Number(data.height)) ? Math.max(0, Math.round(Number(data.height))) : 0;
  const bytes = Number.isFinite(Number(data.bytes)) ? Math.max(0, Math.round(Number(data.bytes))) : 0;
  const format = optionalText(data.format, 'format', 20).toLowerCase();
  const resource_type = optionalText(data.resource_type, 'resource_type', 20) || 'image';

  return {
    public_id,
    secure_url,
    folder,
    width,
    height,
    format,
    resource_type,
    bytes,
  };
}

export function validateNewsletterBody(body: unknown): { email: string } {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid newsletter payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const email = requireText(data.email, 'Email address', 5, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw badRequest('Please enter a valid email address', 'VALIDATION_ERROR');
  }
  return { email };
}

export function validateContactMessageBody(body: unknown): {
  name: string;
  email: string;
  phone: string;
  message: string;
} {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid contact inquiry payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  const name = requireText(data.name, 'Your name', 2, 100);
  const email = optionalText(data.email, 'Email', 254).toLowerCase();
  const phone = optionalText(data.phone, 'Phone number', 30);
  const message = requireText(data.message, 'Message', 5, 2000);

  if (!email && !phone) {
    throw badRequest('Please provide an email address or phone number', 'VALIDATION_ERROR');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw badRequest('Please enter a valid email address', 'VALIDATION_ERROR');
  }

  return { name, email, phone, message };
}
