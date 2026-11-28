export interface NavItem {
  label: string;
  to: string;
}

export const PRIMARY_NAV_LINKS: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Our Cakes', to: '/cakes' },
  { label: 'Categories', to: '/categories' },
  { label: 'Custom Cake', to: '/custom-cake' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export const FOOTER_QUICK_LINKS: NavItem[] = [
  { label: 'Our Cakes', to: '/cakes' },
  { label: 'Categories', to: '/categories' },
  { label: 'Custom Cake', to: '/custom-cake' },
  { label: 'Our Story', to: '/about' },
  { label: 'Track Order', to: '/track-order' },
];

export const FOOTER_SUPPORT_LINKS: NavItem[] = [
  { label: 'Contact Us', to: '/contact' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: 'Shopping Cart', to: '/cart' },
];

export interface AdminNavItem {
  label: string;
  to: string;
  iconName:
    | 'LayoutDashboard'
    | 'CakeSlice'
    | 'Grid2x2'
    | 'ShoppingBag'
    | 'Users'
    | 'Sparkles'
    | 'TicketPercent'
    | 'MessageSquareQuote'
    | 'Image'
    | 'Settings';
}

export const ADMIN_NAV_LINKS: AdminNavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', iconName: 'LayoutDashboard' },
  { label: 'Products', to: '/admin/products', iconName: 'CakeSlice' },
  { label: 'Categories', to: '/admin/categories', iconName: 'Grid2x2' },
  { label: 'Orders', to: '/admin/orders', iconName: 'ShoppingBag' },
  { label: 'Customers', to: '/admin/customers', iconName: 'Users' },
  { label: 'Custom Requests', to: '/admin/custom-requests', iconName: 'Sparkles' },
  { label: 'Coupons', to: '/admin/coupons', iconName: 'TicketPercent' },
  { label: 'Reviews', to: '/admin/reviews', iconName: 'MessageSquareQuote' },
  { label: 'Banners', to: '/admin/banners', iconName: 'Image' },
  { label: 'Settings', to: '/admin/settings', iconName: 'Settings' },
];
