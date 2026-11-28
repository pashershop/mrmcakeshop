import { BannerRow, CouponRow, ReviewRow } from '../types/api.ts';
import { D1Database } from '../types/env.ts';
import { generateId } from '../utils/crypto.ts';
import { conflict, notFound } from '../utils/errors.ts';
import {
  validateBannerBody,
  validateContactMessageBody,
  validateCouponBody,
  validateNewsletterBody,
  validatePublicCustomRequestBody,
  validateReviewModerationBody,
  validateUpdateCustomRequestBody,
} from '../validators/operations.validator.ts';
import { AuditService } from './audit.service.ts';

function minorToBdt(minor: number): number {
  return Math.round(minor / 100);
}

export class MarketingService {
  constructor(
    private readonly db: D1Database,
    private readonly audit?: AuditService,
    private readonly cloudinaryCloudName?: string
  ) {}

  // --- Newsletter & Contact Messages ---
  async subscribeNewsletter(body: unknown) {
    const input = validateNewsletterBody(body);
    const id = generateId();
    await this.db
      .prepare(
        `INSERT INTO newsletter_subscribers (id, email) VALUES (?, ?)
         ON CONFLICT(email) DO NOTHING`
      )
      .bind(id, input.email)
      .run();

    return {
      subscribed: true,
      email: input.email,
    };
  }

  async submitContactMessage(body: unknown) {
    const input = validateContactMessageBody(body);
    const id = generateId();
    await this.db
      .prepare(
        `INSERT INTO contact_messages (id, name, email, phone, message, status)
         VALUES (?, ?, ?, ?, ?, 'New')`
      )
      .bind(id, input.name, input.email, input.phone, input.message)
      .run();

    return {
      id,
      received: true,
    };
  }

  // --- Custom Cake Requests ---
  async createPublicCustomRequest(body: unknown) {
    const input = validatePublicCustomRequestBody(body, this.cloudinaryCloudName);
    const id = generateId();

    await this.db
      .prepare(
        `INSERT INTO custom_requests (
           id, customer_name, phone, cake_type, cake_size, flavour, egg_type,
           delivery_date, delivery_address, reference_image_url, special_instructions, status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`
      )
      .bind(
        id,
        input.customer_name,
        input.phone,
        input.cake_type,
        input.cake_size,
        input.flavour,
        input.egg_type,
        input.delivery_date,
        input.delivery_address,
        input.reference_image_url,
        input.special_instructions
      )
      .run();

    return {
      id,
      status: 'New',
      customerName: input.customer_name,
      deliveryDate: input.delivery_date,
    };
  }

  async listAdminCustomRequests(statusFilter?: string) {
    const hasFilter = statusFilter && statusFilter !== 'All';
    const res = hasFilter
      ? await this.db
          .prepare(
            `SELECT * FROM custom_requests WHERE status = ? ORDER BY created_at DESC LIMIT 100`
          )
          .bind(statusFilter)
          .all<Record<string, unknown>>()
      : await this.db
          .prepare(`SELECT * FROM custom_requests ORDER BY created_at DESC LIMIT 100`)
          .all<Record<string, unknown>>();

    const notesRes = await this.db
      .prepare(
        `SELECT id, custom_request_id, note, created_at
         FROM custom_request_notes
         ORDER BY created_at DESC`
      )
      .all<Record<string, unknown>>();

    const notesMap = new Map<string, Array<{ id: string; note: string; createdAt: string }>>();
    for (const n of notesRes.results) {
      const reqId = String(n.custom_request_id);
      const list = notesMap.get(reqId) ?? [];
      list.push({
        id: String(n.id),
        note: String(n.note),
        createdAt: String(n.created_at),
      });
      notesMap.set(reqId, list);
    }

    return res.results.map((r) => ({
      id: String(r.id),
      customerName: String(r.customer_name),
      phone: String(r.phone),
      cakeType: String(r.cake_type),
      cakeSize: String(r.cake_size),
      flavour: String(r.flavour),
      eggType: String(r.egg_type),
      deliveryDate: String(r.delivery_date),
      deliveryAddress: String(r.delivery_address),
      referenceImageUrl: String(r.reference_image_url || ''),
      specialInstructions: String(r.special_instructions || ''),
      status: String(r.status),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      notes: notesMap.get(String(r.id)) ?? [],
    }));
  }

  async updateAdminCustomRequest(id: string, body: unknown, adminId: string) {
    const existing = await this.db
      .prepare('SELECT id, status FROM custom_requests WHERE id = ? LIMIT 1')
      .bind(id)
      .first<{ id: string; status: string }>();

    if (!existing) {
      throw notFound('Custom cake request not found', 'CUSTOM_REQUEST_NOT_FOUND');
    }

    const input = validateUpdateCustomRequestBody(body);

    if (input.status) {
      await this.db
        .prepare(
          `UPDATE custom_requests
           SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .bind(input.status, id)
        .run();
    }

    if (input.note) {
      await this.db
        .prepare(
          `INSERT INTO custom_request_notes (id, custom_request_id, admin_id, note)
           VALUES (?, ?, ?, ?)`
        )
        .bind(generateId(), id, adminId, input.note)
        .run();
    }

    await this.audit?.log({
      adminId,
      actionType: 'CUSTOM_REQUEST_UPDATED',
      resourceType: 'custom_request',
      resourceId: id,
      metadata: { status: input.status || existing.status, noteAdded: Boolean(input.note) },
    });

    const all = await this.listAdminCustomRequests();
    return all.find((r) => r.id === id);
  }

  // --- Coupons ---
  async listAdminCoupons() {
    const res = await this.db
      .prepare('SELECT * FROM coupons ORDER BY created_at DESC')
      .all<CouponRow>();

    return res.results.map((c) => ({
      id: c.id,
      code: c.code,
      discountType: c.discount_type,
      discountValue: Math.round(c.discount_value / 100),
      minimumOrderBdt: minorToBdt(c.minimum_order),
      isActive: c.is_active === 1,
      startsAt: c.starts_at,
      expiresAt: c.expires_at,
      createdAt: c.created_at,
    }));
  }

  async createAdminCoupon(body: unknown, adminId: string) {
    const input = validateCouponBody(body);
    const id = generateId();
    try {
      await this.db
        .prepare(
          `INSERT INTO coupons (id, code, discount_type, discount_value, minimum_order, is_active, starts_at, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          id,
          input.code,
          input.discount_type,
          input.discount_value,
          input.minimum_order,
          input.is_active,
          input.starts_at,
          input.expires_at
        )
        .run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        throw conflict('A coupon with this code already exists', 'DUPLICATE_COUPON');
      }
      throw err;
    }

    await this.audit?.log({
      adminId,
      actionType: 'COUPON_CREATED',
      resourceType: 'coupon',
      resourceId: id,
      metadata: { code: input.code, discountType: input.discount_type },
    });

    return {
      id,
      code: input.code,
      discountType: input.discount_type,
      discountValue: Math.round(input.discount_value / 100),
      minimumOrderBdt: minorToBdt(input.minimum_order),
      isActive: input.is_active === 1,
      startsAt: input.starts_at,
      expiresAt: input.expires_at,
    };
  }

  async updateAdminCoupon(id: string, body: unknown, adminId: string) {
    const existing = await this.db
      .prepare('SELECT id FROM coupons WHERE id = ? LIMIT 1')
      .bind(id)
      .first<{ id: string }>();
    if (!existing) {
      throw notFound('Coupon not found', 'COUPON_NOT_FOUND');
    }

    const input = validateCouponBody(body);
    try {
      await this.db
        .prepare(
          `UPDATE coupons
           SET code = ?, discount_type = ?, discount_value = ?, minimum_order = ?,
               is_active = ?, starts_at = ?, expires_at = ?,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .bind(
          input.code,
          input.discount_type,
          input.discount_value,
          input.minimum_order,
          input.is_active,
          input.starts_at,
          input.expires_at,
          id
        )
        .run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        throw conflict('Another coupon with this code already exists', 'DUPLICATE_COUPON');
      }
      throw err;
    }

    await this.audit?.log({
      adminId,
      actionType: 'COUPON_UPDATED',
      resourceType: 'coupon',
      resourceId: id,
      metadata: { code: input.code, isActive: input.is_active === 1 },
    });

    return {
      id,
      code: input.code,
      discountType: input.discount_type,
      discountValue: Math.round(input.discount_value / 100),
      minimumOrderBdt: minorToBdt(input.minimum_order),
      isActive: input.is_active === 1,
      startsAt: input.starts_at,
      expiresAt: input.expires_at,
    };
  }

  async deleteAdminCoupon(id: string, adminId: string) {
    const existing = await this.db
      .prepare('SELECT id, code FROM coupons WHERE id = ? LIMIT 1')
      .bind(id)
      .first<{ id: string; code: string }>();
    if (!existing) {
      throw notFound('Coupon not found', 'COUPON_NOT_FOUND');
    }
    await this.db.prepare('DELETE FROM coupons WHERE id = ?').bind(id).run();
    await this.audit?.log({
      adminId,
      actionType: 'COUPON_DELETED',
      resourceType: 'coupon',
      resourceId: id,
      metadata: { code: existing.code },
    });
    return { deleted: true, id };
  }

  // --- Reviews ---
  async listPublicApprovedReviews() {
    const res = await this.db
      .prepare(
        `SELECT r.id, r.customer_name, r.product_id, p.name AS product_name,
                r.rating, r.review_text, r.created_at
         FROM reviews r
         LEFT JOIN products p ON p.id = r.product_id
         WHERE r.is_approved = 1
         ORDER BY r.created_at DESC
         LIMIT 20`
      )
      .all<ReviewRow>();

    return res.results.map((r) => ({
      id: r.id,
      customerName: r.customer_name,
      productId: r.product_id,
      productName: r.product_name || 'Maison Cake Signature',
      rating: r.rating,
      reviewText: r.review_text,
      createdAt: r.created_at,
    }));
  }

  async listAdminReviews() {
    const res = await this.db
      .prepare(
        `SELECT r.id, r.customer_name, r.product_id, p.name AS product_name,
                r.rating, r.review_text, r.is_approved, r.created_at
         FROM reviews r
         LEFT JOIN products p ON p.id = r.product_id
         ORDER BY r.created_at DESC`
      )
      .all<ReviewRow>();

    return res.results.map((r) => ({
      id: r.id,
      customerName: r.customer_name,
      productId: r.product_id,
      productName: r.product_name || 'Signature Cake',
      rating: r.rating,
      reviewText: r.review_text,
      isApproved: r.is_approved === 1,
      status: r.is_approved === 1 ? 'Published' : 'Pending',
      createdAt: r.created_at,
    }));
  }

  async updateAdminReview(id: string, body: unknown, adminId: string) {
    const existing = await this.db
      .prepare('SELECT id FROM reviews WHERE id = ? LIMIT 1')
      .bind(id)
      .first<{ id: string }>();
    if (!existing) {
      throw notFound('Review not found', 'REVIEW_NOT_FOUND');
    }

    const input = validateReviewModerationBody(body);
    await this.db
      .prepare(
        `UPDATE reviews SET is_approved = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
      )
      .bind(input.is_approved, id)
      .run();

    await this.audit?.log({
      adminId,
      actionType: 'REVIEW_MODERATED',
      resourceType: 'review',
      resourceId: id,
      metadata: { isApproved: input.is_approved === 1 },
    });

    return { id, isApproved: input.is_approved === 1 };
  }

  async deleteAdminReview(id: string, adminId: string) {
    const existing = await this.db
      .prepare('SELECT id FROM reviews WHERE id = ? LIMIT 1')
      .bind(id)
      .first<{ id: string }>();
    if (!existing) {
      throw notFound('Review not found', 'REVIEW_NOT_FOUND');
    }
    await this.db.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
    await this.audit?.log({
      adminId,
      actionType: 'REVIEW_DELETED',
      resourceType: 'review',
      resourceId: id,
    });
    return { deleted: true, id };
  }

  // --- Homepage Banners ---
  async listAdminBanners() {
    const res = await this.db
      .prepare('SELECT * FROM banners ORDER BY sort_order ASC, created_at DESC')
      .all<BannerRow>();

    return res.results.map((b) => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      imageUrl: b.image_url,
      buttonText: b.button_text,
      buttonLink: b.button_link,
      isActive: b.is_active === 1,
      sortOrder: b.sort_order,
      createdAt: b.created_at,
    }));
  }

  async createAdminBanner(body: unknown, adminId: string) {
    const input = validateBannerBody(body, this.cloudinaryCloudName);
    const id = generateId();
    await this.db
      .prepare(
        `INSERT INTO banners (id, title, subtitle, image_url, button_text, button_link, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.title,
        input.subtitle,
        input.image_url,
        input.button_text,
        input.button_link,
        input.is_active,
        input.sort_order
      )
      .run();

    await this.audit?.log({
      adminId,
      actionType: 'BANNER_CREATED',
      resourceType: 'banner',
      resourceId: id,
      metadata: { title: input.title },
    });

    return {
      id,
      title: input.title,
      subtitle: input.subtitle,
      imageUrl: input.image_url,
      buttonText: input.button_text,
      buttonLink: input.button_link,
      isActive: input.is_active === 1,
      sortOrder: input.sort_order,
    };
  }

  async updateAdminBanner(id: string, body: unknown, adminId: string) {
    const existing = await this.db
      .prepare('SELECT id FROM banners WHERE id = ? LIMIT 1')
      .bind(id)
      .first<{ id: string }>();
    if (!existing) {
      throw notFound('Banner not found', 'BANNER_NOT_FOUND');
    }

    const input = validateBannerBody(body, this.cloudinaryCloudName);
    await this.db
      .prepare(
        `UPDATE banners
         SET title = ?, subtitle = ?, image_url = ?, button_text = ?, button_link = ?,
             is_active = ?, sort_order = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(
        input.title,
        input.subtitle,
        input.image_url,
        input.button_text,
        input.button_link,
        input.is_active,
        input.sort_order,
        id
      )
      .run();

    await this.audit?.log({
      adminId,
      actionType: 'BANNER_UPDATED',
      resourceType: 'banner',
      resourceId: id,
      metadata: { title: input.title, isActive: input.is_active === 1 },
    });

    return {
      id,
      title: input.title,
      subtitle: input.subtitle,
      imageUrl: input.image_url,
      buttonText: input.button_text,
      buttonLink: input.button_link,
      isActive: input.is_active === 1,
      sortOrder: input.sort_order,
    };
  }

  async deleteAdminBanner(id: string, adminId: string) {
    const existing = await this.db
      .prepare('SELECT id FROM banners WHERE id = ? LIMIT 1')
      .bind(id)
      .first<{ id: string }>();
    if (!existing) {
      throw notFound('Banner not found', 'BANNER_NOT_FOUND');
    }
    await this.db.prepare('DELETE FROM banners WHERE id = ?').bind(id).run();
    await this.audit?.log({
      adminId,
      actionType: 'BANNER_DELETED',
      resourceType: 'banner',
      resourceId: id,
    });
    return { deleted: true, id };
  }
}
