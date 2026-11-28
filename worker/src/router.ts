import { authenticateAdmin } from './middleware/authentication.ts';
import { requireAdminPermission } from './middleware/authorization.ts';
import { validateRequestOrigin, verifyCsrfProtection } from './middleware/csrf.ts';
import {
  clearRateLimit,
  enforceRateLimit,
  getClientIp,
  LOGIN_RATE_POLICY,
  PUBLIC_MUTATION_RATE_POLICY,
  SETUP_RATE_POLICY,
} from './middleware/rateLimit.ts';
import { AdminRepository } from './repositories/admin.repository.ts';
import { CategoryRepository } from './repositories/category.repository.ts';
import { ProductRepository } from './repositories/product.repository.ts';
import { AuditService } from './services/audit.service.ts';
import { AuthService } from './services/auth.service.ts';
import { CategoryService } from './services/category.service.ts';
import { CloudinaryService } from './services/cloudinary.service.ts';
import { MarketingService } from './services/marketing.service.ts';
import { OrderService } from './services/order.service.ts';
import { ProductService } from './services/product.service.ts';
import { SessionService } from './services/session.service.ts';
import { ShopSettingsService } from './services/shopSettings.service.ts';
import { Env } from './types/env.ts';
import { badRequest, notFound, payloadTooLarge } from './utils/errors.ts';
import { buildSecurityHeaders, jsonError, jsonSuccess } from './utils/response.ts';

async function readJsonBody(request: Request, env: Env): Promise<unknown> {
  const maxBytes = Number.parseInt(env.MAX_BODY_BYTES || '131072', 10) || 131072;
  const contentLength = request.headers.get('Content-Length');
  if (contentLength && Number(contentLength) > maxBytes) {
    throw payloadTooLarge();
  }

  const rawText = await request.text();
  if (new TextEncoder().encode(rawText).byteLength > maxBytes) {
    throw payloadTooLarge();
  }
  if (!rawText.trim()) {
    return {};
  }
  try {
    return JSON.parse(rawText);
  } catch {
    throw badRequest('Malformed JSON request body', 'INVALID_JSON');
  }
}

function matchPath(path: string, prefix: string): string | null {
  if (!path.startsWith(prefix)) return null;
  const rest = path.slice(prefix.length);
  if (!rest || rest.includes('/')) return null;
  return decodeURIComponent(rest).trim();
}

const PUBLIC_READ_CACHE = 'public, max-age=60, stale-while-revalidate=300';

export async function handleApiRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const origin = request.headers.get('Origin');
  const isHttps = url.protocol === 'https:';

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: buildSecurityHeaders(origin, env),
    });
  }

  try {
    const adminRepo = new AdminRepository(env.DB);
    const categoryRepo = new CategoryRepository(env.DB);
    const productRepo = new ProductRepository(env.DB);
    const auditService = new AuditService(env.DB);

    const sessionService = new SessionService(adminRepo, env);
    const authService = new AuthService(adminRepo, sessionService, env);
    const categoryService = new CategoryService(categoryRepo, auditService);
    const productService = new ProductService(productRepo, categoryRepo, auditService);
    const shopService = new ShopSettingsService(env.DB, auditService);
    const orderService = new OrderService(env.DB, auditService);
    const marketingService = new MarketingService(env.DB, auditService, env.CLOUDINARY_CLOUD_NAME);
    const cloudinaryService = new CloudinaryService(env, auditService);

    // Health check
    if (method === 'GET' && path === '/api/health') {
      return jsonSuccess({ status: 'ok' }, 200, origin, env);
    }

    // One-time Infrastructure Owner Admin Provisioning
    if (method === 'POST' && path === '/api/setup/admin') {
      const ip = getClientIp(request);
      await enforceRateLimit(env, ip, SETUP_RATE_POLICY);
      const setupSecret = request.headers.get('X-Setup-Secret');
      const body = await readJsonBody(request, env);
      const created = await authService.setupInitialAdmin(setupSecret, body);
      return jsonSuccess(
        {
          initialized: true,
          adminEmail: created.email,
        },
        201,
        origin,
        env
      );
    }

    // Authentication Endpoints
    if (method === 'POST' && path === '/api/auth/login') {
      validateRequestOrigin(request, env);
      const ip = getClientIp(request);
      await enforceRateLimit(env, ip, LOGIN_RATE_POLICY);
      const body = await readJsonBody(request, env);

      const emailKey =
        body && typeof body === 'object' && typeof (body as Record<string, unknown>).email === 'string'
          ? String((body as Record<string, unknown>).email).trim().toLowerCase()
          : '';
      if (emailKey) {
        await enforceRateLimit(env, `email:${emailKey}`, LOGIN_RATE_POLICY);
      }

      const result = await authService.login(body, isHttps);

      await clearRateLimit(env, ip, LOGIN_RATE_POLICY.scope);
      if (emailKey) {
        await clearRateLimit(env, `email:${emailKey}`, LOGIN_RATE_POLICY.scope);
      }

      return jsonSuccess(
        {
          admin: result.admin,
          csrfToken: result.csrfToken,
        },
        200,
        origin,
        env,
        { 'Set-Cookie': result.setCookieHeader }
      );
    }

    if (method === 'GET' && path === '/api/auth/me') {
      const { auth, csrfToken } = await authenticateAdmin(request, sessionService);
      return jsonSuccess(
        {
          authenticated: true,
          admin: {
            id: auth.adminId,
            email: auth.email,
            role: auth.role,
            lastLoginAt: auth.lastLoginAt,
          },
          csrfToken,
        },
        200,
        origin,
        env
      );
    }

    if (method === 'POST' && path === '/api/auth/logout') {
      const { auth } = await authenticateAdmin(request, sessionService);
      await verifyCsrfProtection(request, env, auth);
      const { clearCookieHeader } = await authService.logout(auth.sessionId, isHttps);
      return jsonSuccess(
        { loggedOut: true },
        200,
        origin,
        env,
        { 'Set-Cookie': clearCookieHeader }
      );
    }

    if (method === 'POST' && path === '/api/auth/change-password') {
      const { auth } = await authenticateAdmin(request, sessionService);
      requireAdminPermission(auth, 'admin:manage_settings');
      await verifyCsrfProtection(request, env, auth);
      const body = await readJsonBody(request, env);
      const nextSession = await authService.changePassword(auth, body, isHttps);
      return jsonSuccess(
        {
          passwordUpdated: true,
          csrfToken: nextSession.csrfToken,
        },
        200,
        origin,
        env,
        { 'Set-Cookie': nextSession.setCookieHeader }
      );
    }

    // Public Storefront Endpoints (PUBLIC scope — strictly active/public read-only data cached briefly)
    if (method === 'GET' && path === '/api/public/shop') {
      const settings = await shopService.getShopSettings();
      return jsonSuccess(settings, 200, origin, env, undefined, PUBLIC_READ_CACHE);
    }

    if (method === 'GET' && path === '/api/public/categories') {
      const categories = await categoryService.listPublicCategories();
      return jsonSuccess({ categories }, 200, origin, env, undefined, PUBLIC_READ_CACHE);
    }

    if (method === 'GET' && path === '/api/public/products') {
      const products = await productService.listPublicProducts(url);
      return jsonSuccess({ products }, 200, origin, env, undefined, PUBLIC_READ_CACHE);
    }

    if (method === 'GET' && path.startsWith('/api/public/products/')) {
      const slug = matchPath(path, '/api/public/products/');
      if (!slug) throw notFound('Product not found');
      const product = await productService.getPublicProductBySlug(slug);
      return jsonSuccess({ product }, 200, origin, env, undefined, PUBLIC_READ_CACHE);
    }

    if (method === 'GET' && path === '/api/public/banners') {
      const banners = await shopService.listPublicBanners();
      return jsonSuccess({ banners }, 200, origin, env, undefined, PUBLIC_READ_CACHE);
    }

    if (method === 'GET' && path === '/api/public/reviews') {
      const reviews = await marketingService.listPublicApprovedReviews();
      return jsonSuccess({ reviews }, 200, origin, env, undefined, PUBLIC_READ_CACHE);
    }

    if (method === 'POST' && path === '/api/public/coupons/validate') {
      validateRequestOrigin(request, env);
      const ip = getClientIp(request);
      await enforceRateLimit(env, ip, PUBLIC_MUTATION_RATE_POLICY);
      const body = (await readJsonBody(request, env)) as Record<string, unknown>;
      const code = typeof body.code === 'string' ? body.code : '';
      const subtotalBdt = Number(body.subtotal_bdt ?? 0);
      if (!Number.isFinite(subtotalBdt) || subtotalBdt < 0) {
        throw badRequest('Invalid subtotal amount', 'VALIDATION_ERROR');
      }
      const { coupon, discountMinor } = await orderService.validateCouponForSubtotal(
        code,
        Math.round(subtotalBdt * 100)
      );
      return jsonSuccess(
        {
          valid: true,
          code: coupon.code,
          discountType: coupon.discount_type,
          discountValue: Math.round(coupon.discount_value / 100),
          discountBdt: Math.round(discountMinor / 100),
        },
        200,
        origin,
        env
      );
    }

    if (method === 'POST' && path === '/api/public/orders') {
      validateRequestOrigin(request, env);
      const ip = getClientIp(request);
      await enforceRateLimit(env, ip, PUBLIC_MUTATION_RATE_POLICY);
      const body = await readJsonBody(request, env);
      const order = await orderService.createCustomerOrder(body);
      return jsonSuccess({ order }, 201, origin, env);
    }

    if (method === 'GET' && path === '/api/public/orders/track') {
      const ip = getClientIp(request);
      await enforceRateLimit(env, `track:${ip}`, PUBLIC_MUTATION_RATE_POLICY);
      const orderNumber = url.searchParams.get('orderNumber') || '';
      const phone = url.searchParams.get('phone') || '';
      const order = await orderService.trackPublicOrder(orderNumber, phone);
      return jsonSuccess({ order }, 200, origin, env);
    }

    if (method === 'POST' && path === '/api/public/custom-requests/upload') {
      validateRequestOrigin(request, env);
      const ip = getClientIp(request);
      await enforceRateLimit(env, `upload:${ip}`, PUBLIC_MUTATION_RATE_POLICY);
      const uploaded = await cloudinaryService.uploadPublicCustomRequestReference(request);
      return jsonSuccess(uploaded, 201, origin, env);
    }

    if (method === 'POST' && path === '/api/public/custom-requests') {
      validateRequestOrigin(request, env);
      const ip = getClientIp(request);
      await enforceRateLimit(env, ip, PUBLIC_MUTATION_RATE_POLICY);
      const body = await readJsonBody(request, env);
      const created = await marketingService.createPublicCustomRequest(body);
      return jsonSuccess({ request: created }, 201, origin, env);
    }

    if (method === 'POST' && path === '/api/public/newsletter') {
      validateRequestOrigin(request, env);
      const ip = getClientIp(request);
      await enforceRateLimit(env, `newsletter:${ip}`, PUBLIC_MUTATION_RATE_POLICY);
      const body = await readJsonBody(request, env);
      const result = await marketingService.subscribeNewsletter(body);
      return jsonSuccess(result, 201, origin, env);
    }

    if (method === 'POST' && path === '/api/public/contact') {
      validateRequestOrigin(request, env);
      const ip = getClientIp(request);
      await enforceRateLimit(env, `contact:${ip}`, PUBLIC_MUTATION_RATE_POLICY);
      const body = await readJsonBody(request, env);
      const result = await marketingService.submitContactMessage(body);
      return jsonSuccess(result, 201, origin, env);
    }

    // Protected Shop Admin Endpoints (strict server-side auth + CSRF + permission checks)
    if (path.startsWith('/api/admin/')) {
      const { auth } = await authenticateAdmin(request, sessionService);
      await verifyCsrfProtection(request, env, auth);

      // Dashboard Overview
      if (method === 'GET' && path === '/api/admin/dashboard') {
        requireAdminPermission(auth, 'admin:read_dashboard');
        const rangeParam = url.searchParams.get('range');
        const range =
          rangeParam === '7d' || rangeParam === '30d' || rangeParam === 'all'
            ? rangeParam
            : '30d';
        const overview = await shopService.getDashboardOverview(range);
        return jsonSuccess(overview, 200, origin, env);
      }

      // Shop Settings
      if (method === 'GET' && path === '/api/admin/shop-settings') {
        requireAdminPermission(auth, 'admin:manage_settings');
        const settings = await shopService.getShopSettings();
        return jsonSuccess({ settings }, 200, origin, env);
      }

      if (method === 'PUT' && path === '/api/admin/shop-settings') {
        requireAdminPermission(auth, 'admin:manage_settings');
        const body = await readJsonBody(request, env);
        const settings = await shopService.updateShopSettings(body, auth.adminId);
        return jsonSuccess({ settings }, 200, origin, env);
      }

      // Categories CRUD
      if (method === 'GET' && path === '/api/admin/categories') {
        requireAdminPermission(auth, 'admin:manage_categories');
        const categories = await categoryService.listAdminCategories();
        return jsonSuccess({ categories }, 200, origin, env);
      }

      if (method === 'POST' && path === '/api/admin/categories') {
        requireAdminPermission(auth, 'admin:manage_categories');
        const body = await readJsonBody(request, env);
        const category = await categoryService.createAdminCategory(body, auth.adminId);
        return jsonSuccess({ category }, 201, origin, env);
      }

      const categoryId = matchPath(path, '/api/admin/categories/');
      if (categoryId) {
        requireAdminPermission(auth, 'admin:manage_categories');
        if (method === 'PUT') {
          const body = await readJsonBody(request, env);
          const category = await categoryService.updateAdminCategory(categoryId, body, auth.adminId);
          return jsonSuccess({ category }, 200, origin, env);
        }
        if (method === 'DELETE') {
          const result = await categoryService.deleteAdminCategory(categoryId, auth.adminId);
          return jsonSuccess(result, 200, origin, env);
        }
      }

      // Products CRUD + Variants
      if (method === 'GET' && path === '/api/admin/products') {
        requireAdminPermission(auth, 'admin:manage_products');
        const products = await productService.listAdminProducts();
        return jsonSuccess({ products }, 200, origin, env);
      }

      if (method === 'POST' && path === '/api/admin/products') {
        requireAdminPermission(auth, 'admin:manage_products');
        const body = await readJsonBody(request, env);
        const product = await productService.createAdminProduct(body, auth.adminId);
        return jsonSuccess({ product }, 201, origin, env);
      }

      const productId = matchPath(path, '/api/admin/products/');
      if (productId) {
        requireAdminPermission(auth, 'admin:manage_products');
        if (method === 'GET') {
          const product = await productService.getAdminProductById(productId);
          return jsonSuccess({ product }, 200, origin, env);
        }
        if (method === 'PUT') {
          const body = await readJsonBody(request, env);
          const product = await productService.updateAdminProduct(productId, body, auth.adminId);
          return jsonSuccess({ product }, 200, origin, env);
        }
        if (method === 'DELETE') {
          const result = await productService.deleteAdminProduct(productId, auth.adminId);
          return jsonSuccess(result, 200, origin, env);
        }
      }

      // Orders + Status Transitions + Manual Payment Verification
      if (method === 'GET' && path === '/api/admin/orders') {
        requireAdminPermission(auth, 'admin:manage_orders');
        const orders = await orderService.listAdminOrders(url);
        return jsonSuccess({ orders }, 200, origin, env);
      }

      if (method === 'PATCH' && path.startsWith('/api/admin/orders/') && path.endsWith('/status')) {
        requireAdminPermission(auth, 'admin:manage_orders');
        const orderId = decodeURIComponent(
          path.slice('/api/admin/orders/'.length, -'/status'.length)
        ).trim();
        if (!orderId || orderId.includes('/')) throw notFound('Order not found');
        const body = await readJsonBody(request, env);
        const order = await orderService.updateAdminOrderStatus(orderId, body, auth.adminId);
        return jsonSuccess({ order }, 200, origin, env);
      }

      if (method === 'PATCH' && path.startsWith('/api/admin/orders/') && path.endsWith('/payment')) {
        requireAdminPermission(auth, 'admin:manage_orders');
        const orderId = decodeURIComponent(
          path.slice('/api/admin/orders/'.length, -'/payment'.length)
        ).trim();
        if (!orderId || orderId.includes('/')) throw notFound('Order not found');
        const body = await readJsonBody(request, env);
        const order = await orderService.verifyAdminOrderPayment(orderId, body, auth.adminId);
        return jsonSuccess({ order }, 200, origin, env);
      }

      const orderId = matchPath(path, '/api/admin/orders/');
      if (orderId && method === 'GET') {
        requireAdminPermission(auth, 'admin:manage_orders');
        const order = await orderService.getAdminOrderDetails(orderId);
        return jsonSuccess({ order }, 200, origin, env);
      }

      // Customers
      if (method === 'GET' && path === '/api/admin/customers') {
        requireAdminPermission(auth, 'admin:manage_customers');
        const customers = await orderService.listAdminCustomers(url);
        return jsonSuccess({ customers }, 200, origin, env);
      }

      // Custom Cake Requests
      if (method === 'GET' && path === '/api/admin/custom-requests') {
        requireAdminPermission(auth, 'admin:manage_custom_requests');
        const statusFilter = url.searchParams.get('status') || undefined;
        const requests = await marketingService.listAdminCustomRequests(statusFilter);
        return jsonSuccess({ requests }, 200, origin, env);
      }

      const customReqId = matchPath(path, '/api/admin/custom-requests/');
      if (customReqId && method === 'PATCH') {
        requireAdminPermission(auth, 'admin:manage_custom_requests');
        const body = await readJsonBody(request, env);
        const updated = await marketingService.updateAdminCustomRequest(
          customReqId,
          body,
          auth.adminId
        );
        return jsonSuccess({ request: updated }, 200, origin, env);
      }

      // Coupons CRUD
      if (method === 'GET' && path === '/api/admin/coupons') {
        requireAdminPermission(auth, 'admin:manage_coupons');
        const coupons = await marketingService.listAdminCoupons();
        return jsonSuccess({ coupons }, 200, origin, env);
      }

      if (method === 'POST' && path === '/api/admin/coupons') {
        requireAdminPermission(auth, 'admin:manage_coupons');
        const body = await readJsonBody(request, env);
        const coupon = await marketingService.createAdminCoupon(body, auth.adminId);
        return jsonSuccess({ coupon }, 201, origin, env);
      }

      const couponId = matchPath(path, '/api/admin/coupons/');
      if (couponId) {
        requireAdminPermission(auth, 'admin:manage_coupons');
        if (method === 'PUT') {
          const body = await readJsonBody(request, env);
          const coupon = await marketingService.updateAdminCoupon(couponId, body, auth.adminId);
          return jsonSuccess({ coupon }, 200, origin, env);
        }
        if (method === 'DELETE') {
          const result = await marketingService.deleteAdminCoupon(couponId, auth.adminId);
          return jsonSuccess(result, 200, origin, env);
        }
      }

      // Reviews Moderation
      if (method === 'GET' && path === '/api/admin/reviews') {
        requireAdminPermission(auth, 'admin:manage_reviews');
        const reviews = await marketingService.listAdminReviews();
        return jsonSuccess({ reviews }, 200, origin, env);
      }

      const reviewId = matchPath(path, '/api/admin/reviews/');
      if (reviewId) {
        requireAdminPermission(auth, 'admin:manage_reviews');
        if (method === 'PATCH') {
          const body = await readJsonBody(request, env);
          const review = await marketingService.updateAdminReview(reviewId, body, auth.adminId);
          return jsonSuccess({ review }, 200, origin, env);
        }
        if (method === 'DELETE') {
          const result = await marketingService.deleteAdminReview(reviewId, auth.adminId);
          return jsonSuccess(result, 200, origin, env);
        }
      }

      // Homepage Banners CRUD
      if (method === 'GET' && path === '/api/admin/banners') {
        requireAdminPermission(auth, 'admin:manage_banners');
        const banners = await marketingService.listAdminBanners();
        return jsonSuccess({ banners }, 200, origin, env);
      }

      if (method === 'POST' && path === '/api/admin/banners') {
        requireAdminPermission(auth, 'admin:manage_banners');
        const body = await readJsonBody(request, env);
        const banner = await marketingService.createAdminBanner(body, auth.adminId);
        return jsonSuccess({ banner }, 201, origin, env);
      }

      const bannerId = matchPath(path, '/api/admin/banners/');
      if (bannerId) {
        requireAdminPermission(auth, 'admin:manage_banners');
        if (method === 'PUT') {
          const body = await readJsonBody(request, env);
          const banner = await marketingService.updateAdminBanner(bannerId, body, auth.adminId);
          return jsonSuccess({ banner }, 200, origin, env);
        }
        if (method === 'DELETE') {
          const result = await marketingService.deleteAdminBanner(bannerId, auth.adminId);
          return jsonSuccess(result, 200, origin, env);
        }
      }

      // Cloudinary Signed Media Management
      if (method === 'GET' && path === '/api/admin/images') {
        requireAdminPermission(auth, 'admin:manage_images');
        const folder = url.searchParams.get('folder') || undefined;
        const assets = await cloudinaryService.listAssets(folder);
        return jsonSuccess({ assets }, 200, origin, env);
      }

      if (method === 'POST' && path === '/api/admin/images/sign') {
        requireAdminPermission(auth, 'admin:manage_images');
        const body = await readJsonBody(request, env);
        const signed = await cloudinaryService.signUpload(body);
        return jsonSuccess(signed, 200, origin, env);
      }

      if (method === 'POST' && path === '/api/admin/images/confirm') {
        requireAdminPermission(auth, 'admin:manage_images');
        const body = await readJsonBody(request, env);
        const asset = await cloudinaryService.confirmUpload(auth.adminId, body);
        return jsonSuccess({ asset }, 201, origin, env);
      }

      if (method === 'POST' && path === '/api/admin/images/delete') {
        requireAdminPermission(auth, 'admin:manage_images');
        const body = await readJsonBody(request, env);
        const result = await cloudinaryService.deleteImage(auth.adminId, body);
        return jsonSuccess(result, 200, origin, env);
      }
    }

    throw notFound('API endpoint not found');
  } catch (error) {
    return jsonError(error, origin, env, path);
  }
}
