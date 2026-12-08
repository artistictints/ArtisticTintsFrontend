import { useEffect, useMemo, useState } from 'react';
import { shopRequest } from '../api/shopApi.js';
import { notifyCartChanged } from '../api/cartEvents.js';
import { resetCardTilt, trackCardTilt } from '../utils/interactions.js';
import { filterProducts } from '../utils/catalogSearch.js';

const isLocalApiHost = ['localhost', '127.0.0.1', '0.0.0.0'].includes(window.location.hostname);
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || (isLocalApiHost
    ? `${window.location.protocol}//${window.location.hostname}:8082`
    : 'https://artistic-tints-api.onrender.com');
const PAGE_SIZE = 20;
const CATALOG_CACHE_PREFIX = 'artistic-tints:products:v1:';
const CATALOG_CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const SLOW_WAKE_HINT_MS = 9000;
const RETIRED_CATEGORY_NAMES = new Set([
  'art prints',
  'creative stationeries',
  'handmade decor',
  'wearable art',
]);

function readCachedProducts(category) {
  try {
    const cacheKey = `${CATALOG_CACHE_PREFIX}${encodeURIComponent(category || '*')}`;
    const cached = JSON.parse(window.localStorage.getItem(cacheKey) || 'null');
    if (!cached || Date.now() - cached.savedAt > CATALOG_CACHE_MAX_AGE_MS || !Array.isArray(cached.products)) {
      return null;
    }
    return cached.products.filter((product) => !RETIRED_CATEGORY_NAMES.has(
      String(product.categoryName || '').trim().toLowerCase(),
    ));
  } catch {
    return null;
  }
}

function saveCachedProducts(category, products) {
  try {
    const cacheKey = `${CATALOG_CACHE_PREFIX}${encodeURIComponent(category || '*')}`;
    const visibleProducts = (Array.isArray(products) ? products : []).filter((product) => !RETIRED_CATEGORY_NAMES.has(
      String(product.categoryName || '').trim().toLowerCase(),
    ));
    window.localStorage.setItem(cacheKey, JSON.stringify({
      savedAt: Date.now(),
      products: visibleProducts,
    }));
  } catch {
    // Keep browsing normally when local storage is unavailable.
  }
}

function resolveProductImageUrl(value) {
  if (!value) return '';
  const apiOrigin = new URL(apiBaseUrl, window.location.origin).origin;
  try {
    const imageUrl = new URL(value, apiOrigin);
    if (['localhost', '127.0.0.1', '0.0.0.0'].includes(imageUrl.hostname)) {
      return `${apiOrigin}${imageUrl.pathname}${imageUrl.search}${imageUrl.hash}`;
    }
    return imageUrl.href;
  } catch {
    const path = String(value);
    return `${apiOrigin}${path.startsWith('/') ? path : `/${path}`}`;
  }
}

function formatPrice(price) {
  const amount = Number(price);
  return `₹${Number.isFinite(amount) ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : price}`;
}

export default function ProductList({ selectedCategory, onUsername, searchTerm = '', onClearSearch, sortBy = 'featured' }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingProductId, setAddingProductId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [isSlow, setIsSlow] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (selectedCategory === null) return undefined;
    let active = true;
    const cachedProducts = readCachedProducts(selectedCategory);
    if (cachedProducts) {
      setProducts(cachedProducts);
      setLoading(false);
    } else {
      setProducts([]);
      setLoading(true);
    }
    setError('');
    const query = selectedCategory ? `?category=${encodeURIComponent(selectedCategory)}` : '';

    shopRequest(`/api/products${query}`)
      .then((result) => {
        if (!active) return;
        onUsername(result.username || '');
        const nextProducts = result.products || [];
        setProducts(nextProducts);
        saveCachedProducts(selectedCategory, nextProducts);
      })
      .catch((requestError) => { if (active && !cachedProducts) setError(requestError.message); })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, onUsername, reloadKey]);

  useEffect(() => {
    if (!loading) {
      setIsSlow(false);
      return undefined;
    }
    const slowTimer = window.setTimeout(() => setIsSlow(true), SLOW_WAKE_HINT_MS);
    return () => window.clearTimeout(slowTimer);
  }, [loading, reloadKey, selectedCategory]);

  function retryLoad() {
    setError('');
    setLoading(true);
    setReloadKey((value) => value + 1);
  }

  async function addToCart(product) {
    setAddingProductId(product.id);
    setFeedback(null);
    try {
      await shopRequest('/api/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      });
      notifyCartChanged();
      setFeedback({ productId: product.id, message: 'Added to cart', error: false });
      window.setTimeout(() => setFeedback((current) => current?.productId === product.id ? null : current), 2400);
    } catch (requestError) {
      setFeedback({ productId: product.id, message: requestError.message || 'Could not add this product to your cart.', error: true });
    } finally {
      setAddingProductId(null);
    }
  }

  function handleCardMove(event) {
    trackCardTilt(event);
  }

  function handleCardLeave(event) {
    resetCardTilt(event);
  }

  const normalizedSearch = searchTerm.trim();
  const visibleProducts = useMemo(() => {
    const matching = normalizedSearch ? filterProducts(products, searchTerm) : products;
    const sorted = [...matching];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => Number(b.id) - Number(a.id));
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'popularity') {
      sorted.sort((a, b) => Number(b.popularity || 0) - Number(a.popularity || 0)
        || Number(b.id) - Number(a.id));
    }
    return sorted;
  }, [products, normalizedSearch, searchTerm, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, normalizedSearch, sortBy]);

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pagedProducts = visibleProducts.slice(pageStart, pageStart + PAGE_SIZE);
  const pageNumbers = useMemo(() => {
    const candidates = [1, totalPages, currentPage - 1, currentPage, currentPage + 1];
    const unique = [...new Set(candidates)]
      .filter((number) => number >= 1 && number <= totalPages)
      .sort((a, b) => a - b);
    const numbers = [];
    unique.forEach((number, index) => {
      if (index > 0 && number - unique[index - 1] > 1) numbers.push(`gap-${number}`);
      numbers.push(number);
    });
    return numbers;
  }, [currentPage, totalPages]);

  function goToPage(nextPage) {
    const target = Math.min(Math.max(nextPage, 1), totalPages);
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  if (selectedCategory === null || loading) {
    return (
      <div className="catalog-state catalog-state--loading" role="status">
        <span className="shop-spinner" />
        <span>{isSlow
          ? 'Waking up the shop… the first visit after a quiet spell can take a minute or two.'
          : 'Finding lovely things…'}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shop-alert shop-alert--retry" role="alert">
        <p>{error}</p>
        <button type="button" onClick={retryLoad}>Try again</button>
      </div>
    );
  }

  return (
    <>
      {normalizedSearch && (
        <div className="catalog-search-note">
          <span>Results for <strong>“{searchTerm}”</strong></span>
          {onClearSearch && <button onClick={onClearSearch} type="button">Clear search</button>}
        </div>
      )}
      {visibleProducts.length === 0 ? (
        normalizedSearch ? (
          <div className="catalog-state">
            No products match “{searchTerm}”.
            {onClearSearch && <button className="catalog-clear-search" onClick={onClearSearch} type="button">Clear search</button>}
          </div>
        ) : (
          <div className="catalog-state">No products found</div>
        )
      ) : (
        <>
          <div className="product-grid">
            {pagedProducts.map((product, index) => (
              <article className="product-card" key={`${selectedCategory || 'all'}-${product.id}`}
                onPointerLeave={handleCardLeave} onPointerMove={handleCardMove}>
                <a className="product-card-link" href={`/products/${product.id}`} aria-label={`View ${product.name} details`}>
                  <div className="product-image-wrap">
                    {product.imageUrls?.[0] ? (
                      <>
                        <img
                          src={resolveProductImageUrl(product.imageUrls[0])}
                          alt={product.name}
                          loading={index < 4 ? 'eager' : 'lazy'}
                          fetchPriority={index < 2 ? 'high' : 'auto'}
                          decoding="async"
                          onError={(event) => {
                            event.currentTarget.hidden = true;
                            event.currentTarget.nextElementSibling?.removeAttribute('hidden');
                          }}
                        />
                        <div className={`product-image-placeholder placeholder-${index % 3}`} hidden aria-hidden="true">AT</div>
                      </>
                    ) : (
                      <div className={`product-image-placeholder placeholder-${index % 3}`} aria-hidden="true">AT</div>
                    )}
                    <span className="product-category">{product.categoryName}</span>
                  </div>
                  <div className="product-details">
                    <h3>{product.name}</h3>
                    <strong>{formatPrice(product.price)}</strong>
                  </div>
                </a>
                <button className="product-add-button" type="button" disabled={addingProductId === product.id}
                  onClick={() => addToCart(product)}>{addingProductId === product.id ? 'Adding…' : 'Add to Cart'}</button>
                {feedback?.productId === product.id && <p className={`product-feedback${feedback.error ? ' is-error' : ' is-success'}`}
                  role={feedback.error ? 'alert' : 'status'}>
                  {!feedback.error && <span className="feedback-spark" aria-hidden="true">✓</span>}
                  {feedback.message}
                </p>}
              </article>
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="catalog-pagination" aria-label="Product pages">
              <button type="button" onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}>Previous</button>
              <div className="catalog-pagination-pages">
                {pageNumbers.map((number) => typeof number === 'string'
                  ? <span className="catalog-pagination-ellipsis" key={number} aria-hidden="true">…</span>
                  : <button type="button" key={number}
                      className={number === currentPage ? 'is-active' : ''}
                      aria-current={number === currentPage ? 'page' : undefined}
                      onClick={() => goToPage(number)}>{number}</button>)}
              </div>
              <button type="button" onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages}>Next</button>
              <span className="catalog-pagination-summary">
                Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, visibleProducts.length)} of {visibleProducts.length} products
              </span>
            </nav>
          )}
        </>
      )}
    </>
  );
}
