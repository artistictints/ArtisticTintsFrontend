import { useCallback, useEffect, useRef, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import AddressManager from '../components/AddressManager.jsx';
import { shopRequest } from '../api/shopApi.js';
import { notifyCartChanged } from '../api/cartEvents.js';
import { startHostedCheckout } from '../utils/checkout.js';
import { deliveryWindow, formatDeliveryDate, shippingChargeFor } from '../utils/delivery.js';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

function formatPrice(value) {
  const amount = Number(value);
  return `₹${Number.isFinite(amount)
    ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00'}`;
}

function imageSource(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${apiBaseUrl}${url}`;
}

export default function CheckoutPage({ productId }) {
  const direct = Boolean(productId);
  const [username, setUsername] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [discountInput, setDiscountInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [applyingDiscount, setApplyingDiscount] = useState(false);
  const selectedRef = useRef(null);
  const paymentLock = useRef(false);

  const reloadAddresses = useCallback(async (preferredId) => {
    const list = await shopRequest('/api/addresses');
    setAddresses(Array.isArray(list) ? list : []);
    const current = preferredId ?? selectedRef.current ?? list[0]?.id ?? null;
    const next = list.some((address) => address.id === current)
      ? current
      : (list[0]?.id ?? null);
    selectedRef.current = next;
    setSelectedAddressId(next);
    return list;
  }, []);

  function selectAddress(addressId) {
    selectedRef.current = addressId;
    setSelectedAddressId(addressId);
    setFeedback(null);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const sourceRequest = direct ? shopRequest('/api/products') : shopRequest('/api/cart');
    Promise.all([shopRequest('/api/users/me'), reloadAddresses(), sourceRequest])
      .then(([user, , source]) => {
        if (!active) return;
        setUsername(user.username || '');
        if (direct) {
          const match = (source.products || []).find(
            (item) => String(item.id) === String(productId));
          if (!match) {
            setError('This product is not available.');
            return;
          }
          setProduct(match);
        } else {
          setCart(source);
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [direct, productId, reloadAddresses]);

  const items = direct
    ? (product ? [{
      key: `direct-${product.id}`,
      productName: product.name,
      quantity: 1,
      unitPrice: product.price,
      lineTotal: product.price,
      imageUrls: product.imageUrls,
    }] : [])
    : (cart.items || []);
  const subtotal = direct ? Number(product?.price || 0) : Number(cart.total || 0);
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId) || null;
  const shipping = selectedAddress
    ? Number(selectedAddress.shippingCharge ?? shippingChargeFor(selectedAddress.pincode))
    : 0;
  const discountAmount = appliedDiscount?.valid ? Number(appliedDiscount.discountAmount || 0) : 0;
  const total = Math.max(0, subtotal + shipping - discountAmount);
  const deliveryDates = deliveryWindow();

  function finishCheckout(orderId, method = 'RAZORPAY') {
    sessionStorage.setItem('artistic-tints:last-payment', JSON.stringify({
      orderId,
      username,
      method,
      total,
    }));
    if (!direct && (method === 'RAZORPAY' || method === 'COD')) notifyCartChanged();
    window.location.replace('/orders');
  }

  async function pay() {
    if (paymentLock.current || !selectedAddressId) return;
    paymentLock.current = true;
    setPaying(true);
    setFeedback(null);
    setError('');

    try {
      const endpoint = direct ? '/api/payment/create-product' : '/api/payment/create';
      const discountCode = appliedDiscount?.valid ? appliedDiscount.code : null;
      const body = direct
        ? { productId: Number(productId), addressId: selectedAddressId, discountCode }
        : { addressId: selectedAddressId, discountCode };
      const order = await shopRequest(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      await startHostedCheckout(order, {
        onVerified: finishCheckout,
        onError: (message) => {
          setFeedback({ type: 'error', message });
          setPaying(false);
          paymentLock.current = false;
        },
        onDismiss: () => {
          setFeedback({ type: 'info', message: 'Payment cancelled. Your address has been saved.' });
          setPaying(false);
          paymentLock.current = false;
        },
      });
    } catch (requestError) {
      if (requestError.message !== 'Please sign in to continue.') {
        setFeedback({ type: 'error', message: requestError.message || 'Could not start checkout.' });
      }
      setPaying(false);
      paymentLock.current = false;
    }
  }

  async function placeCodOrder() {
    if (paymentLock.current || !selectedAddressId) return;
    paymentLock.current = true;
    setPaying(true);
    setFeedback(null);
    setError('');

    try {
      const discountCode = appliedDiscount?.valid ? appliedDiscount.code : null;
      const body = { addressId: selectedAddressId, discountCode };
      if (direct) body.productId = Number(productId);
      const order = await shopRequest('/api/payment/cod/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      finishCheckout(order.orderId, 'COD');
    } catch (requestError) {
      if (requestError.message !== 'Please sign in to continue.') {
        setFeedback({ type: 'error', message: requestError.message || 'Could not place the cash on delivery order.' });
      }
      setPaying(false);
      paymentLock.current = false;
    }
  }

  function changePaymentMethod(method) {
    setPaymentMethod(method);
    setFeedback(null);
    setError('');
  }

  async function applyDiscountCode() {
    const code = discountInput.trim();
    if (!code) {
      setAppliedDiscount(null);
      setFeedback({ type: 'error', message: 'Enter a discount code.' });
      return;
    }
    if (applyingDiscount) return;
    setApplyingDiscount(true);
    setFeedback(null);
    try {
      const result = await shopRequest('/api/payment/discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      if (result.valid) {
        setAppliedDiscount(result);
        setDiscountInput(result.code || code.toUpperCase());
        setFeedback({ type: 'success', message: result.message || 'Discount applied.' });
      } else {
        setAppliedDiscount(null);
        setFeedback({ type: 'error', message: result.message || 'That discount code cannot be applied.' });
      }
    } catch (requestError) {
      setAppliedDiscount(null);
      if (requestError.message !== 'Please sign in to continue.') {
        setFeedback({ type: 'error', message: requestError.message || 'Could not check that discount code.' });
      }
    } finally {
      setApplyingDiscount(false);
    }
  }

  function removeDiscountCode() {
    setAppliedDiscount(null);
    setDiscountInput('');
    setFeedback(null);
  }

  return (
    <div className="customer-shop">
      <Header username={username} onLogout={async () => {
        await shopRequest('/api/auth/logout', { method: 'POST' });
        window.location.replace('/login');
      }} />
      <main className="cart-page-main checkout-page-main">
        <a className="cart-back-link" href={direct ? `/products/${productId}` : '/cart'}>← Back</a>
        <div className="cart-page-heading">
          <div>
            <span className="shop-eyebrow">SECURE ARTISTIC TINTS CHECKOUT</span>
            <h1>Checkout</h1>
          </div>
        </div>
        <p className="checkout-intro">
          Choose where your order should arrive, then pay securely through Razorpay or choose cash on delivery.
          {direct && ' This payment is for this product only.'}
        </p>

        {error && <div className="shop-alert" role="alert">{error}</div>}
        {feedback && (
          <div className={`shop-alert payment-feedback payment-feedback--${feedback.type}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}>
            {feedback.message}
          </div>
        )}
        {loading ? (
          <div className="catalog-state" role="status"><span className="shop-spinner" />Preparing checkout…</div>
        ) : !error && items.length === 0 ? (
          <div className="cart-empty">
            <h2>There is nothing to check out yet.</h2>
            <a className="admin-new-product" href="/products">Browse the collection</a>
          </div>
        ) : !error && (
          <div className="checkout-layout">
            <div className="checkout-primary">
              <section className="checkout-block">
                <div className="checkout-step-heading">
                  <span>1</span>
                  <div>
                    <h2>Delivery address</h2>
                    <p>Select a saved address or add a new one. It will be stored for future orders.</p>
                  </div>
                </div>
                <AddressManager
                  addresses={addresses}
                  onChanged={reloadAddresses}
                  onSelect={selectAddress}
                  selectedId={selectedAddressId}
                  showSelection
                />
              </section>

              <section className="checkout-block">
                <div className="checkout-step-heading">
                  <span>2</span>
                  <div>
                    <h2>Delivery timing</h2>
                    <p>Every order is estimated to arrive in <strong>10–15 working days</strong>.</p>
                  </div>
                </div>
                <p className="checkout-delivery-note">
                  Expected delivery between <strong>{formatDeliveryDate(deliveryDates.earliest)}</strong> and{' '}
                  <strong>{formatDeliveryDate(deliveryDates.latest)}</strong>, excluding Sundays and public holidays.
                </p>
              </section>

              <section className="checkout-block payment-method-block">
                <div className="checkout-step-heading">
                  <span>3</span>
                  <div>
                    <h2>Payment method</h2>
                    <p>Pay now through Razorpay or pay in cash when your order is delivered.</p>
                  </div>
                </div>
                <div className="payment-method-options">
                  <label className={`payment-method-option${paymentMethod === 'RAZORPAY' ? ' is-selected' : ''}`}>
                    <input
                      checked={paymentMethod === 'RAZORPAY'}
                      name="paymentMethod"
                      onChange={() => changePaymentMethod('RAZORPAY')}
                      type="radio"
                      value="RAZORPAY"
                    />
                    <span>
                      <strong>Razorpay</strong>
                      <small>Pay securely with card, UPI, or net banking.</small>
                    </span>
                  </label>
                  <label className={`payment-method-option${paymentMethod === 'COD' ? ' is-selected' : ''}`}>
                    <input
                      checked={paymentMethod === 'COD'}
                      name="paymentMethod"
                      onChange={() => changePaymentMethod('COD')}
                      type="radio"
                      value="COD"
                    />
                    <span>
                      <strong>Cash on delivery</strong>
                      <small>Pay in cash when your order reaches you.</small>
                    </span>
                  </label>
                </div>

                {paymentMethod === 'COD' && (
                  <div className="cod-payment-panel">
                    <div className="cod-payment-icon" aria-hidden="true">₹</div>
                    <div className="cod-payment-copy">
                      <span className="shop-eyebrow">PAY ON DELIVERY</span>
                      <h3>Pay {formatPrice(total)} when your order arrives</h3>
                      <p>Place the order now and pay the delivery partner in cash. Please keep the exact amount ready.</p>
                      <small>Cash on delivery orders are confirmed immediately. No online payment is taken now.</small>
                    </div>
                  </div>
                )}
              </section>
            </div>

            <aside className="checkout-summary">
              <span className="checkout-summary-title">Order summary</span>
              <div className="checkout-summary-items">
                {items.map((item) => (
                  <article className="checkout-summary-item" key={item.key || item.cartItemId}>
                    <div className="checkout-summary-image">
                      {item.imageUrls?.[0]
                        ? <img alt={item.productName} src={imageSource(item.imageUrls[0])} />
                        : <span aria-hidden="true">AT</span>}
                    </div>
                    <div>
                      <strong>{item.productName}</strong>
                      <small>Qty {item.quantity} × {formatPrice(item.unitPrice)}</small>
                    </div>
                    <span>{formatPrice(item.lineTotal)}</span>
                  </article>
                ))}
              </div>
              <div className="checkout-discount">
                <label htmlFor="discount-code">Discount code</label>
                <div className="checkout-discount-control">
                  <input
                    autoComplete="off"
                    disabled={Boolean(appliedDiscount?.valid) || applyingDiscount}
                    id="discount-code"
                    maxLength={40}
                    onChange={(event) => setDiscountInput(event.target.value.toUpperCase())}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        applyDiscountCode();
                      }
                    }}
                    placeholder="Enter code"
                    value={discountInput}
                  />
                  {appliedDiscount?.valid ? (
                    <button className="checkout-discount-remove" onClick={removeDiscountCode} type="button">
                      Remove
                    </button>
                  ) : (
                    <button
                      className="checkout-discount-apply"
                      disabled={applyingDiscount || !discountInput.trim()}
                      onClick={applyDiscountCode}
                      type="button"
                    >
                      {applyingDiscount ? 'Checking…' : 'Apply'}
                    </button>
                  )}
                </div>
                <small className="checkout-discount-note">
                  {appliedDiscount?.valid
                    ? `${appliedDiscount.code} applied · ${formatPrice(appliedDiscount.discountAmount)} off`
                    : 'Have a code? Apply it before paying.'}
                </small>
              </div>
              <div className="checkout-summary-row"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
              {discountAmount > 0 && (
                <div className="checkout-summary-row checkout-summary-discount">
                  <span>Discount ({appliedDiscount.code})</span>
                  <strong>− {formatPrice(discountAmount)}</strong>
                </div>
              )}
              <div className="checkout-summary-row">
                <span>Shipping</span>
                <strong>{selectedAddress ? formatPrice(shipping) : 'Select an address'}</strong>
              </div>
              {selectedAddress && (
                <p className="checkout-summary-address">
                  Delivering to {selectedAddress.label?.toLowerCase()} · {selectedAddress.city},{' '}
                  {selectedAddress.state} - {selectedAddress.pincode}
                </p>
              )}
              <div className="checkout-summary-total">
                <span>{paymentMethod === 'COD' ? 'Amount due on delivery' : 'Total payable'}</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              {paymentMethod === 'RAZORPAY' ? (
                <button className="checkout-pay-button" disabled={!selectedAddressId || paying} type="button" onClick={pay}>
                  {paying ? 'Opening Razorpay…' : `Pay ${formatPrice(total)}`}
                </button>
              ) : (
                <button className="checkout-pay-button" disabled={!selectedAddressId || paying} type="button" onClick={placeCodOrder}>
                  {paying ? 'Placing order…' : `Place COD order · ${formatPrice(total)}`}
                </button>
              )}
              {!selectedAddressId && (
                <p className="checkout-required-note">Add or select a delivery address to continue.</p>
              )}
              <p className="checkout-security-note">
                {paymentMethod === 'RAZORPAY'
                  ? 'Payments are processed by Razorpay. Artistic Tints never stores card details.'
                  : 'Cash on delivery orders are confirmed now. Pay the delivery partner when your order arrives.'}
              </p>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
