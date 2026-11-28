import { AuthenticatedAdminContext } from '../types/api.ts';
import { Permission, RoleScope } from '../types/env.ts';
import { forbidden, unauthorized } from '../utils/errors.ts';

const ROLE_PERMISSIONS: Record<RoleScope, ReadonlySet<Permission>> = {
  PUBLIC: new Set<Permission>([
    'public:read_shop',
    'public:read_categories',
    'public:read_products',
    'public:read_banners',
  ]),
  SHOP_ADMIN: new Set<Permission>([
    'public:read_shop',
    'public:read_categories',
    'public:read_products',
    'public:read_banners',
    'admin:read_dashboard',
    'admin:manage_products',
    'admin:manage_categories',
    'admin:manage_images',
    'admin:manage_settings',
    'admin:manage_orders',
    'admin:manage_customers',
    'admin:manage_custom_requests',
    'admin:manage_coupons',
    'admin:manage_reviews',
    'admin:manage_banners',
  ]),
  // Infrastructure Owner permissions are intentionally excluded from Shop Admin API routes
  INFRASTRUCTURE_OWNER: new Set<Permission>(),
};

export function hasPermission(role: RoleScope, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function requireAdminPermission(
  auth: AuthenticatedAdminContext | undefined,
  permission: Permission
): AuthenticatedAdminContext {
  if (!auth) {
    throw unauthorized('Authentication required', 'UNAUTHORIZED');
  }
  if (auth.role !== 'SHOP_ADMIN' || !hasPermission(auth.role, permission)) {
    throw forbidden('You do not have permission to perform this action', 'FORBIDDEN');
  }
  return auth;
}
