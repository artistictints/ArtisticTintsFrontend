import { useEffect, useRef, useState } from 'react';
import { shopRequest } from '../api/shopApi.js';

const CATEGORY_CACHE_KEY = 'artistic-tints:categories:v1';
const CATALOG_CACHE_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const RETIRED_CATEGORIES = new Set([
  'art prints',
  'creative stationeries',
  'handmade decor',
  'wearable art',
]);

function visibleCategories(categories) {
  return (Array.isArray(categories) ? categories : [])
    .filter((category) => !RETIRED_CATEGORIES.has(String(category.name || '').trim().toLowerCase()));
}

function readCachedCategories() {
  try {
    const cached = JSON.parse(window.sessionStorage.getItem(CATEGORY_CACHE_KEY) || 'null');
    if (!cached || Date.now() - cached.savedAt > CATALOG_CACHE_MAX_AGE_MS) return null;
    return visibleCategories(cached.categories);
  } catch {
    return null;
  }
}

export default function CategoryNavigation({ selectedCategory, onSelect, onDefaultCategory }) {
  const [categories, setCategories] = useState(() => readCachedCategories() || []);
  const [error, setError] = useState('');
  const selectedCategoryRef = useRef(selectedCategory);
  selectedCategoryRef.current = selectedCategory;

  useEffect(() => {
    const cachedCategories = readCachedCategories();
    if (cachedCategories?.length) onDefaultCategory(cachedCategories[0].name || '');

    shopRequest('/api/categories')
      .then((result) => {
        const nextCategories = visibleCategories(result);
        setCategories(nextCategories);
        try {
          window.sessionStorage.setItem(CATEGORY_CACHE_KEY, JSON.stringify({
            savedAt: Date.now(),
            categories: nextCategories,
          }));
        } catch {
          // Keep browsing normally when session storage is unavailable.
        }
        if (selectedCategoryRef.current && !nextCategories.some((category) => category.name === selectedCategoryRef.current)) {
          onSelect('');
        } else {
          onDefaultCategory(nextCategories[0]?.name || '');
        }
      })
      .catch((requestError) => {
        if (!cachedCategories?.length) {
          setError(requestError.message);
          onDefaultCategory('');
        }
      });
  }, [onDefaultCategory, onSelect]);

  return (
    <>
      <nav className="category-nav" aria-label="Filter by category">
        <button className={selectedCategory === '' ? 'active' : ''} onClick={() => onSelect('')} type="button">All pieces</button>
        {categories.map((category) => (
          <button className={selectedCategory === category.name ? 'active' : ''} key={category.id}
            onClick={() => onSelect(category.name)} type="button" aria-pressed={selectedCategory === category.name}>
            {category.name}
          </button>
        ))}
      </nav>
      {error && <div className="shop-alert" role="alert">{error}</div>}
    </>
  );
}
