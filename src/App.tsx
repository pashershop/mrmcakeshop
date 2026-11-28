import { Suspense, lazy, useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AdminProtectedRoute } from '@/src/components/admin/AdminProtectedRoute';
import { StorefrontLayout } from '@/src/components/layout/StorefrontLayout';
import { AdminAuthProvider } from '@/src/context/AdminAuthContext';
import { CartProvider } from '@/src/context/CartContext';
import { StorefrontProvider } from '@/src/context/StorefrontContext';
import { WishlistProvider } from '@/src/context/WishlistContext';
import { HomePage } from '@/src/pages/HomePage';

const CakesPage = lazy(() =>
  import('@/src/pages/CakesPage').then((m) => ({ default: m.CakesPage }))
);
const CategoriesPage = lazy(() =>
  import('@/src/pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const ProductDetailsPage = lazy(() =>
  import('@/src/pages/ProductDetailsPage').then((m) => ({
    default: m.ProductDetailsPage,
  }))
);
const CustomCakePage = lazy(() =>
  import('@/src/pages/CustomCakePage').then((m) => ({ default: m.CustomCakePage }))
);
const CartPage = lazy(() =>
  import('@/src/pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('@/src/pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const TrackOrderPage = lazy(() =>
  import('@/src/pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const AboutPage = lazy(() =>
  import('@/src/pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('@/src/pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const FAQPage = lazy(() =>
  import('@/src/pages/FAQPage').then((m) => ({ default: m.FAQPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/src/pages/PrivacyPolicyPage').then((m) => ({
    default: m.PrivacyPolicyPage,
  }))
);

const AdminLoginPage = lazy(() =>
  import('@/src/pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('@/src/pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminProductsPage = lazy(() =>
  import('@/src/pages/admin/AdminProductsPage').then((m) => ({
    default: m.AdminProductsPage,
  }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/src/pages/admin/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import('@/src/pages/admin/AdminOrdersPage').then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminCustomersPage = lazy(() =>
  import('@/src/pages/admin/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  }))
);
const AdminCustomRequestsPage = lazy(() =>
  import('@/src/pages/admin/AdminCustomRequestsPage').then((m) => ({
    default: m.AdminCustomRequestsPage,
  }))
);
const AdminCouponsPage = lazy(() =>
  import('@/src/pages/admin/AdminCouponsPage').then((m) => ({
    default: m.AdminCouponsPage,
  }))
);
const AdminReviewsPage = lazy(() =>
  import('@/src/pages/admin/AdminReviewsPage').then((m) => ({
    default: m.AdminReviewsPage,
  }))
);
const AdminBannersPage = lazy(() =>
  import('@/src/pages/admin/AdminBannersPage').then((m) => ({
    default: m.AdminBannersPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('@/src/pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[55vh] flex items-center justify-center bg-[#FFF9F3] px-4"
    >
      <div className="text-center space-y-3">
        <div className="w-8 h-8 border-2 border-[#E8BFC2] border-t-[#633D3D] rounded-full animate-spin mx-auto" />
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A7770]">
          Maison Cake
        </p>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<Navigate to="/admin/login" replace />} />
          <Route path="login" element={<AdminLoginPage />} />
          <Route
            path="dashboard"
            element={
              <AdminProtectedRoute>
                <AdminDashboardPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="products"
            element={
              <AdminProtectedRoute>
                <AdminProductsPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="categories"
            element={
              <AdminProtectedRoute>
                <AdminCategoriesPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="orders"
            element={
              <AdminProtectedRoute>
                <AdminOrdersPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="customers"
            element={
              <AdminProtectedRoute>
                <AdminCustomersPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="custom-requests"
            element={
              <AdminProtectedRoute>
                <AdminCustomRequestsPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="coupons"
            element={
              <AdminProtectedRoute>
                <AdminCouponsPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="reviews"
            element={
              <AdminProtectedRoute>
                <AdminReviewsPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="banners"
            element={
              <AdminProtectedRoute>
                <AdminBannersPage />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="settings"
            element={
              <AdminProtectedRoute>
                <AdminSettingsPage />
              </AdminProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/admin/login" replace />} />
        </Routes>
      </Suspense>
    </AdminAuthProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StorefrontProvider>
        <CartProvider>
          <WishlistProvider>
            <ScrollToTop />
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                {/* Customer Storefront Routes */}
                <Route
                  path="/"
                  element={
                    <StorefrontLayout>
                      <HomePage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/cakes"
                  element={
                    <StorefrontLayout>
                      <CakesPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/categories"
                  element={
                    <StorefrontLayout>
                      <CategoriesPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/cake/:slug"
                  element={
                    <StorefrontLayout>
                      <ProductDetailsPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/custom-cake"
                  element={
                    <StorefrontLayout>
                      <CustomCakePage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <StorefrontLayout>
                      <CartPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <StorefrontLayout>
                      <CheckoutPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/track-order"
                  element={
                    <StorefrontLayout>
                      <TrackOrderPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/about"
                  element={
                    <StorefrontLayout>
                      <AboutPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <StorefrontLayout>
                      <ContactPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/faq"
                  element={
                    <StorefrontLayout>
                      <FAQPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/privacy-policy"
                  element={
                    <StorefrontLayout>
                      <PrivacyPolicyPage />
                    </StorefrontLayout>
                  }
                />

                {/* Protected Shop Admin Routes */}
                <Route path="/admin/*" element={<AdminRoutes />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </WishlistProvider>
        </CartProvider>
      </StorefrontProvider>
    </BrowserRouter>
  );
}
