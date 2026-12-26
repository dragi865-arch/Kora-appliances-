import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag } from 'lucide-react';
import { ApplianceVisual } from '../components/ApplianceVisual';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { formatPkr, getVariantStockLabel } from '../lib/format';
import type { Product } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { storefront, addToCart, toggleWishlist, isWishlisted } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImage, setActiveImage] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectionError, setSelectionError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!slug) return;
      setLoading(true);
      setError('');
      setSelectionError('');
      setQuantity(1);
      try {
        const res = await apiFetch<{ product: Product; related: Product[] }>(
          `/api/products/${encodeURIComponent(slug)}`,
        );
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related);
        setActiveImage(res.product.imageUrl || res.product.gallery[0] || '');
        const avail = res.product.variants.filter((v) => v.stockQty > 0);
        setSelectedVariantId(avail.length === 1 ? avail[0]!.id : '');
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Product not found.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="h-[460px] animate-pulse bg-surface" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink">Product not found</h1>
        <p className="mt-2 text-sm text-ink-secondary">{error}</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-white"
        >
          Back to Catalogue
        </Link>
      </div>
    );
  }

  const symbol = storefront?.storeSettings.currencySymbol || 'Rs';
  const wishlisted = isWishlisted(product.id);
  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);
  const variantStock = getVariantStockLabel(selectedVariant);
  const displayPrice =
    selectedVariant &&
    typeof selectedVariant.priceOverridePkr === 'number' &&
    selectedVariant.priceOverridePkr > 0
      ? selectedVariant.priceOverridePkr
      : product.pricePkr;

  const galleryList = Array.from(
    new Set([product.imageUrl, ...product.gallery].filter(Boolean)),
  );

  const handleAddToCart = (goToCart = false) => {
    if (product.variants.length > 0 && !selectedVariantId) {
      setSelectionError('Please choose an available colour before adding to cart.');
      return;
    }
    const res = addToCart(product.id, selectedVariantId, quantity);
    if (!res.ok) {
      setSelectionError(res.error || 'Unable to add item to cart.');
      return;
    }
    setSelectionError('');
    if (goToCart) navigate('/cart');
  };

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <Link to="/" className="hover:text-ink">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={`/category/${product.categorySlug}`} className="hover:text-ink">
          {product.categoryName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] w-full overflow-hidden border border-border-subtle bg-surface">
            <ApplianceVisual
              imageUrl={activeImage}
              visualKey={product.visualKey}
              alt={product.name}
              className="h-full w-full"
            />
          </div>

          {galleryList.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {galleryList.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  aria-label={`View image ${i + 1}`}
                  className={`h-20 w-24 shrink-0 overflow-hidden border transition-colors ${
                    activeImage === img ? 'border-accent' : 'border-border-subtle opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5">
          <p className="text-xs text-ink-muted">{product.categoryName}</p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-3 tabular-nums text-2xl font-semibold text-ink">
            {formatPkr(displayPrice, symbol)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Excludes delivery charges &amp; {storefront?.taxSettings.ratePercent ?? 9}% tax (calculated at checkout).
          </p>

          <p className="mt-5 text-sm leading-relaxed text-ink-secondary">{product.description}</p>

          {/* Colour Selection */}
          <div className="mt-7 border-t border-border-subtle pt-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Colour</span>
              <span className="text-ink-muted">
                {selectedVariant ? selectedVariant.colorName : 'Please select a colour'}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2.5">
              {product.variants.map((variant) => {
                const isSelected = variant.id === selectedVariantId;
                const disabled = variant.stockQty <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setSelectionError('');
                      setQuantity(1);
                      if (variant.imageUrl) setActiveImage(variant.imageUrl);
                    }}
                    className={`inline-flex h-11 items-center gap-2.5 rounded-sm border px-3.5 text-sm transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent/5 font-semibold text-ink'
                        : 'border-border-subtle bg-surface-elevated text-ink-secondary hover:border-border-strong'
                    } ${disabled ? 'cursor-not-allowed opacity-40 line-through' : ''}`}
                  >
                    <span
                      className="h-4.5 w-4.5 rounded-full border border-border-strong"
                      style={{ backgroundColor: variant.colorHex }}
                    />
                    <span>{variant.colorName}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 text-xs text-ink-secondary">
              {selectedVariant ? (
                <span>
                  Availability: <strong className="text-ink">{variantStock.label}</strong>
                  {' · '}SKU: <span className="tabular-nums">{selectedVariant.sku}</span>
                  {selectedVariant.stockQty > 0 && ` · Max quantity: ${selectedVariant.stockQty}`}
                </span>
              ) : (
                <span>Choose an available colour swatch to confirm stock and add to cart.</span>
              )}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 items-center rounded-sm border border-border-subtle bg-surface-elevated">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="inline-flex h-full w-11 items-center justify-center text-ink hover:bg-surface"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-11 text-center text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) =>
                      selectedVariant ? Math.min(selectedVariant.stockQty, q + 1) : q + 1,
                    )
                  }
                  className="inline-flex h-full w-11 items-center justify-center text-ink hover:bg-surface"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleAddToCart(false)}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-sm bg-accent px-6 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Cart
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border-subtle bg-surface-elevated text-ink hover:bg-surface"
              >
                <Heart className={`h-4.5 w-4.5 ${wishlisted ? 'fill-accent text-accent' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAddToCart(true)}
              className="h-11 w-full rounded-sm border border-border-strong text-sm font-medium text-ink transition-colors hover:bg-surface"
            >
              Buy Now &amp; View Cart
            </button>

            {selectionError && <p className="text-xs font-medium text-red-700">{selectionError}</p>}
          </div>

          {/* Specifications */}
          <div className="mt-10 border-t border-border-subtle pt-6">
            <h2 className="font-display text-base font-semibold text-ink">Specifications</h2>
            <dl className="mt-4 divide-y divide-border-subtle border-y border-border-subtle">
              {product.specifications.map((spec) => (
                <div key={spec.label} className="grid grid-cols-2 gap-4 py-3 text-sm">
                  <dt className="text-ink-muted">{spec.label}</dt>
                  <dd className="text-right font-medium text-ink">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-border-subtle pt-14">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
            Related Appliances
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
