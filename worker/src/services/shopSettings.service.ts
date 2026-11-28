import { BannerRow, ShopSettingsRow } from '../types/api.ts';
import { D1Database } from '../types/env.ts';
import { validateUpdateShopSettingsBody } from '../validators/settings.validator.ts';
import { AuditService } from './audit.service.ts';

function parseJsonObject<T extends Record<string, unknown>>(
  raw: string | undefined,
  fallback: T
): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function formatSettingsDto(row: ShopSettingsRow) {
  const delivery = parseJsonObject<{
    standard_fee_minor?: number;
    inside_fee_minor?: number;
    outside_fee_minor?: number;
    free_above_minor?: number;
    minimum_order_minor?: number;
    delivery_areas?: string[];
    accepting_orders?: boolean;
  }>(row.delivery_settings_json, {
    standard_fee_minor: 12000,
    inside_fee_minor: 12000,
    outside_fee_minor: 25000,
    free_above_minor: 300000,
    minimum_order_minor: 0,
    delivery_areas: ['Banani', 'Gulshan', 'Dhanmondi', 'Uttara', 'Mirpur', 'Bashundhara'],
    accepting_orders: true,
  });

  const payment = parseJsonObject<{
    cash_on_delivery?: boolean;
    bkash?: boolean;
    nagad?: boolean;
    bkash_number?: string;
    nagad_number?: string;
  }>(row.payment_settings_json, {
    cash_on_delivery: true,
    bkash: true,
    nagad: true,
    bkash_number: '',
    nagad_number: '',
  });

  const social = parseJsonObject<{
    instagram?: string;
    facebook?: string;
    tiktok?: string;
  }>(row.social_links_json, {
    instagram: '',
    facebook: '',
    tiktok: '',
  });

  const insideMinor = delivery.inside_fee_minor ?? delivery.standard_fee_minor ?? 12000;
  const outsideMinor = delivery.outside_fee_minor ?? Math.max(insideMinor, 25000);

  return {
    shop_name: row.shop_name,
    tagline: row.tagline,
    logo_url: row.logo_url,
    brand_description:
      row.brand_description ||
      'Handcrafted patisserie cakes baked to order with warmth, thoughtful ingredients, and refined presentation in Bangladesh.',
    phone: row.phone,
    whatsapp_number: row.whatsapp_number,
    email: row.email,
    address: row.address,
    district: row.district,
    business_hours: row.business_hours,
    opening_time: row.opening_time || '10:00',
    closing_time: row.closing_time || '21:00',
    closed_days: row.closed_days || 'None',
    payment_instructions:
      row.payment_instructions ||
      'For manual bKash or Nagad payments, include your transaction reference at checkout so our team can verify it.',
    currency: row.currency,
    default_language: row.default_language,
    delivery_settings: {
      standard_fee_bdt: Math.round((delivery.standard_fee_minor ?? 12000) / 100),
      inside_delivery_charge_bdt: Math.round(insideMinor / 100),
      outside_delivery_charge_bdt: Math.round(outsideMinor / 100),
      free_above_bdt: Math.round((delivery.free_above_minor ?? 300000) / 100),
      minimum_order_bdt: Math.round((delivery.minimum_order_minor ?? 0) / 100),
      delivery_areas: Array.isArray(delivery.delivery_areas)
        ? delivery.delivery_areas
        : ['Banani', 'Gulshan', 'Dhanmondi', 'Uttara', 'Mirpur', 'Bashundhara'],
      accepting_orders: delivery.accepting_orders !== false,
    },
    payment_settings: {
      cash_on_delivery: payment.cash_on_delivery !== false,
      bkash: Boolean(payment.bkash),
      nagad: Boolean(payment.nagad),
      bkash_number: payment.bkash_number || '',
      nagad_number: payment.nagad_number || '',
    },
    social_links: {
      instagram: social.instagram || '',
      facebook: social.facebook || '',
      tiktok: social.tiktok || '',
    },
    updated_at: row.updated_at,
  };
}

export class ShopSettingsService {
  constructor(
    private readonly db: D1Database,
    private readonly audit?: AuditService
  ) {}

  async getShopSettings() {
    const row = await this.db
      .prepare('SELECT * FROM shop_settings WHERE id = 1 LIMIT 1')
      .first<ShopSettingsRow>();

    if (!row) {
      return formatSettingsDto({
        id: 1,
        shop_name: 'Maison Cake',
        tagline: 'Every Cake Tells a Sweet Story.',
        logo_url: '',
        brand_description:
          'Handcrafted patisserie cakes baked to order with warmth, thoughtful ingredients, and refined presentation in Bangladesh.',
        phone: '+880 1700-000000',
        whatsapp_number: '+880 1700-000000',
        email: 'hello@maisoncake.example.com',
        address: 'House 18, Road 11, Banani, Dhaka 1213',
        district: 'Dhaka',
        business_hours: 'Daily · 10:00 AM – 9:00 PM',
        opening_time: '10:00',
        closing_time: '21:00',
        closed_days: 'None',
        payment_instructions:
          'For manual bKash or Nagad payments, include your transaction reference at checkout so our team can verify it.',
        delivery_settings_json: '',
        payment_settings_json: '',
        social_links_json: '',
        currency: 'BDT',
        default_language: 'en',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    return formatSettingsDto(row);
  }

  async updateShopSettings(body: unknown, adminId: string | null = null) {
    const input = validateUpdateShopSettingsBody(body);

    await this.db
      .prepare(
        `INSERT INTO shop_settings (
           id, shop_name, tagline, logo_url, brand_description, phone, whatsapp_number, email,
           address, district, business_hours, opening_time, closing_time, closed_days,
           payment_instructions, delivery_settings_json, payment_settings_json,
           social_links_json, default_language
         ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           shop_name = excluded.shop_name,
           tagline = excluded.tagline,
           logo_url = excluded.logo_url,
           brand_description = excluded.brand_description,
           phone = excluded.phone,
           whatsapp_number = excluded.whatsapp_number,
           email = excluded.email,
           address = excluded.address,
           district = excluded.district,
           business_hours = excluded.business_hours,
           opening_time = excluded.opening_time,
           closing_time = excluded.closing_time,
           closed_days = excluded.closed_days,
           payment_instructions = excluded.payment_instructions,
           delivery_settings_json = excluded.delivery_settings_json,
           payment_settings_json = excluded.payment_settings_json,
           social_links_json = excluded.social_links_json,
           default_language = excluded.default_language,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
      )
      .bind(
        input.shop_name,
        input.tagline,
        input.logo_url,
        input.brand_description,
        input.phone,
        input.whatsapp_number,
        input.email,
        input.address,
        input.district,
        input.business_hours,
        input.opening_time,
        input.closing_time,
        input.closed_days,
        input.payment_instructions,
        input.delivery_settings_json,
        input.payment_settings_json,
        input.social_links_json,
        input.default_language
      )
      .run();

    await this.audit?.log({
      adminId,
      actionType: 'SHOP_SETTINGS_UPDATED',
      resourceType: 'shop_settings',
      resourceId: '1',
      metadata: { shopName: input.shop_name },
    });

    return this.getShopSettings();
  }

  async listPublicBanners() {
    const res = await this.db
      .prepare(
        `SELECT id, title, subtitle, image_url, button_text, button_link, sort_order
         FROM banners
         WHERE is_active = 1
         ORDER BY sort_order ASC`
      )
      .all<BannerRow>();
    return res.results.map((b) => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      imageUrl: b.image_url,
      buttonText: b.button_text,
      buttonLink: b.button_link,
      sortOrder: b.sort_order,
    }));
  }

  async getDashboardOverview(range: '7d' | '30d' | 'all' = '30d') {
    const now = new Date();
    const todayPrefix = now.toISOString().slice(0, 10);

    let sinceIso = '';
    if (range === '7d') {
      sinceIso = new Date(now.getTime() - 7 * 86400_000).toISOString();
    } else if (range === '30d') {
      sinceIso = new Date(now.getTime() - 30 * 86400_000).toISOString();
    }

    const rangeClause = sinceIso ? 'WHERE created_at >= ?' : '';
    const rangeBind = sinceIso ? [sinceIso] : [];

    const [
      orderCounts,
      todayOrders,
      revenueSum,
      totalProducts,
      activeProducts,
      activeCategories,
      pendingCustomRequests,
      recentOrders,
      bestsellers,
    ] = await Promise.all([
      this.db
        .prepare(
          `SELECT
             COUNT(*) as total_orders,
             SUM(CASE WHEN order_status = 'Pending' THEN 1 ELSE 0 END) as pending_orders,
             SUM(CASE WHEN order_status = 'Confirmed' THEN 1 ELSE 0 END) as confirmed_orders,
             SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) as delivered_orders
           FROM orders ${rangeClause}`
        )
        .bind(...rangeBind)
        .first<{
          total_orders: number;
          pending_orders: number;
          confirmed_orders: number;
          delivered_orders: number;
        }>(),
      this.db
        .prepare(`SELECT COUNT(*) as total FROM orders WHERE created_at LIKE ?`)
        .bind(`${todayPrefix}%`)
        .first<{ total: number }>(),
      // Strict revenue rule: ONLY Delivered + Paid orders count toward revenue
      this.db
        .prepare(
          `SELECT COALESCE(SUM(total), 0) as total_minor
           FROM orders
           WHERE order_status = 'Delivered' AND payment_status = 'Paid' ${sinceIso ? 'AND created_at >= ?' : ''}`
        )
        .bind(...rangeBind)
        .first<{ total_minor: number }>(),
      this.db
        .prepare('SELECT COUNT(*) as total FROM products')
        .first<{ total: number }>(),
      this.db
        .prepare('SELECT COUNT(*) as total FROM products WHERE is_available = 1')
        .first<{ total: number }>(),
      this.db
        .prepare('SELECT COUNT(*) as total FROM categories WHERE is_active = 1')
        .first<{ total: number }>(),
      this.db
        .prepare(`SELECT COUNT(*) as total FROM custom_requests WHERE status IN ('New', 'Reviewing')`)
        .first<{ total: number }>(),
      this.db
        .prepare(
          `SELECT o.id, o.order_number, c.full_name AS customer_name, c.phone AS customer_phone,
                  o.area, o.delivery_date, o.total, o.order_status, o.payment_status, o.created_at
           FROM orders o
           INNER JOIN customers c ON c.id = o.customer_id
           ORDER BY o.created_at DESC
           LIMIT 6`
        )
        .all<{
          id: string;
          order_number: string;
          customer_name: string;
          customer_phone: string;
          area: string;
          delivery_date: string;
          total: number;
          order_status: string;
          payment_status: string;
          created_at: string;
        }>(),
      this.db
        .prepare(
          `SELECT oi.product_id, oi.product_name_snapshot AS name,
                  SUM(oi.quantity) AS units_sold,
                  SUM(oi.line_total) AS revenue_minor
           FROM order_items oi
           INNER JOIN orders o ON o.id = oi.order_id
           WHERE o.order_status != 'Cancelled' ${sinceIso ? 'AND o.created_at >= ?' : ''}
           GROUP BY oi.product_name_snapshot
           ORDER BY units_sold DESC
           LIMIT 5`
        )
        .bind(...rangeBind)
        .all<{
          product_id: string | null;
          name: string;
          units_sold: number;
          revenue_minor: number;
        }>(),
    ]);

    return {
      range,
      metrics: {
        totalOrders: Number(orderCounts?.total_orders ?? 0),
        todaysOrders: Number(todayOrders?.total ?? 0),
        pendingOrders: Number(orderCounts?.pending_orders ?? 0),
        confirmedOrders: Number(orderCounts?.confirmed_orders ?? 0),
        deliveredOrders: Number(orderCounts?.delivered_orders ?? 0),
        totalRevenueBdt: Math.round(Number(revenueSum?.total_minor ?? 0) / 100),
        totalProducts: Number(totalProducts?.total ?? 0),
        activeProducts: Number(activeProducts?.total ?? 0),
        activeCategories: Number(activeCategories?.total ?? 0),
        customRequests: Number(pendingCustomRequests?.total ?? 0),
      },
      bestsellers: bestsellers.results.map((b) => ({
        productId: b.product_id,
        name: b.name,
        unitsSold: Number(b.units_sold ?? 0),
        revenueBdt: Math.round(Number(b.revenue_minor ?? 0) / 100),
      })),
      recentOrders: recentOrders.results.map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        customerName: o.customer_name,
        customerPhone: o.customer_phone,
        area: o.area,
        deliveryDate: o.delivery_date,
        totalBdt: Math.round(Number(o.total) / 100),
        orderStatus: o.order_status,
        paymentStatus: o.payment_status,
        createdAt: o.created_at,
      })),
    };
  }
}
