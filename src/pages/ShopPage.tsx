import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import type { Product } from '../types';

export function ShopPage({ offersOnly = false }: { offersOnly?: boolean }) {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { storefront } = useStore();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(categorySlug || searchParams.get('category') || 'all');
  const [color, setColor] = useState('all');
  const [availability, setAvailability] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [results, setResults] = useState<Product[]>([]);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    setCategory(categorySlug || searchParams.get('category') || 'all');
  }, [categorySlug, searchParams]);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) setQuery(qParam);
  }, [searchParams]);

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    for (const p of storefront?.products ?? []) {
      for (const v of p.variants) set.add(v.colorName);
    }
    return Array.from(set).sort();
  }, [storefront]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setBusy(true);
      setErr('');
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (category && category !== 'all') params.set('category', category);
        if (color && color !== 'all') params.set('color', color);
        if (availability && availability !== 'all') params.set('availability', availability);
        if (minPrice.trim()) params.set('minPrice', minPrice.trim());
        if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
        if (sort) params.set('sort', sort);
        if (offersOnly) params.set('offers', 'true');
        const data = await apiFetch<{ products: Product[] }>(`/api/products?${params.toString()}`);
        if (active) setResults(data.products);
      } catch (e) {
        if (active) setErr(e instanceof Error ? e.message : 'Unable to load products.');
      } finally {
        if (active) setBusy(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [query, category, color, availability, minPrice, maxPrice, sort, offersOnly]);

  const activeCategoryObj = storefront?.categories.find((c) => c.slug === category);
  const pageTitle = offersOnly
    ? 'Special Offers'
    : activeCategoryObj
      ? activeCategoryObj.name
      : 'Shop All Products';
  const pageDescription = offersOnly
    ? 'Administrator-activated promotions. We never display invented discounts or artificial markdowns.'
    : activeCategoryObj
      ? activeCategoryObj.description
      : 'Browse our complete collection of modern home appliances with clear PKR pricing and selectable colours.';

  const clearFilters = () => {
    setQuery('');
    setCategory(categorySlug || 'all');
    setColor('all');
    setAvailability('all');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setSearchParams({});
  };

  const hasFilters = Boolean(
    query.trim() ||
      color !== 'all' ||
      availability !== 'all' ||
      minPrice.trim() ||
      maxPrice.trim() ||
      (!categorySlug && category !== 'all'),
  );

  const filterControls = (
    <div className="space-y-6">
      <div>
        <label htmlFor="shop-search" className="block text-xs font-semibold text-ink">
          Search
        </label>
        <input
          id="shop-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, category, colour, price"
          className="mt-2 h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
      </div>

      {!categorySlug && (
        <div>
          <label htmlFor="shop-cat" className="block text-xs font-semibold text-ink">
            Category
          </label>
          <select
            id="shop-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-2 h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="all">All Categories</option>
            {(storefront?.categories ?? []).map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-ink">Price Range (PKR)</label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min Rs"
            aria-label="Minimum price in PKR"
            className="h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm tabular-nums text-ink focus:border-accent focus:outline-none"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max Rs"
            aria-label="Maximum price in PKR"
            className="h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm tabular-nums text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="shop-color" className="block text-xs font-semibold text-ink">
          Colour
        </label>
        <select
          id="shop-color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="mt-2 h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
        >
          <option value="all">All Colours</option>
          {availableColors.map((col) => (
            <option key={col} value={col.toLowerCase()}>
              {col}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="shop-avail" className="block text-xs font-semibold text-ink">
          Availability
        </label>
        <select
          id="shop-avail"
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="mt-2 h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
        >
          <option value="all">All Items</option>
          <option value="in_stock">Available to Order</option>
          <option value="verified">Admin-Verified Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="w-full h-10 rounded-sm border border-border-strong text-xs font-medium text-ink hover:bg-surface transition-colors"
        >
          Clear Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-border-subtle pb-6">
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <Link to="/" className="hover:text-ink">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span>{pageTitle}</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {pageTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-secondary">{pageDescription}</p>
      </div>

      {/* Category quick bar */}
      {!offersOnly && (
        <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-2">
          <Link
            to="/shop"
            className={`h-9 shrink-0 inline-flex items-center rounded-sm border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              !categorySlug
                ? 'border-accent bg-accent text-white'
                : 'border-border-subtle bg-surface-elevated text-ink-secondary hover:text-ink'
            }`}
          >
            All Products
          </Link>
          {(storefront?.categories ?? []).map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className={`h-9 shrink-0 inline-flex items-center rounded-sm border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                categorySlug === cat.slug
                  ? 'border-accent bg-accent text-white'
                  : 'border-border-subtle bg-surface-elevated text-ink-secondary hover:text-ink'
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block">{filterControls}</aside>

        {/* Product Grid */}
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-xs font-medium text-ink lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
              </button>
              <p className="text-sm text-ink-secondary tabular-nums">
                {busy ? 'Updating...' : `${results.length} ${results.length === 1 ? 'product' : 'products'}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="shop-sort" className="text-xs text-ink-muted">
                Sort
              </label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-10 rounded-sm border border-border-subtle bg-surface-elevated px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                <option value="newest">New Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="alpha">Alphabetical (A–Z)</option>
              </select>
            </div>
          </div>

          {err && (
            <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {err}
            </div>
          )}

          {!busy && results.length === 0 ? (
            <div className="border border-border-subtle bg-surface-elevated p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-ink">
                {offersOnly
                  ? 'No active special offers right now'
                  : 'No matching appliances found'}
              </h2>
              <p className="mt-2 text-sm text-ink-secondary">
                {offersOnly
                  ? 'Promotions are configured exclusively by the store administrator. Browse our full catalogue at regular PKR pricing.'
                  : 'Try adjusting your search keywords, price range, or colour filter.'}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-10 rounded-sm border border-border-strong px-5 text-sm font-medium text-ink hover:bg-surface"
                  >
                    Clear Filters
                  </button>
                )}
                <Link
                  to="/shop"
                  className="inline-flex h-10 items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover"
                >
                  View All Products
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 ml-auto flex h-full w-[85vw] max-w-xs flex-col bg-canvas p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between border-b border-border-subtle pb-3">
              <span className="font-display text-base font-semibold text-ink">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{filterControls}</div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-4 h-11 w-full rounded-sm bg-accent text-sm font-medium text-white"
            >
              Show Results ({results.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
