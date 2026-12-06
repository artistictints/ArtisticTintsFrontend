import { useState } from 'react';
import logo from './assets/artistic-tints-logo.png';
import CustomerHomePage from './pages/CustomerHomePage.jsx';
import CustomerProductsPage from './pages/CustomerProductsPage.jsx';
import CustomerCategoryPage from './pages/CustomerCategoryPage.jsx';
import { categoryPageHref, categoryPages, findCategoryPage } from './utils/categoryPages.js';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminProductsPage from './pages/AdminProductsPage.jsx';
import AdminReportsPage from './pages/AdminReportsPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import AdminOrdersPage from './pages/AdminOrdersPage.jsx';
import AdminFeedbackPage from './pages/AdminFeedbackPage.jsx';
import CartPage from './pages/CartPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import InfoPage from './pages/InfoPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import AddressesPage from './pages/AddressesPage.jsx';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const customerApiBaseUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? apiBaseUrl
  : window.location.origin;

const mobileDevicePattern = /Android|webOS|iPhone|iPad|iPod|BlackBerry|Windows Phone|Mobile/i;

function isMobileDevice() {
  if (mobileDevicePattern.test(navigator.userAgent)) return true;
  return window.matchMedia('(max-device-width: 900px), (pointer: coarse) and (max-width: 900px)').matches;
}

function applyCustomerViewport(path) {
  const isCustomerPage = !path.startsWith('/admin');
  document.body.classList.toggle('desktop-customer-view', isCustomerPage && !isMobileDevice());
}

const pageTitles = {
  '/': 'Artistic Tints — Original Art & Handmade Finds',
  '/home': 'Artistic Tints — Original Art & Handmade Finds',
  '/customerhome': 'Discover — Artistic Tints',
  '/products': 'Collection — Artistic Tints',
  '/cart': 'Your cart — Artistic Tints',
  '/checkout': 'Checkout — Artistic Tints',
  '/orders': 'Your orders — Artistic Tints',
  '/addresses': 'Delivery address — Artistic Tints',
  '/login': 'Sign in — Artistic Tints',
  '/signup': 'Create account — Artistic Tints',
  '/register': 'Create account — Artistic Tints',
  '/about': 'About — Artistic Tints',
  '/contact': 'Contact — Artistic Tints',
  '/terms': 'Terms — Artistic Tints',
  '/privacy': 'Privacy — Artistic Tints',
  '/admin/login': 'Admin sign in — Artistic Tints',
  '/admin/dashboard': 'Dashboard — Artistic Tints Admin',
  '/admin/products': 'Products — Artistic Tints Admin',
  '/admin/users': 'Users — Artistic Tints Admin',
  '/admin/orders': 'Orders — Artistic Tints Admin',
  '/admin/feedback': 'Feedback — Artistic Tints Admin',
  '/admin/reports': 'Reports — Artistic Tints Admin',
};

function applyPageTitle(path) {
  let title = pageTitles[path];
  if (!title) {
    if (/^\/products\/\d+$/.test(path)) {
      title = 'Product — Artistic Tints';
    } else {
      const categoryPage = categoryPages.find((page) => path === `/categories/${page.slug}`);
      if (categoryPage) title = `${categoryPage.label} — Artistic Tints`;
    }
  }
  document.title = title || 'Artistic Tints — Original Art & Handmade Finds';
}

function safeRedirectPath(value, admin = false) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '';
  if (value.startsWith('/login') || value.startsWith('/admin/login')) return '';
  if (!admin && value.startsWith('/admin')) return '';
  return value;
}

function Brand({ compact = false }) {
  return (
    <a className={`brand${compact ? ' brand--compact' : ''}`} href="/" aria-label="Artistic Tints home">
      <img src={logo} alt="Artistic Tints logo" />
      <span className="brand-copy">
        <strong>Artistic Tints</strong>
        <small>Art &amp; handmade finds</small>
      </span>
    </a>
  );
}
function BrandPanel({ login = false, admin = false }) {
  return (
    <aside className="brand-panel spotlight">
      <Brand />

      <div className="brand-message">
        {admin ? (
          <span className="eyebrow">ARTISTIC TINTS · ADMIN</span>
        ) : login && <span className="eyebrow">WELCOME BACK TO ARTISTIC TINTS</span>}

        <h1>
          {admin ? (
            <>
              Manage your
              <br />
              <em>store with ease.</em>
            </>
          ) : login ? (
            <>
              Art for every
              <br />
              <em>corner.</em>
            </>
          ) : (
            <>
              Art, made
              <br />
              <em>personal.</em>
            </>
          )}
        </h1>

        <p>
          {admin
            ? 'Your workspace for products, categories, and orders.'
            : login
              ? 'Explore original artwork and handmade pieces that bring warmth and character to your home.'
              : 'Find art and handmade details to brighten your everyday.'}
        </p>
      </div>

      <span className="panel-caption">
        HANDMADE · CREATIVE · ORIGINAL
      </span>
    </aside>
  );
}
function RegistrationPage() {
  const nextPath = safeRedirectPath(new URLSearchParams(window.location.search).get('next'));
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await fetch(`${apiBaseUrl}/api/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.message || 'We could not create your account. Please try again.');
        return;
      }
      const target = nextPath
        ? `/login?registered=1&next=${encodeURIComponent(nextPath)}`
        : '/login?registered=1';
      window.location.assign(target);
    } catch {
      setError('Unable to reach the server. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="registration-title">
        <BrandPanel />
        <div className="form-panel">
          <div className="mobile-brand"><Brand compact /></div>
          <div className="form-heading">
            <span className="eyebrow">Your next favorite thing starts here</span>
            <h2 id="registration-title">Create your account</h2>
            <p>Join Artistic Tints and make it yours.</p>
          </div>
          <form onSubmit={handleSubmit} className="registration-form">
            <label htmlFor="username">Username</label>
            <input autoComplete="username" id="username" name="username" onChange={updateField}
              placeholder="Choose a username" required value={form.username} />
            <label htmlFor="email">Email address</label>
            <input autoComplete="email" id="email" name="email" onChange={updateField}
              placeholder="you@example.com" required type="email" value={form.email} />
            <label htmlFor="password">Password</label>
            <input autoComplete="new-password" id="password" name="password" onChange={updateField}
              placeholder="At least 8 characters" required minLength={8} type="password" value={form.password} />
            <p className="field-hint">Use at least 8 characters.</p>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button className="submit-button" disabled={submitting} type="submit">
              {submitting ? <><span className="spinner" aria-hidden="true" /> Creating account…</> : 'Sign Up'}
            </button>
          </form>
          <p className="login-prompt">
            Already a user? <a href="/login">Log in here</a>
          </p>
          <p className="terms-note">By signing up, you agree to our terms and privacy policy.</p>
        </div>
      </section>
    </main>
  );
}

function LoginPage({ admin = false }) {
  const nextPath = safeRedirectPath(new URLSearchParams(window.location.search).get('next'), admin);
  const registered = new URLSearchParams(window.location.search).get('registered') === '1';
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const loginEndpoint = admin ? '/admin/auth/login' : '/api/auth/login';
      const loginBaseUrl = admin ? apiBaseUrl : customerApiBaseUrl;
      const response = await fetch(`${loginBaseUrl}${loginEndpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.message || 'Unable to sign in. Please check your details and try again.');
        return;
      }
      if (admin && result.role !== 'ADMIN') {
        setError('This account does not have administrator access.');
        return;
      }
      if (!admin) {
        const sessionResponse = await fetch(`${customerApiBaseUrl}/api/users/me`, {
          credentials: 'include',
          cache: 'no-store',
        });
        if (!sessionResponse.ok) {
          setError('Your password was accepted, but this device did not keep the sign-in session. Please refresh and try again.');
          return;
        }
      }
      window.location.replace(nextPath || (admin ? '/admin/dashboard' : '/customerhome'));
    } catch {
      setError('Unable to reach the server. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className={`auth-card login-card${admin ? ' admin-login-card' : ''}`} aria-labelledby="login-title">
        <BrandPanel login={!admin} admin={admin} />
        <div className="form-panel">
          <div className="mobile-brand"><Brand compact /></div>
          <div className="form-heading">
            <span className="eyebrow">{admin ? 'Administrator access' : 'Welcome back'}</span>
            <h2 id="login-title">{admin ? 'Admin sign in' : 'Sign in to your account'}</h2>
            <p>{admin ? 'Sign in with your administrator account.' : registered ? 'Your account is ready — sign in to continue.' : 'Use your Artistic Tints username and password.'}</p>
          </div>
          <form onSubmit={handleSubmit} className="registration-form">
            <label htmlFor="login-username">Username</label>
            <input autoComplete="username" id="login-username" name="username" onChange={updateField}
              placeholder="Your username" required value={form.username} />
            <label htmlFor="login-password">Password</label>
            <input autoComplete="current-password" id="login-password" name="password" onChange={updateField}
              placeholder="Your password" required type="password" value={form.password} />
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="submit-button" disabled={submitting} type="submit">
              {submitting ? <><span className="spinner" aria-hidden="true" /> Signing in…</> : (admin ? 'Admin Sign In' : 'Sign In')}
            </button>
          </form>
          {admin ? (
            <>
              <p className="login-prompt"><a href="/login">Not an admin? Login as user</a></p>
            </>
          ) : (
            <>
              <p className="login-prompt">
                New user? <a href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : '/signup'}>Sign up here</a>
              </p>
              <p className="admin-login-prompt">Store administrator? <a href="/admin/login">Admin sign in</a></p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

function DestinationPage({ admin }) {
  const title = admin ? 'Admin dashboard' : 'Welcome to Artistic Tints';
  return (
    <main className="auth-shell">
      <section className="auth-card destination-card">
        <BrandPanel login={!admin} admin={admin} />
        <div className="form-panel destination-panel">
          <div className="mobile-brand"><Brand compact /></div>
          <span className="eyebrow">Signed in successfully</span>
          <h2>{title}</h2>
          <p>{admin ? 'Your store management space is ready.' : 'Your next favorite find is just around the corner.'}</p>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  applyCustomerViewport(path);
  applyPageTitle(path);
  if (path === '/admin/login') return <LoginPage admin />;
  if (path === '/login') return <LoginPage />;
  if (path === '/signup' || path === '/register') return <RegistrationPage />;
  if (path === '/admin/dashboard') return <AdminDashboardPage />;
  if (path === '/admin/products') return <AdminProductsPage />;
  if (path === '/admin/users') return <AdminUsersPage />;
  if (path === '/admin/orders') return <AdminOrdersPage />;
  if (path === '/admin/feedback') return <AdminFeedbackPage />;
  if (path === '/admin/reports') return <AdminReportsPage />;
  if (path === '/admin/import' || path === '/admin/export') {
    window.location.replace('/admin/products');
    return null;
  }
  if (path === '/customerhome') {
    const params = new URLSearchParams(window.location.search);
    const search = params.get('search');
    const category = params.get('category');
    if (search) {
      window.location.replace(`/products?search=${encodeURIComponent(search)}`);
      return null;
    }
    if (category) {
      const categoryPage = findCategoryPage(category);
      window.location.replace(categoryPage
        ? categoryPageHref(categoryPage)
        : `/products?category=${encodeURIComponent(category)}`);
      return null;
    }
    return <CustomerHomePage />;
  }
  const productDetailMatch = path.match(/^\/products\/(\d+)$/);
  if (productDetailMatch) return <ProductDetailPage productId={productDetailMatch[1]} />;
  if (path === '/products') return <CustomerProductsPage />;
  const categoryPage = categoryPages.find((page) => path === `/categories/${page.slug}`);
  if (categoryPage) return <CustomerCategoryPage page={categoryPage} />;
  if (path === '/checkout') {
    const productId = new URLSearchParams(window.location.search).get('productId');
    return <CheckoutPage productId={productId || undefined} />;
  }
  if (path === '/addresses') return <AddressesPage />;
  if (path === '/cart') return <CartPage />;
  if (path === '/orders') return <OrdersPage />;
  if (path === '/about') return <InfoPage type="about" />;
  if (path === '/contact') return <InfoPage type="contact" />;
  if (path === '/terms') return <InfoPage type="terms" />;
  if (path === '/privacy') return <InfoPage type="privacy" />;
  if (path === '/home') return <CustomerHomePage />;
  return <CustomerHomePage />;
}
