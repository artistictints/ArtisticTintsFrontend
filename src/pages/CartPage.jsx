import { useCallback, useEffect, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import { shopRequest } from '../api/shopApi.js';
import { notifyCartChanged } from '../api/cartEvents.js';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

function formatPrice(value) {
  const amount = Number(value);
  return `₹${Number.isFinite(amount) ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : value}`;
}

export default function CartPage() {
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingProductId, setUpdatingProductId] = useState(null);
  const [clearingCart, setClearingCart] = useState(false);
  const [error, setError] = useState('');

  const loadCart = useCallback(async () => {
    const result = await shopRequest('/api/cart');
    setCart(result);
  }, []);

  const logout = useCallback(async () => {
    try {
      await shopRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      setError('Could not log out. Check your connection and try again.');
      return;
    }
    window.location.replace('/login');
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadCart(), shopRequest('/api/users/me')])
      .then(([, user]) => {
        if (!active) return;
        setUsername(user.username || '');
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadCart]);

  async function updateQuantity(item, quantity) {
    setUpdatingProductId(item.productId);
    setError('');
    try {
      await shopRequest('/api/cart/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: item.productId, quantity }),
      });
      await loadCart();
      notifyCartChanged();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingProductId(null);
    }
  }

  async function removeProduct(item) {
    setUpdatingProductId(item.productId);
    setError('');
    try {
      await shopRequest('/api/cart/remove', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: item.productId }),
      });
      await loadCart();
      notifyCartChanged();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingProductId(null);
    }
  }

  async function clearCart() {
    if (!window.confirm('Remove every item from your cart? This cannot be undone.')) return;
    setClearingCart(true);
    setError('');
    try {
      await shopRequest('/api/cart/clear', { method: 'DELETE' });
      await loadCart();
      notifyCartChanged();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setClearingCart(false);
    }
  }

  function proceedToCheckout() {
    window.location.assign('/checkout');
  }

  return (
    <div className="customer-shop">
      <Header username={username} onLogout={logout} />
      <main className="cart-page-main">
        <a className="cart-back-link" href="/customerhome">← Continue shopping</a>
        <div className="cart-page-heading">
          <div><span className="shop-eyebrow">YOUR ARTISTIC TINTS PICKS</span><h1>Your cart</h1></div>
          {!loading && !error && cart.items.length > 0 && (
            <button className="cart-clear-button" type="button" disabled={clearingCart || updatingProductId !== null} onClick={clearCart}>
              {clearingCart ? 'Emptying…' : 'Empty cart'}
            </button>
          )}
        </div>
        {error && <div className="shop-alert" role="alert">{error}</div>}
        {loading ? <div className="catalog-state" role="status"><span className="shop-spinner" />Loading your cart…</div> :
          !error && cart.items.length === 0 ? <div className="cart-empty"><span className="cart-empty-icon">♡</span><h2>Your cart is waiting for something lovely.</h2><p>Find a piece that brings a little more color to your everyday.</p><a className="admin-new-product" href="/customerhome">Continue Shopping</a></div> :
            !error && <div className="cart-layout">
              <div className="cart-lines">{cart.items.map((item) => (
                <article className="cart-line" key={item.cartItemId}>
                  <div className="cart-line-image">{item.imageUrls?.[0] && <img src={item.imageUrls[0].startsWith('http') ? item.imageUrls[0] : `${apiBaseUrl}${item.imageUrls[0]}`} alt={item.productName} />}</div>
                  <div className="cart-line-info"><h2>{item.productName}</h2><div className="cart-line-meta"><span>Unit price <strong>{formatPrice(item.unitPrice)}</strong></span></div>
                    <div className="cart-quantity-control" aria-label={`Quantity for ${item.productName}`}>
                      <button type="button" disabled={updatingProductId !== null} onClick={() => updateQuantity(item, item.quantity - 1)} aria-label={`Decrease ${item.productName} quantity`}>−</button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button type="button" disabled={updatingProductId !== null} onClick={() => updateQuantity(item, item.quantity + 1)} aria-label={`Increase ${item.productName} quantity`}>+</button>
                    </div>
                  </div>
                  <div className="cart-line-end"><strong>{formatPrice(item.lineTotal)}</strong><button className="cart-remove-button" type="button" disabled={updatingProductId !== null} onClick={() => removeProduct(item)} aria-label={`Remove ${item.productName} from cart`}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2m3 0-.7 10H5.7L5 6m3 3v4m4-4v4" /></svg>
                  </button></div>
                </article>
              ))}</div>
              <aside className="cart-summary">
                <span>Order Summary</span>
                <div><span>Subtotal</span><strong>{formatPrice(cart.total)}</strong></div>
                <div><span>Shipping</span><strong className="summary-muted">Calculated at checkout</strong></div>
                <div><span>Total products</span><strong>{cart.items.reduce((sum, item) => sum + item.quantity, 0)}</strong></div>
                <div className="cart-grand-total"><span>Subtotal</span><strong>{formatPrice(cart.total)}</strong></div>
                <p>Choose your delivery address at checkout to confirm shipping and delivery dates.</p>
                <button className="checkout-button" type="button" onClick={proceedToCheckout} disabled={updatingProductId !== null || cart.items.length === 0}>
                  Proceed to Checkout
                </button>
              </aside>
            </div>}
      </main>
      <Footer />
    </div>
  );
}
