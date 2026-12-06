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

export default function CustomerProductsPage() {
  const params = new URLSearchParams(window.location.search);
  const initialSearch = params.get('search') || '';
  const initialCategory = params.get('category') || '';
  const [category, setCategory] = useState(initialSearch ? '' : initialCategory);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [sortBy, setSortBy] = useState('featured');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const clearSearch = useCallback(() => {
    setSearchTerm('');
    window.history.replaceState({}, '', '/products');
  }, []);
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
        <section className="collection-section products-page-section" aria-labelledby="products-title">
          <div className="collection-heading">
            <div>
              <span className="shop-eyebrow">BROWSE THE SHOP</span>
              <h1 id="products-title">Products</h1>
            </div>
            <p>Explore every Artistic Tints piece, or narrow it down by category.</p>
            <ProductSortSelect value={sortBy} onChange={setSortBy} />
          </div>
          <div className="products-page-layout">
            <CategorySidebar />
            <div className="products-page-content">
              {error && <div className="shop-alert" role="alert">{error}</div>}
              <ProductList selectedCategory={category} searchTerm={searchTerm} sortBy={sortBy}
                onClearSearch={clearSearch} onUsername={rememberUsername} />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
