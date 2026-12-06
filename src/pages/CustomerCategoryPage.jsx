import { useCallback, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import CategorySidebar from '../components/CategorySidebar.jsx';
import ProductList from '../components/ProductList.jsx';
import ProductSortSelect from '../components/ProductSortSelect.jsx';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = window.location.hostname === 'artistic-tints-web.onrender.com'
  ? window.location.origin
  : configuredApiBaseUrl;

const descriptions = {
  'original-artworks': 'Original pieces with their own story, made to stand out in any space.',
  keychains: 'Small handmade details that travel with you.',
  bookmarks: 'Creative page markers for readers who love a little art in every chapter.',
  'fridge-magnets': 'Playful accents for the kitchen and every magnetic surface.',
  coasters: 'Handmade pieces that protect your tables and brighten your coffee breaks.',
  'lippan-art': 'Traditional mirror-work inspired pieces with rich texture and color.',
};

export default function CustomerCategoryPage({ page }) {
  const [sortBy, setSortBy] = useState('featured');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const rememberUsername = useCallback((value) => setUsername(value), []);
  const logout = useCallback(async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/api/auth/logout`, { method: 'POST', credentials: 'include' });
      if (response.status === 401) {
        window.location.replace('/login');
        return;
      }
      if (!response.ok) throw new Error('Could not log out. Please try again.');
      window.location.replace('/login');
    } catch {
      setError('Could not log out. Check your connection and try again.');
    }
  }, []);

  return (
    <div className="customer-shop">
      <Header username={username} onLogout={logout} />
      <main className="products-page-main">
        <section className="collection-section category-page-section" aria-labelledby="category-title">
          <div className="collection-heading">
            <div>
              <span className="shop-eyebrow">EXPLORE THE COLLECTION</span>
              <h1 id="category-title">{page.label}</h1>
            </div>
            <p>{descriptions[page.slug] || `Browse our ${page.label.toLowerCase()} collection.`}</p>
            <ProductSortSelect value={sortBy} onChange={setSortBy} />
          </div>
          <div className="products-page-layout">
            <CategorySidebar currentSlug={page.slug} />
            <div className="products-page-content">
              <nav className="category-page-breadcrumb" aria-label="Breadcrumb">
                <a href="/products">All products</a>
                <span aria-hidden="true">/</span>
                <span>{page.label}</span>
              </nav>
              {error && <div className="shop-alert" role="alert">{error}</div>}
              <ProductList selectedCategory={page.categoryName} sortBy={sortBy} onUsername={rememberUsername} />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
