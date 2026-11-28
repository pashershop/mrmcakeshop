import { CouponRow, ProductRow, ProductVariantRow, ShopSettingsRow } from '../types/api.ts';
import { D1Database, D1PreparedStatement } from '../types/env.ts';
import { generateId, normalizeBangladeshPhone } from '../utils/crypto.ts';
import { badRequest, conflict, notFound } from '../utils/errors.ts';
import {
  ALLOWED_ORDER_TRANSITIONS,
  OrderStatusType,
  validateCreateCustomerOrderBody,
  validateOrderPaymentBody,
  validateOrderStatusBody,
} from '../validators/operations.validator.ts';
import { AuditService } from './audit.service.ts';

function minorToBdt(minor: number): number {
  return Math.round(minor / 100);
}

function generateOrderNumber(): string {
  const year = new Date().getUTCFullYear();
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  const seq = String((bytes[0] % 9000) + 1000);
  return `MC-${year}-${seq}`;
}

export class OrderService {
  constructor(
    private readonly db: D1Database,
    private readonly audit?: AuditService
  ) {}

  async validateCouponForSubtotal(
    codeRaw: string,
    subtotalMinor: number
  ): Promise<{
    coupon: CouponRow;
    discountMinor: number;
  }> {
    const code = codeRaw.trim().toUpperCase();
    if (!code) {
      throw badRequest('Coupon code is required', 'VALIDATION_ERROR');
    }

    const coupon = await this.db
      .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? LIMIT 1')
      .bind(code)
      .first<CouponRow>();

    if (!coupon || coupon.is_active !== 1) {
      throw badRequest('Invalid or inactive coupon code', 'INVALID_COUPON');
    }

    const nowMs = Date.now();
    if (coupon.starts_at) {
      const startsMs = Date.parse(coupon.starts_at);
      if (Number.isFinite(startsMs) && startsMs > nowMs) {
        throw badRequest('This coupon is not active yet', 'COUPON_NOT_STARTED');
      }
    }
    if (coupon.expires_at) {
      const expiresMs = Date.parse(coupon.expires_at);
      if (Number.isFinite(expiresMs) && expiresMs < nowMs) {
        throw badRequest('This coupon has expired', 'COUPON_EXPIRED');
      }
    }
    if (subtotalMinor < coupon.minimum_order) {
      throw badRequest(
        `Minimum order of ৳${minorToBdt(coupon.minimum_order)} required for this coupon`,
        'COUPON_MIN_ORDER'
      );
    }

    let discountMinor = 0;
    if (coupon.discount_type === 'Percentage') {
      // discount_value stored as percentage * 100 (e.g. 10% -> 1000)
      discountMinor = Math.floor((subtotalMinor * coupon.discount_value) / 10000);
    } else {
      discountMinor = coupon.discount_value;
    }
    discountMinor = Math.max(0, Math.min(subtotalMinor, discountMinor));

    return { coupon, discountMinor };
  }

  async createCustomerOrder(body: unknown) {
    const input = validateCreateCustomerOrderBody(body);

    // 1. Check idempotency if client supplied a key
    if (input.idempotency_key) {
      const existingOrder = await this.db
        .prepare(
          `SELECT id, order_number, subtotal, delivery_charge, discount, total, order_status, payment_status, created_at
           FROM orders WHERE idempotency_key = ? LIMIT 1`
        )
        .bind(input.idempotency_key)
        .first<{
          id: string;
          order_number: string;
          subtotal: number;
          delivery_charge: number;
          discount: number;
          total: number;
          order_status: string;
          payment_status: string;
          created_at: string;
        }>();

      if (existingOrder) {
        return {
          id: existingOrder.id,
          orderNumber: existingOrder.order_number,
          subtotalBdt: minorToBdt(existingOrder.subtotal),
          deliveryChargeBdt: minorToBdt(existingOrder.delivery_charge),
          discountBdt: minorToBdt(existingOrder.discount),
          totalBdt: minorToBdt(existingOrder.total),
          orderStatus: existingOrder.order_status,
          paymentStatus: existingOrder.payment_status,
          createdAt: existingOrder.created_at,
          deduplicated: true,
        };
      }
    }

    // 2. Load shop settings for accepting_orders, delivery charges, min order
    const settingsRow = await this.db
      .prepare('SELECT * FROM shop_settings WHERE id = 1 LIMIT 1')
      .first<ShopSettingsRow>();

    let deliveryCfg = {
      standard_fee_minor: 12000,
      inside_fee_minor: 12000,
      outside_fee_minor: 25000,
      free_above_minor: 300000,
      minimum_order_minor: 0,
      accepting_orders: true,
    };

    if (settingsRow?.delivery_settings_json) {
      try {
        const parsed = JSON.parse(settingsRow.delivery_settings_json) as Record<string, unknown>;
        deliveryCfg = {
          standard_fee_minor: Number(parsed.standard_fee_minor ?? 12000),
          inside_fee_minor: Number(parsed.inside_fee_minor ?? parsed.standard_fee_minor ?? 12000),
          outside_fee_minor: Number(parsed.outside_fee_minor ?? 25000),
          free_above_minor: Number(parsed.free_above_minor ?? 300000),
          minimum_order_minor: Number(parsed.minimum_order_minor ?? 0),
          accepting_orders: parsed.accepting_orders !== false,
        };
      } catch {
        // use defaults
      }
    }

    if (!deliveryCfg.accepting_orders) {
      throw badRequest(
        'Maison Cake is currently paused for new orders. Please contact us directly.',
        'SHOP_NOT_ACCEPTING_ORDERS'
      );
    }

    // 3. Authoritatively compute every line item price from D1
    let subtotalMinor = 0;
    const preparedItems: Array<{
      id: string;
      productId: string;
      variantId: string | null;
      productNameSnapshot: string;
      sizeSnapshot: string;
      flavourSnapshot: string;
      eggTypeSnapshot: string;
      unitPriceMinor: number;
      quantity: number;
      lineTotalMinor: number;
    }> = [];

    for (const item of input.items) {
      const product = await this.db
        .prepare(
          `SELECT p.* FROM products p
           INNER JOIN categories c ON c.id = p.category_id
           WHERE p.id = ? AND p.is_available = 1 AND c.is_active = 1
           LIMIT 1`
        )
        .bind(item.product_id)
        .first<ProductRow>();

      if (!product) {
        throw badRequest(
          'One or more selected cakes are no longer available',
          'PRODUCT_UNAVAILABLE'
        );
      }

      let matchedVariant: ProductVariantRow | null = null;
      if (item.variant_id) {
        matchedVariant = await this.db
          .prepare(
            `SELECT * FROM product_variants
             WHERE id = ? AND product_id = ? AND is_available = 1 LIMIT 1`
          )
          .bind(item.variant_id, product.id)
          .first<ProductVariantRow>();
      } else if (item.size || item.flavour || item.egg_type) {
        const allVariants = await this.db
          .prepare(
            `SELECT * FROM product_variants
             WHERE product_id = ? AND is_available = 1`
          )
          .bind(product.id)
          .all<ProductVariantRow>();
        matchedVariant =
          allVariants.results.find(
            (v) =>
              (!item.size || v.size === item.size) &&
              (!item.flavour || v.flavour === item.flavour) &&
              (!item.egg_type || v.egg_type === item.egg_type)
          ) ?? null;
      }

      const unitPriceMinor = Math.max(
        0,
        Number(product.base_price) + Number(matchedVariant?.additional_price ?? 0)
      );
      const lineTotalMinor = unitPriceMinor * item.quantity;
      subtotalMinor += lineTotalMinor;

      preparedItems.push({
        id: generateId(),
        productId: product.id,
        variantId: matchedVariant?.id ?? null,
        productNameSnapshot: product.name,
        sizeSnapshot: matchedVariant?.size || item.size || '1 lb',
        flavourSnapshot: matchedVariant?.flavour || item.flavour || 'Signature',
        eggTypeSnapshot: matchedVariant?.egg_type || item.egg_type || 'With Egg',
        unitPriceMinor,
        quantity: item.quantity,
        lineTotalMinor,
      });
    }

    if (deliveryCfg.minimum_order_minor > 0 && subtotalMinor < deliveryCfg.minimum_order_minor) {
      throw badRequest(
        `Minimum order amount is ৳${minorToBdt(deliveryCfg.minimum_order_minor)}`,
        'MINIMUM_ORDER_NOT_MET'
      );
    }

    // 4. Compute server-side delivery charge
    const isInsideDhaka = input.district.trim().toLowerCase() === 'dhaka';
    const baseDeliveryMinor = isInsideDhaka
      ? deliveryCfg.inside_fee_minor
      : deliveryCfg.outside_fee_minor;
    const deliveryChargeMinor =
      deliveryCfg.free_above_minor > 0 && subtotalMinor >= deliveryCfg.free_above_minor
        ? 0
        : Math.max(0, baseDeliveryMinor);

    // 5. Server-side coupon validation
    let discountMinor = 0;
    let appliedCouponCode = '';
    if (input.coupon_code) {
      const couponResult = await this.validateCouponForSubtotal(input.coupon_code, subtotalMinor);
      discountMinor = couponResult.discountMinor;
      appliedCouponCode = couponResult.coupon.code;
    }

    const totalMinor = Math.max(0, subtotalMinor + deliveryChargeMinor - discountMinor);

    // 6. Upsert customer record by phone
    const normalizedPhone = normalizeBangladeshPhone(input.phone) || input.phone.trim();
    const existingCustomer = await this.db
      .prepare('SELECT id FROM customers WHERE phone = ? LIMIT 1')
      .bind(normalizedPhone)
      .first<{ id: string }>();

    const customerId = existingCustomer?.id || generateId();
    const orderId = generateId();
    const orderNumber = generateOrderNumber();

    const paymentStatus =
      input.payment_method !== 'Cash on Delivery' && input.payment_reference
        ? 'Pending Verification'
        : 'Unpaid';

    const statements: D1PreparedStatement[] = [];

    if (existingCustomer) {
      statements.push(
        this.db
          .prepare(
            `UPDATE customers
             SET full_name = ?, email = COALESCE(NULLIF(?, ''), email), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
             WHERE id = ?`
          )
          .bind(input.full_name, input.email, customerId)
      );
    } else {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO customers (id, full_name, phone, email) VALUES (?, ?, ?, ?)`
          )
          .bind(customerId, input.full_name, normalizedPhone, input.email || null)
      );
    }

    statements.push(
      this.db
        .prepare(
          `INSERT INTO orders (
             id, order_number, customer_id, delivery_address, district, area,
             delivery_date, delivery_time, payment_method, payment_status,
             payment_reference, subtotal, delivery_charge, discount, total,
             coupon_code, order_notes, internal_notes, order_status, idempotency_key
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'Pending', ?)`
        )
        .bind(
          orderId,
          orderNumber,
          customerId,
          input.delivery_address,
          input.district,
          input.area,
          input.delivery_date,
          input.delivery_time,
          input.payment_method,
          paymentStatus,
          input.payment_reference,
          subtotalMinor,
          deliveryChargeMinor,
          discountMinor,
          totalMinor,
          appliedCouponCode,
          input.order_notes,
          input.idempotency_key || null
        )
    );

    for (const item of preparedItems) {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO order_items (
               id, order_id, product_id, variant_id, product_name_snapshot,
               size_snapshot, flavour_snapshot, egg_type_snapshot,
               unit_price, quantity, line_total
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            item.id,
            orderId,
            item.productId,
            item.variantId,
            item.productNameSnapshot,
            item.sizeSnapshot,
            item.flavourSnapshot,
            item.eggTypeSnapshot,
            item.unitPriceMinor,
            item.quantity,
            item.lineTotalMinor
          )
      );
    }

    statements.push(
      this.db
        .prepare(
          `INSERT INTO order_status_history (id, order_id, previous_status, new_status, note, changed_by_admin_id)
           VALUES (?, ?, NULL, 'Pending', 'Order placed via storefront checkout', NULL)`
        )
        .bind(generateId(), orderId)
    );

    statements.push(
      this.db
        .prepare(
          `INSERT INTO payment_transactions (
             id, order_id, payment_method, payment_status, transaction_reference,
             sender_number, amount, notes
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          generateId(),
          orderId,
          input.payment_method,
          paymentStatus,
          input.payment_reference,
          input.sender_number,
          totalMinor,
          input.payment_method === 'Cash on Delivery'
            ? 'Cash on Delivery selected'
            : 'Customer submitted manual mobile payment reference'
        )
    );

    await this.db.batch(statements);

    return {
      id: orderId,
      orderNumber,
      subtotalBdt: minorToBdt(subtotalMinor),
      deliveryChargeBdt: minorToBdt(deliveryChargeMinor),
      discountBdt: minorToBdt(discountMinor),
      totalBdt: minorToBdt(totalMinor),
      couponCode: appliedCouponCode || null,
      orderStatus: 'Pending',
      paymentStatus,
      paymentMethod: input.payment_method,
      deliveryDate: input.delivery_date,
      deliveryTime: input.delivery_time,
      items: preparedItems.map((i) => ({
        productName: i.productNameSnapshot,
        size: i.sizeSnapshot,
        flavour: i.flavourSnapshot,
        eggType: i.eggTypeSnapshot,
        unitPriceBdt: minorToBdt(i.unitPriceMinor),
        quantity: i.quantity,
        lineTotalBdt: minorToBdt(i.lineTotalMinor),
      })),
    };
  }

  async trackPublicOrder(orderNumberRaw: string, phoneRaw: string) {
    const orderNumber = orderNumberRaw.trim().toUpperCase();
    const phoneNorm = normalizeBangladeshPhone(phoneRaw.trim());

    if (!orderNumber || !phoneNorm) {
      throw badRequest('Both Order Number and Mobile Number are required', 'VALIDATION_ERROR');
    }

    const order = await this.db
      .prepare(
        `SELECT o.id, o.order_number, o.delivery_address, o.district, o.area,
                o.delivery_date, o.delivery_time, o.payment_method, o.payment_status,
                o.subtotal, o.delivery_charge, o.discount, o.total, o.coupon_code,
                o.order_status, o.created_at, o.updated_at,
                c.full_name AS customer_name, c.phone AS customer_phone
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         WHERE UPPER(o.order_number) = ?
         LIMIT 1`
      )
      .bind(orderNumber)
      .first<Record<string, unknown>>();

    if (!order) {
      throw notFound('No order matched that Order Number and mobile number', 'ORDER_NOT_FOUND');
    }

    const storedPhoneNorm = normalizeBangladeshPhone(String(order.customer_phone || ''));
    if (storedPhoneNorm !== phoneNorm) {
      throw notFound('No order matched that Order Number and mobile number', 'ORDER_NOT_FOUND');
    }

    const [itemsRes, historyRes] = await Promise.all([
      this.db
        .prepare(
          `SELECT product_name_snapshot, size_snapshot, flavour_snapshot, egg_type_snapshot,
                  unit_price, quantity, line_total
           FROM order_items WHERE order_id = ? ORDER BY created_at ASC`
        )
        .bind(order.id)
        .all<Record<string, unknown>>(),
      this.db
        .prepare(
          `SELECT new_status, note, created_at
           FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC`
        )
        .bind(order.id)
        .all<Record<string, unknown>>(),
    ]);

    return {
      orderNumber: String(order.order_number),
      customerName: String(order.customer_name),
      district: String(order.district),
      area: String(order.area),
      deliveryDate: String(order.delivery_date),
      deliveryTime: String(order.delivery_time),
      paymentMethod: String(order.payment_method),
      paymentStatus: String(order.payment_status),
      orderStatus: String(order.order_status),
      subtotalBdt: minorToBdt(Number(order.subtotal)),
      deliveryChargeBdt: minorToBdt(Number(order.delivery_charge)),
      discountBdt: minorToBdt(Number(order.discount)),
      totalBdt: minorToBdt(Number(order.total)),
      createdAt: String(order.created_at),
      items: itemsRes.results.map((i) => ({
        productName: String(i.product_name_snapshot),
        size: String(i.size_snapshot),
        flavour: String(i.flavour_snapshot),
        eggType: String(i.egg_type_snapshot),
        unitPriceBdt: minorToBdt(Number(i.unit_price)),
        quantity: Number(i.quantity),
        lineTotalBdt: minorToBdt(Number(i.line_total)),
      })),
      history: historyRes.results.map((h) => ({
        status: String(h.new_status),
        note: String(h.note || ''),
        createdAt: String(h.created_at),
      })),
    };
  }

  async listAdminOrders(url: URL) {
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
    const status = url.searchParams.get('status')?.trim() || '';
    const from = url.searchParams.get('from')?.trim() || '';
    const to = url.searchParams.get('to')?.trim() || '';
    const pageRaw = Number.parseInt(url.searchParams.get('page') || '1', 10);
    const limitRaw = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
    const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(100, limitRaw) : 100;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      conditions.push(
        "(LOWER(o.order_number) LIKE ? ESCAPE '\\' OR LOWER(c.full_name) LIKE ? ESCAPE '\\' OR c.phone LIKE ? ESCAPE '\\')"
      );
      const escaped = search.replace(/[\\%_]/g, '\\$&');
      const term = `%${escaped}%`;
      params.push(term, term, term);
    }
    if (status && status !== 'All') {
      conditions.push('o.order_status = ?');
      params.push(status);
    }
    if (from) {
      conditions.push('o.created_at >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('o.created_at <= ?');
      params.push(`${to}T23:59:59Z`);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await this.db
      .prepare(
        `SELECT o.id, o.order_number, c.id AS customer_id, c.full_name AS customer_name, c.phone AS customer_phone,
                o.district, o.area, o.delivery_address, o.delivery_date, o.delivery_time,
                o.payment_method, o.payment_status, o.payment_reference,
                o.subtotal, o.delivery_charge, o.discount, o.total, o.coupon_code,
                o.order_notes, o.internal_notes, o.order_status, o.created_at, o.updated_at,
                (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         ${whereSql}
         ORDER BY o.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .bind(...params, limit, offset)
      .all<Record<string, unknown>>();

    return res.results.map((o) => ({
      id: String(o.id),
      orderNumber: String(o.order_number),
      customerId: String(o.customer_id),
      customerName: String(o.customer_name),
      customerPhone: String(o.customer_phone),
      district: String(o.district),
      area: String(o.area),
      deliveryAddress: String(o.delivery_address),
      deliveryDate: String(o.delivery_date),
      deliveryTime: String(o.delivery_time),
      paymentMethod: String(o.payment_method),
      paymentStatus: String(o.payment_status),
      paymentReference: String(o.payment_reference || ''),
      subtotalBdt: minorToBdt(Number(o.subtotal)),
      deliveryChargeBdt: minorToBdt(Number(o.delivery_charge)),
      discountBdt: minorToBdt(Number(o.discount)),
      totalBdt: minorToBdt(Number(o.total)),
      couponCode: String(o.coupon_code || ''),
      orderNotes: String(o.order_notes || ''),
      internalNotes: String(o.internal_notes || ''),
      orderStatus: String(o.order_status),
      itemCount: Number(o.item_count ?? 0),
      createdAt: String(o.created_at),
      updatedAt: String(o.updated_at),
    }));
  }

  async getAdminOrderDetails(orderId: string) {
    const order = await this.db
      .prepare(
        `SELECT o.*, c.full_name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         WHERE o.id = ? LIMIT 1`
      )
      .bind(orderId)
      .first<Record<string, unknown>>();

    if (!order) {
      throw notFound('Order not found', 'ORDER_NOT_FOUND');
    }

    const [itemsRes, historyRes, txRes] = await Promise.all([
      this.db
        .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at ASC')
        .bind(orderId)
        .all<Record<string, unknown>>(),
      this.db
        .prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at DESC')
        .bind(orderId)
        .all<Record<string, unknown>>(),
      this.db
        .prepare('SELECT * FROM payment_transactions WHERE order_id = ? ORDER BY created_at DESC')
        .bind(orderId)
        .all<Record<string, unknown>>(),
    ]);

    return {
      id: String(order.id),
      orderNumber: String(order.order_number),
      customerName: String(order.customer_name),
      customerPhone: String(order.customer_phone),
      customerEmail: String(order.customer_email || ''),
      district: String(order.district),
      area: String(order.area),
      deliveryAddress: String(order.delivery_address),
      deliveryDate: String(order.delivery_date),
      deliveryTime: String(order.delivery_time),
      paymentMethod: String(order.payment_method),
      paymentStatus: String(order.payment_status),
      paymentReference: String(order.payment_reference || ''),
      subtotalBdt: minorToBdt(Number(order.subtotal)),
      deliveryChargeBdt: minorToBdt(Number(order.delivery_charge)),
      discountBdt: minorToBdt(Number(order.discount)),
      totalBdt: minorToBdt(Number(order.total)),
      couponCode: String(order.coupon_code || ''),
      orderNotes: String(order.order_notes || ''),
      internalNotes: String(order.internal_notes || ''),
      orderStatus: String(order.order_status),
      allowedNextStatuses:
        ALLOWED_ORDER_TRANSITIONS[order.order_status as OrderStatusType] ?? [],
      createdAt: String(order.created_at),
      items: itemsRes.results.map((i) => ({
        id: String(i.id),
        productId: i.product_id ? String(i.product_id) : null,
        productName: String(i.product_name_snapshot),
        size: String(i.size_snapshot),
        flavour: String(i.flavour_snapshot),
        eggType: String(i.egg_type_snapshot),
        unitPriceBdt: minorToBdt(Number(i.unit_price)),
        quantity: Number(i.quantity),
        lineTotalBdt: minorToBdt(Number(i.line_total)),
      })),
      statusHistory: historyRes.results.map((h) => ({
        id: String(h.id),
        previousStatus: h.previous_status ? String(h.previous_status) : null,
        newStatus: String(h.new_status),
        note: String(h.note || ''),
        createdAt: String(h.created_at),
      })),
      paymentTransactions: txRes.results.map((t) => ({
        id: String(t.id),
        paymentMethod: String(t.payment_method),
        paymentStatus: String(t.payment_status),
        transactionReference: String(t.transaction_reference || ''),
        senderNumber: String(t.sender_number || ''),
        amountBdt: minorToBdt(Number(t.amount)),
        verifiedAt: t.verified_at ? String(t.verified_at) : null,
        notes: String(t.notes || ''),
        createdAt: String(t.created_at),
      })),
    };
  }

  async updateAdminOrderStatus(orderId: string, body: unknown, adminId: string) {
    const input = validateOrderStatusBody(body);
    const existing = await this.db
      .prepare('SELECT id, order_number, order_status, internal_notes FROM orders WHERE id = ? LIMIT 1')
      .bind(orderId)
      .first<{
        id: string;
        order_number: string;
        order_status: OrderStatusType;
        internal_notes: string;
      }>();

    if (!existing) {
      throw notFound('Order not found', 'ORDER_NOT_FOUND');
    }

    if (existing.order_status !== input.status) {
      const allowed = ALLOWED_ORDER_TRANSITIONS[existing.order_status] ?? [];
      if (!allowed.includes(input.status)) {
        throw conflict(
          `Cannot transition order from "${existing.order_status}" to "${input.status}"`,
          'INVALID_STATUS_TRANSITION'
        );
      }
    }

    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(
          `UPDATE orders
           SET order_status = ?,
               internal_notes = COALESCE(?, internal_notes),
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .bind(input.status, input.internal_notes ?? null, orderId),
    ];

    if (existing.order_status !== input.status || input.note) {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO order_status_history (id, order_id, previous_status, new_status, note, changed_by_admin_id)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .bind(
            generateId(),
            orderId,
            existing.order_status,
            input.status,
            input.note || `Status updated to ${input.status}`,
            adminId
          )
      );
    }

    await this.db.batch(statements);

    await this.audit?.log({
      adminId,
      actionType: 'ORDER_STATUS_CHANGED',
      resourceType: 'order',
      resourceId: orderId,
      metadata: {
        orderNumber: existing.order_number,
        previousStatus: existing.order_status,
        newStatus: input.status,
      },
    });

    return this.getAdminOrderDetails(orderId);
  }

  async verifyAdminOrderPayment(orderId: string, body: unknown, adminId: string) {
    const input = validateOrderPaymentBody(body);
    const existing = await this.db
      .prepare(
        'SELECT id, order_number, payment_method, payment_status, total FROM orders WHERE id = ? LIMIT 1'
      )
      .bind(orderId)
      .first<{
        id: string;
        order_number: string;
        payment_method: string;
        payment_status: string;
        total: number;
      }>();

    if (!existing) {
      throw notFound('Order not found', 'ORDER_NOT_FOUND');
    }

    const verifiedAt = input.payment_status === 'Paid' ? new Date().toISOString() : null;

    await this.db.batch([
      this.db
        .prepare(
          `UPDATE orders
           SET payment_status = ?,
               payment_reference = CASE WHEN ? != '' THEN ? ELSE payment_reference END,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .bind(input.payment_status, input.transaction_reference, input.transaction_reference, orderId),
      this.db
        .prepare(
          `INSERT INTO payment_transactions (
             id, order_id, payment_method, payment_status, transaction_reference,
             sender_number, amount, verified_by_admin_id, verified_at, notes
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          generateId(),
          orderId,
          existing.payment_method,
          input.payment_status,
          input.transaction_reference,
          input.sender_number,
          existing.total,
          adminId,
          verifiedAt,
          input.notes || `Payment marked as ${input.payment_status}`
        ),
    ]);

    await this.audit?.log({
      adminId,
      actionType: 'PAYMENT_VERIFIED',
      resourceType: 'order',
      resourceId: orderId,
      metadata: {
        orderNumber: existing.order_number,
        previousPaymentStatus: existing.payment_status,
        newPaymentStatus: input.payment_status,
      },
    });

    return this.getAdminOrderDetails(orderId);
  }

  async listAdminCustomers(url: URL) {
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
    const pageRaw = Number.parseInt(url.searchParams.get('page') || '1', 10);
    const limitRaw = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
    const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(100, limitRaw) : 100;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      conditions.push(
        "(LOWER(c.full_name) LIKE ? ESCAPE '\\' OR c.phone LIKE ? ESCAPE '\\' OR LOWER(COALESCE(c.email, '')) LIKE ? ESCAPE '\\')"
      );
      const escaped = search.replace(/[\\%_]/g, '\\$&');
      const term = `%${escaped}%`;
      params.push(term, term, term);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await this.db
      .prepare(
        `SELECT c.id, c.full_name, c.phone, c.email, c.created_at,
                COUNT(o.id) AS total_orders,
                SUM(CASE WHEN o.order_status = 'Delivered' THEN 1 ELSE 0 END) AS completed_orders,
                COALESCE(SUM(CASE WHEN o.order_status = 'Delivered' AND o.payment_status = 'Paid' THEN o.total ELSE 0 END), 0) AS total_spent_minor,
                MAX(o.created_at) AS latest_order_at
         FROM customers c
         LEFT JOIN orders o ON o.customer_id = c.id
         ${whereSql}
         GROUP BY c.id
         ORDER BY COALESCE(MAX(o.created_at), c.created_at) DESC
         LIMIT ? OFFSET ?`
      )
      .bind(...params, limit, offset)
      .all<Record<string, unknown>>();

    return res.results.map((r) => ({
      id: String(r.id),
      fullName: String(r.full_name),
      phone: String(r.phone),
      email: r.email ? String(r.email) : '',
      totalOrders: Number(r.total_orders ?? 0),
      completedOrders: Number(r.completed_orders ?? 0),
      totalSpentBdt: minorToBdt(Number(r.total_spent_minor ?? 0)),
      latestOrderAt: r.latest_order_at ? String(r.latest_order_at) : null,
      createdAt: String(r.created_at),
    }));
  }
}
