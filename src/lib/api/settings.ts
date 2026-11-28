import { apiRequest } from './client';

export interface ApiShopSettings {
  shop_name: string;
  tagline: string;
  logo_url: string;
  brand_description: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  district: string;
  business_hours: string;
  opening_time: string;
  closing_time: string;
  closed_days: string;
  payment_instructions: string;
  currency: string;
  default_language: 'en' | 'bn';
  delivery_settings: {
    standard_fee_bdt: number;
    inside_delivery_charge_bdt: number;
    outside_delivery_charge_bdt: number;
    free_above_bdt: number;
    minimum_order_bdt: number;
    delivery_areas: string[];
    accepting_orders: boolean;
  };
  payment_settings: {
    cash_on_delivery: boolean;
    bkash: boolean;
    nagad: boolean;
    bkash_number: string;
    nagad_number: string;
  };
  social_links: {
    instagram: string;
    facebook: string;
    tiktok: string;
  };
  updated_at?: string;
}

export interface ApiDashboardOverview {
  range: '7d' | '30d' | 'all';
  metrics: {
    totalOrders: number;
    todaysOrders: number;
    pendingOrders: number;
    confirmedOrders: number;
    deliveredOrders: number;
    totalRevenueBdt: number;
    totalProducts: number;
    activeProducts: number;
    activeCategories: number;
    customRequests: number;
  };
  bestsellers: Array<{
    productId: string | null;
    name: string;
    unitsSold: number;
    revenueBdt: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    area: string;
    deliveryDate: string;
    totalBdt: number;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
  }>;
}

export async function fetchPublicShopSettings(): Promise<ApiShopSettings> {
  return apiRequest<ApiShopSettings>('/api/public/shop');
}

export async function fetchAdminShopSettings(): Promise<ApiShopSettings> {
  const data = await apiRequest<{ settings: ApiShopSettings }>('/api/admin/shop-settings');
  return data.settings;
}

export async function updateAdminShopSettings(
  payload: Omit<ApiShopSettings, 'currency' | 'updated_at'>
): Promise<ApiShopSettings> {
  const data = await apiRequest<{ settings: ApiShopSettings }>('/api/admin/shop-settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.settings;
}

export async function fetchAdminDashboard(
  range: '7d' | '30d' | 'all' = '30d'
): Promise<ApiDashboardOverview> {
  return apiRequest<ApiDashboardOverview>(`/api/admin/dashboard?range=${range}`);
}
