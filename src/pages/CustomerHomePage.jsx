import { useCallback, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import CategoryNavigation from '../components/CategoryNavigation.jsx';
import ProductList from '../components/ProductList.jsx';
import ProductSortSelect from '../components/ProductSortSelect.jsx';
import HeroProductShowcase from '../components/HeroProductShowcase.jsx';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? configuredApiBaseUrl
  : window.location.origin;

export default function CustomerHomePage() {
  const params = new URLSearchParams(window.location.search);
  const initialSearch = params.get('search') || '';
  const initialCategory = params.get('category') || '';
  const [category, setCategory] = useState(initialSearch ? '' : (initialCategory || null));
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [sortBy, setSortBy] = useState('featured');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [couponCopied, setCouponCopied] = useState(false);

  const setDefaultCategory = useCallback((firstCategory) => {
    setCategory((current) => current === null ? firstCategory : current);
  }, []);
  const selectCategory = useCallback((value) => {
    setCategory(value);
    setSearchTerm('');
  }, []);
  const clearSearch = useCallback(() => {
    setSearchTerm('');
    window.history.replaceState({}, '', '/customerhome');
  }, []);
  const rememberUsername = useCallback((value) => setUsername(value), []);
  const copyCoupon = useCallback(async () => {
    try {
      await navigator.clipboard.writeText('ARTISTIC');
      setCouponCopied(true);
      window.setTimeout(() => setCouponCopied(false), 2200);
    } catch {
      setCouponCopied(false);
    }
  }, []);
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
      <main>
        <section className="shop-hero spotlight" aria-labelledby="shop-title">
          <div className="hero-copy">
            <span className="shop-eyebrow">ART, OBJECTS &amp; LITTLE DELIGHTS</span>
            <h1 id="shop-title">Find your next<br /><em>favorite thing.</em></h1>
            <p>Thoughtful art and handmade pieces to make your everyday feel a little more you.</p>
            <a className="hero-link" href="#collection">Explore the collection <span aria-hidden="true">↓</span></a>
            <div className="hero-assurance">
              <strong>Curated in small batches.</strong>
              <span>Original pieces, ready to find a home.</span>
            </div>
          </div>
          <HeroProductShowcase />
          <div className="hero-bottomline"><span>Original finds, made meaningful.</span><span>Scroll to explore&nbsp; ↓</span></div>
        </section>

        <div className="shop-marquee" aria-hidden="true">
          <div className="marquee-track">
            {[0, 1].map((group) => (
              <div className="marquee-group" key={group}>
                <span>Original art</span>
                <span>Handmade details</span>
                <span>Curated in small batches</span>
                <span>Made to be lived with</span>
                <span>Thoughtful gifts</span>
                <span>Bengaluru studio</span>
              </div>
            ))}
          </div>
        </div>

        <section className="welcome-coupon" aria-labelledby="welcome-coupon-title" data-reveal>
          <div className="welcome-coupon-copy">
            <span className="shop-eyebrow">WELCOME COUPON</span>
            <h2 id="welcome-coupon-title">A little something for your first order.</h2>
            <p>Save on your first Artistic Tints find. Apply the code at checkout and the discount comes straight off your product subtotal.</p>
          </div>
          <div className="welcome-coupon-ticket">
            <span className="welcome-coupon-label">Discount code</span>
            <button type="button" className="welcome-coupon-code" onClick={copyCoupon} aria-label="Copy discount code ARTISTIC">
              <strong>ARTISTIC</strong>
              <small>{couponCopied ? 'Copied!' : 'Click to copy'}</small>
            </button>
            <span className="welcome-coupon-terms">₹50 off when your subtotal is ₹500 or more</span>
          </div>
        </section>

        <section className="collection-section" id="collection" aria-labelledby="collection-title">
          <div className="collection-heading collection-heading--sortable">
            <div><span className="shop-eyebrow">A LITTLE SOMETHING FOR YOUR SPACE</span><h2 id="collection-title">The collection</h2></div>
            <p>Small-batch creativity, picked to bring color and character home.</p>
            <ProductSortSelect value={sortBy} onChange={setSortBy} />
          </div>
          <CategoryNavigation selectedCategory={category ?? ''} onSelect={selectCategory} onDefaultCategory={setDefaultCategory} />
          {error && <div className="shop-alert" role="alert">{error}</div>}
          <ProductList selectedCategory={category} searchTerm={searchTerm} sortBy={sortBy}
            onClearSearch={clearSearch} onUsername={rememberUsername} />
        </section>

        <section className="shop-about" id="about" data-reveal>
          <div className="about-intro">
            <span className="shop-eyebrow">A NOTE FROM OUR STUDIO</span>
            <h2>Good things deserve<br /><em>a place in your everyday.</em></h2>
            <p>Artistic Tints brings together original art and handmade objects by creative makers. Each piece is chosen to make your space feel a little more personal.</p>
            <a className="about-link" href="/about">Read our story <span aria-hidden="true">→</span></a>
          </div>
          <div className="about-pillars">
            <article>
              <span aria-hidden="true">01</span>
              <div>
                <h3>Original, not mass-produced</h3>
                <p>Small batches keep the details, textures, and stories behind each piece intact.</p>
              </div>
            </article>
            <article>
              <span aria-hidden="true">02</span>
              <div>
                <h3>Made to be lived with</h3>
                <p>Artworks and objects meant for everyday spaces, not just the shelf.</p>
              </div>
            </article>
            <article>
              <span aria-hidden="true">03</span>
              <div>
                <h3>Chosen with care</h3>
                <p>Every find is selected for character, warmth, and a little bit of joy.</p>
              </div>
            </article>
          </div>
        </section>

        <section className="account-cta" data-reveal>
          <div className="account-cta-copy">
            <span className="shop-eyebrow">YOUR ARTISTIC TINTS</span>
            <h2>Keep your favorites close.</h2>
            <p>Sign in to save delivery addresses, follow every order, and check out faster next time.</p>
          </div>
          <div className="account-cta-actions">
            <a className="account-cta-primary" href="/orders">View my orders <span aria-hidden="true">→</span></a>
            <a className="account-cta-secondary" href="/addresses">Manage delivery addresses</a>
            <a className="account-cta-secondary" href="/products">Browse the collection</a>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
