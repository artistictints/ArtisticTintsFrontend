import { useState } from 'react';
import Logo from './Logo.jsx';
import ScrollProgress from './ScrollProgress.jsx';
import ScrollReveal from './ScrollReveal.jsx';
import { adminRequest } from '../api/adminApi.js';

const navigation = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/reports', label: 'Reports' },
];

export default function AdminHeader() {
  const [error, setError] = useState('');
  const currentPath = window.location.pathname.replace(/\/$/, '');

  async function logout() {
    setError('');
    try {
      await adminRequest('/api/auth/logout', { method: 'POST' });
      window.location.replace('/admin/login');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <header className="admin-products-header">
        <ScrollProgress />
        <ScrollReveal />
        <Logo />
        <div className="admin-header-actions">
          <span>Welcome, admin</span>
          {error && <span className="admin-nav-error" role="alert">{error}</span>}
          <button onClick={logout} type="button">Logout</button>
        </div>
      </header>
      <div className="admin-menu-bar">
        <div className="admin-menu-bar-inner">
          <nav aria-label="Admin navigation" className="admin-nav">
            {navigation.map((item) => (
              <a
                aria-current={currentPath === item.href ? 'page' : undefined}
                className={currentPath === item.href ? 'is-active' : ''}
                href={item.href}
                key={item.href}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
