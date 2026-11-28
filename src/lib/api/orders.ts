import { apiRequest } from './client';

export interface AdminOrderSummary {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  district: string;
  area: string;
  deliveryAddress: string;
  deliveryDate: string;
  deliveryTime: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentReference: string;
  subtotalBdt: number;
  deliveryChargeBdt: number;
  discountBdt: number;
  totalBdt: number;
  couponCode: string;
  orderNotes: string;
  internalNotes: string;
  orderStatus: string;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrderDetails {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  district: string;
  area: string;
  deliveryAddress: string;
  deliveryDate: string;
  deliveryTime: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentReference: string;
  subtotalBdt: number;
  deliveryChargeBdt: number;
  discountBdt: number;
  totalBdt: number;
  couponCode: string;
  orderNotes: string;
  internalNotes: string;
  orderStatus: string;
  allowedNextStatuses: string[];
  createdAt: string;
  items: Array<{
    id: string;
    productId: string | null;
    productName: string;
    size: string;
    flavour: string;
    eggType: string;
    unitPriceBdt: number;
    quantity: number;
    lineTotalBdt: number;
  }>;
  statusHistory: Array<{
    id: string;
    previousStatus: string | null;
    newStatus: string;
    note: string;
    createdAt: string;
  }>;
  paymentTransactions: Array<{
    id: string;
    paymentMethod: string;
    paymentStatus: string;
    transactionReference: string;
    senderNumber: string;
    amountBdt: number;
    verifiedAt: string | null;
    notes: string;
    createdAt: string;
  }>;
}

export interface AdminCustomerRecord {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  totalOrders: number;
  completedOrders: number;
  totalSpentBdt: number;
  latestOrderAt: string | null;
  createdAt: string;
}

export interface PublicTrackedOrder {
  orderNumber: string;
  customerName: string;
  district: string;
  area: string;
  deliveryDate: string;
  deliveryTime: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  subtotalBdt: number;
  deliveryChargeBdt: number;
  discountBdt: number;
  totalBdt: number;
  createdAt: string;
  items: Array<{
    productName: string;
    size: string;
    flavour: string;
    eggType: string;
    unitPriceBdt: number;
    quantity: number;
    lineTotalBdt: number;
  }>;
  history: Array<{
    status: string;
    note: string;
    createdAt: string;
  }>;
}

export async function createPublicOrder(payload: {
  full_name: string;
  phone: string;
  email?: string;
  delivery_address: string;
  district: string;
  area: string;
  delivery_date: string;
  delivery_time: string;
  payment_method: 'Cash on Delivery' | 'bKash' | 'Nagad';
  payment_reference?: string;
  sender_number?: string;
  coupon_code?: string;
  order_notes?: string;
  idempotency_key: string;
  items: Array<{
    product_id: string;
    size?: string;
    flavour?: string;
    egg_type?: 'With Egg' | 'Eggless';
    quantity: number;
  }>;
}) {
  const data = await apiRequest<{
    order: {
      id: string;
      orderNumber: string;
      subtotalBdt: number;
      deliveryChargeBdt: number;
      discountBdt: number;
      totalBdt: number;
      couponCode: string | null;
      orderStatus: string;
      paymentStatus: string;
      paymentMethod: string;
      deliveryDate: string;
      deliveryTime: string;
    };
  }>('/api/public/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.order;
}

export async function trackPublicOrder(
  orderNumber: string,
  phone: string
): Promise<PublicTrackedOrder> {
  const qs = new URLSearchParams({ orderNumber, phone }).toString();
  const data = await apiRequest<{ order: PublicTrackedOrder }>(`/api/public/orders/track?${qs}`);
  return data.order;
}

export async function validatePublicCoupon(code: string, subtotalBdt: number) {
  return apiRequest<{
    valid: boolean;
    code: string;
    discountType: 'Percentage' | 'Fixed BDT';
    discountValue: number;
    discountBdt: number;
  }>('/api/public/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal_bdt: subtotalBdt }),
  });
}

export async function fetchAdminOrders(params?: {
  search?: string;
  status?: string;
  from?: string;
  to?: string;
}): Promise<AdminOrderSummary[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.status && params.status !== 'All') query.set('status', params.status);
  if (params?.from) query.set('from', params.from);
  if (params?.to) query.set('to', params.to);
  const qs = query.toString();
  const data = await apiRequest<{ orders: AdminOrderSummary[] }>(
    `/api/admin/orders${qs ? `?${qs}` : ''}`
  );
  return data.orders;
}

export async function fetchAdminOrderDetails(orderId: string): Promise<AdminOrderDetails> {
  const data = await apiRequest<{ order: AdminOrderDetails }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}`
  );
  return data.order;
}

export async function updateAdminOrderStatus(
  orderId: string,
  payload: { status: string; note?: string; internal_notes?: string }
): Promise<AdminOrderDetails> {
  const data = await apiRequest<{ order: AdminOrderDetails }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return data.order;
}

export async function verifyAdminOrderPayment(
  orderId: string,
  payload: {
    payment_status: string;
    transaction_reference?: string;
    sender_number?: string;
    notes?: string;
  }
): Promise<AdminOrderDetails> {
  const data = await apiRequest<{ order: AdminOrderDetails }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/payment`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return data.order;
}

export async function fetchAdminCustomers(search?: string): Promise<AdminCustomerRecord[]> {
  const qs = search ? `?search=${encodeURIComponent(search)}` : '';
  const data = await apiRequest<{ customers: AdminCustomerRecord[] }>(
    `/api/admin/customers${qs}`
  );
  return data.customers;
}
