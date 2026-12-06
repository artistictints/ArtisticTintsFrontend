import { useEffect, useMemo, useRef, useState } from 'react';
import { shopRequest } from '../api/shopApi.js';
import { filterCategories, filterProducts } from '../utils/catalogSearch.js';
import { categoryPageHref, findCategoryPage } from '../utils/categoryPages.js';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

function formatPrice(value) {
  return new Intl.NumberFormat('en-IN', { currency: 'INR', style: 'currency' })
    .format(Number(value) || 0);
}

function imageSource(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${apiBaseUrl}${url}`;
}

export default function CustomerSearch() {
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [open, setOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([shopRequest('/api/categories'), shopRequest('/api/products')])
      .then(([categoryResult, productResult]) => {
        if (!active) return;
        setCategories(Array.isArray(categoryResult) ? categoryResult : []);
        setProducts(Array.isArray(productResult?.products) ? productResult.products : []);
      })
      .catch(() => {
        if (active) {
          setCategories([]);
          setProducts([]);
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!searchRef.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const categorySuggestions = useMemo(
    () => filterCategories(categories, query).slice(0, 3),
    [categories, query],
  );
  const productSuggestions = useMemo(
    () => filterProducts(products, query).slice(0, 4),
    [products, query],
  );
  const hasSuggestions = categorySuggestions.length > 0 || productSuggestions.length > 0;

  function submitSearch(event) {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    setOpen(false);
    const categoryPage = findCategoryPage(term);
    if (categoryPage) {
      window.location.assign(categoryPageHref(categoryPage));
      return;
    }
    window.location.assign(`/products?search=${encodeURIComponent(term)}`);
  }

  return (
    <div className="customer-search" ref={searchRef}>
      <form className="customer-search-form" onSubmit={submitSearch} role="search">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m13 13 4 4" />
        </svg>
        <input
          aria-label="Search products or categories"
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search products or categories"
          type="search"
          value={query}
        />
        <button type="submit">Search</button>
      </form>

      {open && query.trim() && (
        <div className="customer-search-results" aria-label="Search suggestions">
          {!hasSuggestions ? (
            <p className="customer-search-empty">No matching products or categories.</p>
          ) : (
            <>
              {categorySuggestions.length > 0 && (
                <>
                  <p className="customer-search-heading">Categories</p>
                  {categorySuggestions.map((category) => {
                    const categoryPage = findCategoryPage(category.name);
                    return (
                      <a
                        href={categoryPage
                          ? categoryPageHref(categoryPage)
                          : `/products?category=${encodeURIComponent(category.name)}`}
                        key={`category-${category.id}`}
                      >
                        <span>{category.name}</span>
                        <small>Category</small>
                      </a>
                    );
                  })}
                </>
              )}
              {productSuggestions.length > 0 && (
                <>
                  <p className="customer-search-heading">Related products</p>
                  {productSuggestions.map((product) => (
                    <a className="customer-search-product"
                      href={`/products/${product.id}`}
                      key={`product-${product.id}`}>
                      <span className="customer-search-product-image">
                        {product.imageUrls?.[0]
                          ? <img alt="" src={imageSource(product.imageUrls[0])} />
                          : 'AT'}
                      </span>
                      <span className="customer-search-product-copy">
                        <strong>{product.name}</strong>
                        <small>{product.categoryName}</small>
                      </span>
                      <span className="customer-search-product-price">{formatPrice(product.price)}</span>
                    </a>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
