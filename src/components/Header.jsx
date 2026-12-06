import { useEffect, useState } from 'react';
import Logo from './Logo.jsx';
import CartIcon from './CartIcon.jsx';
import CustomerSearch from './CustomerSearch.jsx';
import ProfileDropdown from './ProfileDropdown.jsx';
import ScrollProgress from './ScrollProgress.jsx';
import ScrollReveal from './ScrollReveal.jsx';
import useCartCount from '../hooks/useCartCount.js';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? configuredApiBaseUrl
  : window.location.origin;

const navigation = [
  { href: '/customerhome', label: 'Discover' },
  { href: '/products', label: 'Collection' },
  { href: '/cart', label: 'My Cart' },
  { href: '/orders', label: 'My Orders' },
];

export default function Header({ username, onLogout }) {
  const cartCount = useCartCount();
  const [accountName, setAccountName] = useState(username || '');
  const [authResolved, setAuthResolved] = useState(Boolean(username));
  const [currentHash, setCurrentHash] = useState(window.location.hash);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('artistic-tints-theme-choice') || 'light';
    } catch {
      return 'light';
    }
  });
  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('artistic-tints-theme-choice', theme); } catch { /* Theme still works for this visit. */ }
  }, [theme]);

  useEffect(() => {
    const updateHash = () => setCurrentHash(window.location.hash);
    window.addEventListener('hashchange', updateHash);
    return () => window.removeEventListener('hashchange', updateHash);
  }, []);

  useEffect(() => {
    if (username) {
      setAccountName(username);
      setAuthResolved(true);
      return undefined;
    }

    let active = true;
    fetch(`${apiBaseUrl}/api/users/me`, { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Not signed in');
        const result = await response.json();
        if (active) setAccountName(result.username || '');
      })
      .catch(() => { if (active) setAccountName(''); })
      .finally(() => { if (active) setAuthResolved(true); });

    return () => { active = false; };
  }, [username]);

  function isActive(item) {
    const [path, hash] = item.href.split('#');
    if (path === '/products') return currentPath === '/products' || currentPath.startsWith('/categories/');
    if (hash) return currentPath === path && currentHash === `#${hash}`;
    return currentPath === path && !currentHash;
  }

  return (
    <header className="shop-header">
      <ScrollProgress />
      <ScrollReveal />
      <div className="shop-header-inner">
        <Logo />
        <CustomerSearch />
        <div className="header-actions">
          <CartIcon count={cartCount} />
          <button
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'dark'}
            className="theme-toggle"
            onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
            type="button"
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <span className="header-divider" aria-hidden="true" />
          {accountName ? (
            <ProfileDropdown username={accountName} onLogout={onLogout} />
          ) : authResolved ? (
            <a className="header-login" href="/login">Login</a>
          ) : (
            <span className="header-account-placeholder" aria-hidden="true" />
          )}
        </div>
      </div>
      <div className="shop-menu-bar">
        <div className="shop-menu-bar-inner">
          <nav className="shop-menu-nav" aria-label="Customer navigation">
            {navigation.map((item) => {
              const active = isActive(item);
              return (
                <a
                  aria-current={active ? 'page' : undefined}
                  className={active ? 'is-active' : ''}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
          <div className="shop-menu-contact" aria-label="Contact and social links for Artistic Tints">
            <span className="shop-menu-contact-label">CONTACT</span>
            <a href="mailto:artistictints2@gmail.com">artistictints2@gmail.com</a>
            <span className="shop-menu-contact-location">Location : Bengaluru, India</span>
            <span className="shop-menu-connect">
              <span className="shop-menu-contact-label">CONNECT WITH US</span>
              <a href="https://www.instagram.com/artistic_tints_2?fqnt=cGx2OWYwNG5yeW93"
                rel="noopener noreferrer" target="_blank">Instagram</a>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
