import { useEffect, useState } from 'react';
import { shopRequest } from '../api/shopApi.js';

export default function CategoryNavigation({ selectedCategory, onSelect, onDefaultCategory }) {
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    shopRequest('/api/categories')
      .then((result) => {
        setCategories(result);
        onDefaultCategory(result[0]?.name || '');
      })
      .catch((requestError) => {
        setError(requestError.message);
        onDefaultCategory('');
      });
  }, [onDefaultCategory]);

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
