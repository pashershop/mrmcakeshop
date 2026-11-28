import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SeoHead } from '@/src/components/common/SeoHead';
import { ProductCard } from '@/src/components/products/ProductCard';
import { useStorefront } from '@/src/context/StorefrontContext';
import { formatBDT } from '@/src/lib/format';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';
const ITEMS_PER_PAGE = 12;

export function CakesPage() {
  const { products, categories, shopSettings } = useStorefront();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const highestBasePrice = useMemo(
    () => Math.max(3000, ...products.map((p) => p.basePrice)),
    [products]
  );

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [maxPrice, setMaxPrice] = useState<number>(highestBasePrice);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileFiltersOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileFiltersOpen]);

  useEffect(() => {
    setMaxPrice((prev) => (prev < highestBasePrice && prev === 3000 ? highestBasePrice : Math.max(prev, 600)));
  }, [highestBasePrice]);

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'all';
    const paramQ = searchParams.get('q') || '';
    setSelectedCategory(paramCat);
    setSearchQuery(paramQ);
  }, [searchParams]);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setMaxPrice(highestBasePrice);
    setBestsellerOnly(false);
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((product) => {
      if (selectedCategory !== 'all' && product.categorySlug !== selectedCategory) {
        return false;
      }
      if (bestsellerOnly && !product.isBestseller) {
        return false;
      }
      if (product.basePrice > maxPrice) {
        return false;
      }
      if (q) {
        const matches =
          product.name.toLowerCase().includes(q) ||
          product.categoryName.toLowerCase().includes(q) ||
          product.shortDescription.toLowerCase().includes(q) ||
          product.flavours.some((f) => f.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.basePrice - b.basePrice;
        case 'price-desc':
          return b.basePrice - a.basePrice;
        case 'newest':
          return b.createdAt.localeCompare(a.createdAt);
        case 'featured':
        default:
          return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
      }
    });
  }, [products, searchQuery, selectedCategory, maxPrice, bestsellerOnly, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, maxPrice, bestsellerOnly, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const activeCategoryName =
    selectedCategory === 'all'
      ? 'All Handcrafted Cakes'
      : categories.find((c) => c.slug === selectedCategory)?.name || 'Handcrafted Cakes';

  const filterPanelContent = (
    <div className="space-y-8">
      {/* Category Filters */}
      <div>
        <h2 className="font-serif text-base font-medium text-[#292321] mb-3">
          Categories
        </h2>
        <ul className="space-y-1.5">
          <li>
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#292321] text-[#FFF9F3] font-medium'
                  : 'text-[#633D3D] hover:bg-[#F7EFE8]'
              }`}
            >
              All Cakes ({products.length})
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() => handleCategoryChange(cat.slug)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedCategory === cat.slug
                    ? 'bg-[#292321] text-[#FFF9F3] font-medium'
                    : 'text-[#633D3D] hover:bg-[#F7EFE8]'
                }`}
              >
                {cat.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Price Range */}
      <div className="pt-6 border-t border-[#EDE3DC]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-base font-medium text-[#292321]">
            Base Price
          </h2>
          <span className="text-xs font-medium text-[#633D3D] tabular-nums">
            Up to {formatBDT(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={highestBasePrice}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          aria-label="Maximum base price"
          className="w-full accent-[#633D3D] cursor-pointer"
        />
        <div className="flex justify-between text-xs text-[#8A7770] mt-1 tabular-nums">
          <span>{formatBDT(500)}</span>
          <span>{formatBDT(highestBasePrice)}</span>
        </div>
      </div>

      {/* Bestseller Filter */}
      <div className="pt-6 border-t border-[#EDE3DC]">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={bestsellerOnly}
            onChange={(e) => setBestsellerOnly(e.target.checked)}
            className="w-4 h-4 rounded border-[#EDE3DC] accent-[#633D3D]"
          />
          <span className="text-sm text-[#292321] font-medium">Bestsellers only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2.5 text-xs font-medium text-[#633D3D] border border-[#EDE3DC] rounded-lg hover:bg-[#F7EFE8] transition-colors"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title={`${activeCategoryName} — ${shopSettings.shop_name} | Dhaka Bakery`}
        description="Explore our handcrafted patisserie cakes in Bangladesh. Filter by occasion, flavour, price in BDT, egg or eggless options, and schedule Dhaka delivery."
        canonicalPath="/cakes"
      />
      {/* Page Header */}
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Patisserie Catalog
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#633D3D]">
            Our Handcrafted Cakes
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Every cake is baked fresh to order in our Dhaka atelier. Choose your preferred
            weight, flavour profile, and egg preference on each cake page.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        {/* Top Controls Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-[#EDE3DC]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8A7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cakes by name or flavour..."
              aria-label="Search cakes"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#292321] placeholder:text-[#8A7770] focus:outline-none focus:border-[#633D3D]"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-sm font-medium text-[#292321]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#633D3D]" />
              <span>Filters</span>
            </button>

            <span className="text-xs text-[#8A7770] tabular-nums hidden sm:inline">
              Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'cake' : 'cakes'}
            </span>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-[#8A7770] whitespace-nowrap">
                Sort by
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2.5 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#292321] focus:outline-none focus:border-[#633D3D]"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6">
              {filterPanelContent}
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {filteredProducts.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-12 text-center">
                <p className="font-serif text-2xl text-[#633D3D] mb-2">
                  No cakes match your current selection
                </p>
                <p className="text-sm text-[#8A7770] max-w-md mx-auto mb-6">
                  Try clearing your search term, broadening the price range, or exploring
                  another category.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-6 py-2.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Catalog pagination"
                    className="mt-10 pt-6 border-t border-[#EDE3DC] flex items-center justify-between gap-4"
                  >
                    <p className="text-xs text-[#8A7770] tabular-nums">
                      Page {safePage} of {totalPages}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#633D3D] hover:bg-[#F7EFE8] disabled:opacity-45"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#633D3D] hover:bg-[#F7EFE8] disabled:opacity-45"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#292321]/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xs bg-[#FFF9F3] h-full p-6 overflow-y-auto border-r border-[#EDE3DC]">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#EDE3DC]">
              <h2 className="font-serif text-xl font-medium text-[#292321]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}
