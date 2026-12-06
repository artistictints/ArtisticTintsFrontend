import { useCallback, useEffect, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import AddressManager from '../components/AddressManager.jsx';
import { shopRequest } from '../api/shopApi.js';

export default function AddressesPage() {
  const [username, setUsername] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAddresses = useCallback(async () => {
    const list = await shopRequest('/api/addresses');
    setAddresses(Array.isArray(list) ? list : []);
    return list;
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([shopRequest('/api/users/me'), loadAddresses()])
      .then(([user]) => { if (active) setUsername(user.username || ''); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadAddresses]);

  async function logout() {
    try {
      await shopRequest('/api/auth/logout', { method: 'POST' });
    } catch (requestError) {
      setError(requestError.message);
      return;
    }
    window.location.replace('/login');
  }

  return (
    <div className="customer-shop">
      <Header username={username} onLogout={logout} />
      <main className="cart-page-main addresses-page-main">
        <a className="cart-back-link" href="/customerhome">← Continue shopping</a>
        <div className="cart-page-heading">
          <div>
            <span className="shop-eyebrow">YOUR ARTISTIC TINTS ADDRESSES</span>
            <h1>Saved addresses</h1>
          </div>
        </div>
        <p className="checkout-intro">
          Add, edit, or delete your Home, Work, and Office delivery addresses. Country is fixed to India.
        </p>
        {error && <div className="shop-alert" role="alert">{error}</div>}
        {loading ? (
          <div className="catalog-state" role="status"><span className="shop-spinner" />Loading your addresses…</div>
        ) : !error && (
          <div className="addresses-page-card">
            <AddressManager addresses={addresses} onChanged={loadAddresses} />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
