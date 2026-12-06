import { useCallback, useEffect, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import { shopRequest } from '../api/shopApi.js';
import { notifyCartChanged } from '../api/cartEvents.js';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = window.location.hostname === 'artistic-tints-web.onrender.com'
  ? window.location.origin
  : configuredApiBaseUrl;

function formatPrice(price) {
  const amount = Number(price);
  return `₹${Number.isFinite(amount) ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : price}`;
}

function imageSource(url) {
  return /^https?:\/\//i.test(url) ? url : `${apiBaseUrl}${url}`;
}

export default function ProductDetailPage({ productId }) {
  const [product, setProduct] = useState(null);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    shopRequest('/api/products')
      .then((result) => {
        if (!active) return;
        setUsername(result.username || '');
        const match = (result.products || []).find((item) => String(item.id) === String(productId));
        if (!match) {
          setError('This product is not available.');
          return;
        }
        setProduct(match);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId]);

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

  async function addToCart() {
    if (!product) return;
    setBusyAction('add');
    setFeedback(null);
    setError('');
    try {
      await shopRequest('/api/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      });
      notifyCartChanged();
      setFeedback({ message: 'Added to your cart.', error: false });
      window.setTimeout(() => setFeedback(null), 2400);
    } catch (requestError) {
      if (requestError.message !== 'Please sign in to continue.') {
        setFeedback({ message: requestError.message || 'Could not add this product to your cart.', error: true });
      }
    } finally {
      setBusyAction('');
    }
  }

  function buyNow() {
    if (!product) return;
    setBusyAction('buy');
    window.location.replace(`/checkout?productId=${product.id}`);
  }

  const stock = product && product.stock !== undefined && product.stock !== null
    ? Number(product.stock)
    : null;
  const unavailable = stock !== null && stock <= 0;

  return (
    <div className="customer-shop">
      <Header username={username} onLogout={logout} />
      <main className="product-detail-main">
        <a className="product-detail-back" href="/products">← Back to all products</a>
        {loading ? (
          <div className="catalog-state" role="status"><span className="shop-spinner" />Loading this piece…</div>
        ) : error ? (
          <div className="shop-alert" role="alert">
            {error} <a href="/products">Browse all products</a>
          </div>
        ) : product && (
          <div className="product-detail-layout">
            <div className="product-detail-image">
              {product.imageUrls?.[0]
                ? <img src={imageSource(product.imageUrls[0])} alt={product.name} />
                : <span aria-hidden="true">AT</span>}
            </div>
            <section className="product-detail-info" aria-labelledby="product-detail-title">
              <span className="shop-eyebrow">{product.categoryName}</span>
              <h1 id="product-detail-title">{product.name}</h1>
              <p className="product-detail-description">{product.description}</p>
              <strong className="product-detail-price">{formatPrice(product.price)}</strong>
              {stock !== null && (
                <p className={`product-detail-stock${unavailable ? ' is-empty' : ''}`}>
                  {unavailable ? 'Out of stock' : `In stock · ${stock} available`}
                </p>
              )}
              <div className="product-detail-actions">
                <button className="product-detail-add" type="button" disabled={Boolean(busyAction) || unavailable}
                  onClick={addToCart}>
                  {busyAction === 'add' ? 'Adding…' : 'Add to cart'}
                </button>
                <button className="product-detail-buy" type="button" disabled={Boolean(busyAction) || unavailable}
                  onClick={buyNow}>
                  {busyAction === 'buy' ? 'Opening checkout…' : 'Buy now'}
                </button>
              </div>
              {feedback && <p className={`product-detail-feedback${feedback.error ? ' is-error' : ''}`}
                role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
              <p className="product-detail-note">Payments are completed securely through Razorpay. <strong>Buy now</strong> checks out this item only; <strong>Add to cart</strong> saves it for later. Sign in is required to add items, place an order, or pay.</p>
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
