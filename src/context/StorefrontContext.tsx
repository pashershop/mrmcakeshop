import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CATEGORIES as FALLBACK_CATEGORIES } from '@/src/data/categories';
import { PRODUCTS as FALLBACK_PRODUCTS } from '@/src/data/products';
import { TESTIMONIALS as FALLBACK_TESTIMONIALS } from '@/src/data/testimonials';
import { fetchPublicCategories } from '@/src/lib/api/categories';
import { ApiBanner, fetchPublicBanners, fetchPublicReviews } from '@/src/lib/api/marketing';
import { ApiProduct, fetchPublicProducts } from '@/src/lib/api/products';
import { ApiShopSettings, fetchPublicShopSettings } from '@/src/lib/api/settings';
import {
  DEFAULT_API_SHOP_SETTINGS,
  mapApiCategoryToCategory,
  mapApiProductToProduct,
  mapApiReviewToTestimonial,
} from '@/src/lib/storefrontData';
import { Category, Product, Testimonial } from '@/src/types';

interface StorefrontContextValue {
  shopSettings: ApiShopSettings;
  products: Product[];
  apiProducts: ApiProduct[];
  categories: Category[];
  banners: ApiBanner[];
  testimonials: Testimonial[];
  loading: boolean;
  isLiveBackend: boolean;
  refreshStorefront: () => Promise<void>;
}

const StorefrontContext = createContext<StorefrontContextValue | undefined>(undefined);

export function StorefrontProvider({ children }: { children: React.ReactNode }) {
  const [shopSettings, setShopSettings] = useState<ApiShopSettings>(DEFAULT_API_SHOP_SETTINGS);
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [apiProducts, setApiProducts] = useState<ApiProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [banners, setBanners] = useState<ApiBanner[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(FALLBACK_TESTIMONIALS);
  const [loading, setLoading] = useState(true);
  const [isLiveBackend, setIsLiveBackend] = useState(false);

  const loadStorefront = useCallback(async () => {
    setLoading(true);
    const [shopRes, catRes, prodRes, bannerRes, revRes] = await Promise.allSettled([
      fetchPublicShopSettings(),
      fetchPublicCategories(),
      fetchPublicProducts(),
      fetchPublicBanners(),
      fetchPublicReviews(),
    ]);

    let liveDetected = false;

    if (shopRes.status === 'fulfilled') {
      setShopSettings(shopRes.value);
      liveDetected = true;
    }

    if (catRes.status === 'fulfilled') {
      liveDetected = true;
      if (catRes.value.length > 0) {
        setCategories(catRes.value.map(mapApiCategoryToCategory));
      }
    }

    if (prodRes.status === 'fulfilled') {
      liveDetected = true;
      setApiProducts(prodRes.value);
      if (prodRes.value.length > 0) {
        setProducts(prodRes.value.map(mapApiProductToProduct));
      }
    }

    if (bannerRes.status === 'fulfilled') {
      liveDetected = true;
      setBanners(bannerRes.value);
    }

    if (revRes.status === 'fulfilled') {
      liveDetected = true;
      if (revRes.value.length > 0) {
        setTestimonials(revRes.value.map(mapApiReviewToTestimonial));
      }
    }

    setIsLiveBackend(liveDetected);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadStorefront();
  }, [loadStorefront]);

  return (
    <StorefrontContext.Provider
      value={{
        shopSettings,
        products,
        apiProducts,
        categories,
        banners,
        testimonials,
        loading,
        isLiveBackend,
        refreshStorefront: loadStorefront,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error('useStorefront must be used within StorefrontProvider');
  }
  return ctx;
}
