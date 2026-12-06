import { useCallback, useEffect, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import { shopRequest } from '../api/shopApi.js';
import { formatDeliveryDate } from '../utils/delivery.js';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

function formatPrice(value) {
  const amount = Number(value);
  return `₹${Number.isFinite(amount)
    ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00'}`;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function deliveryAddressText(delivery) {
  if (!delivery) return '';
  return [delivery.addressLine1, delivery.addressLine2,
    `${delivery.city}, ${delivery.state} - ${delivery.pincode}`,
    delivery.country || 'India'].filter(Boolean).join(', ');
}

function imageSource(imageUrl) {
  if (!imageUrl) return '';
  return imageUrl.startsWith('http') ? imageUrl : `${apiBaseUrl}${imageUrl}`;
}

function paymentMethodLabel(order) {
  const method = String(order.paymentMethod).toUpperCase();
  if (method === 'UPI') return 'UPI QR';
  if (method === 'COD') return 'Cash on delivery';
  return 'Razorpay';
}

function paymentStatusTitle(order) {
  if (String(order.paymentMethod).toUpperCase() === 'COD') return 'Cash on delivery';
  const status = String(order.status || 'PENDING').toUpperCase();
  if (status === 'SUCCESS') return 'Payment verified';
  if (status === 'FAILED') return 'Payment not verified';
  return 'Awaiting admin verification';
}

function paymentStatusCopy(order) {
  if (String(order.paymentMethod).toUpperCase() === 'COD') {
    return `Pay ${formatPrice(order.totalAmount)} in cash when your order arrives. Your order is confirmed.`;
  }
  const status = String(order.status || 'PENDING').toUpperCase();
  if (status === 'SUCCESS') {
    return String(order.paymentMethod).toUpperCase() === 'UPI'
      ? 'The admin verified your UPI payment and confirmed this order.'
      : 'Razorpay confirmed this payment and your order is confirmed.';
  }
  if (status === 'FAILED') {
    return 'This payment was not verified. Please contact Artistic Tints if you believe this is a mistake.';
  }
  return 'Your UPI details were submitted. The order is confirmed only after an administrator verifies the payment.';
}

function readPaymentNotice() {
  try {
    const raw = sessionStorage.getItem('artistic-tints:last-payment');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : { method: 'RAZORPAY' };
  } catch {
    return null;
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentNotice] = useState(readPaymentNotice);

  const loadOrders = useCallback(async () => {
    const response = await shopRequest('/api/orders');
    setUsername(response.username || '');
    setOrders(Array.isArray(response.orders) ? response.orders : []);
  }, []);

  useEffect(() => {
    let active = true;
    loadOrders()
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loadOrders]);

  useEffect(() => {
    if (paymentNotice) sessionStorage.removeItem('artistic-tints:last-payment');
  }, [paymentNotice]);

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
      <main className="cart-page-main order-history-main">
        <a className="cart-back-link" href="/customerhome">← Continue shopping</a>
        <div className="cart-page-heading">
          <div><span className="shop-eyebrow">ARTISTIC TINTS ORDERS</span><h1>Your orders</h1></div>
        </div>

        {paymentNotice && (
          <div
            className={`shop-alert order-payment-notice is-${paymentNotice.method === 'UPI' ? 'pending' : 'success'}`}
            role="status"
          >
            {paymentNotice.method === 'UPI'
              ? 'UPI payment details submitted. Your order is awaiting admin verification.'
              : paymentNotice.method === 'COD'
                ? `Order placed. Pay ${formatPrice(paymentNotice.total)} in cash when it arrives.`
                : 'Payment successful. Your order is confirmed.'}
          </div>
        )}
        {error && <div className="shop-alert" role="alert">{error}</div>}

        {loading ? (
          <div className="catalog-state" role="status"><span className="shop-spinner" />Loading your orders…</div>
        ) : !error && orders.length === 0 ? (
          <section className="cart-empty order-history-empty">
            <span className="cart-empty-icon" aria-hidden="true">♡</span>
            <h2>you have not placed any orders yet</h2>
            <a className="admin-new-product" href="/customerhome">Start Shopping</a>
          </section>
        ) : !error && (
          <div className="order-history-list">
            {orders.map((order) => {
              const status = String(order.status || 'PENDING').toUpperCase();
              const isUpi = String(order.paymentMethod).toUpperCase() === 'UPI';
              const isCod = String(order.paymentMethod).toUpperCase() === 'COD';
              const isVerified = status === 'SUCCESS';
              const fulfillment = String(order.fulfillmentStatus || 'AWAITING_DELIVERY').toUpperCase();
              const isDelivered = fulfillment === 'DELIVERED' || fulfillment === 'CLOSED';
              const discountAmount = Number(order.discountAmount) || 0;
              const shippingAmount = Number(order.delivery?.shippingAmount) || 0;
              const finalTotalLabel = isCod ? 'Amount due' : isVerified ? 'Final paid' : 'Order total';
              return (
                <article className={`order-history-card${isVerified ? '' : ' is-unconfirmed'}`} key={order.id}>
                  <header className="order-history-card-header">
                    <div>
                      <span className="shop-eyebrow">ORDER</span>
                      <h2>#{order.id}</h2>
                    </div>
                    <div className="order-history-date">
                      <span>Date</span>
                      <strong>{formatDate(order.date)}</strong>
                    </div>
                    <div className="order-history-total">
                      <span>{isVerified ? (isCod ? 'Amount due' : 'Total paid') : 'Order total'}</span>
                      <strong>{formatPrice(order.totalAmount)}</strong>
                      <span className={`order-status-badge is-${isCod ? 'success' : status.toLowerCase()}`}>
                        {isCod ? 'CONFIRMED' : status}
                      </span>
                      {isVerified && (
                        <span className={`order-status-badge ${isDelivered ? 'is-delivered' : 'is-awaiting-delivery'}`}>
                          {isDelivered ? 'DELIVERED' : 'AWAITING DELIVERY'}
                        </span>
                      )}
                    </div>
                  </header>

                  {order.delivery && (
                    <section className="order-delivery-panel" aria-label={`Delivery details for order ${order.id}`}>
                      <div>
                        <span className="shop-eyebrow">DELIVERY ADDRESS · {order.delivery.label || 'HOME'}</span>
                        <strong>{order.delivery.recipientName}</strong>
                        <p>{deliveryAddressText(order.delivery)}</p>
                        <small>Phone: {order.delivery.phone}</small>
                      </div>
                      <div>
                        <span className="shop-eyebrow">DELIVERY STATUS</span>
                        <strong>{isDelivered ? 'Delivered' : 'Awaiting delivery'}</strong>
                        {isDelivered ? (
                          <p>This order was marked delivered by Artistic Tints. It stays in your order history.</p>
                        ) : (
                          <p>
                            Estimated {formatDeliveryDate(order.delivery.earliestDeliveryDate)} –{' '}
                            {formatDeliveryDate(order.delivery.latestDeliveryDate)}
                          </p>
                        )}
                        <small>Shipping: {formatPrice(order.delivery.shippingAmount)}</small>
                      </div>
                    </section>
                  )}

                  <section className={`order-payment-panel${isUpi ? ' is-upi' : ''}`} aria-label={`Payment details for order ${order.id}`}>
                    <div>
                      <span className="shop-eyebrow">PAYMENT · {paymentMethodLabel(order)}</span>
                      <strong>{paymentStatusTitle(order)}</strong>
                      <p>{paymentStatusCopy(order)}</p>
                    </div>
                    {isUpi && (
                      <div className="order-upi-details">
                        <span><small>UPI reference</small><strong>{order.upiReference || '—'}</strong></span>
                        {order.upiScreenshotUrl && (
                          <a href={imageSource(order.upiScreenshotUrl)} rel="noreferrer" target="_blank">
                            View payment screenshot
                          </a>
                        )}
                        {order.paymentReviewNote && (
                          <p className="order-review-note">Admin note: {order.paymentReviewNote}</p>
                        )}
                      </div>
                    )}
                  </section>

                  <div className="order-price-summary">
                    <span>Subtotal <strong>{formatPrice(order.subtotalAmount)}</strong></span>
                    <span className="order-discount-line">
                      Discount{order.discountCode ? ` (${order.discountCode})` : ''}{' '}
                      <strong>− {formatPrice(discountAmount)}</strong>
                    </span>
                    {shippingAmount > 0 && (
                      <span>Shipping <strong>{formatPrice(shippingAmount)}</strong></span>
                    )}
                    <span className="order-final-line">
                      {finalTotalLabel} <strong>{formatPrice(order.totalAmount)}</strong>
                    </span>
                  </div>

                  {(!order.items || order.items.length === 0) ? (
                    <p className="order-items-pending">
                      {status === 'PENDING'
                        ? 'Your items will appear here after the admin verifies the payment.'
                        : 'No item lines were recorded because this payment was not completed.'}
                    </p>
                  ) : (
                    <div className="order-items-scroll">
                      <table className="order-items-table">
                        <thead>
                          <tr>
                            <th scope="col">Product</th>
                            <th scope="col">Description</th>
                            <th scope="col">Quantity</th>
                            <th scope="col">Unit price</th>
                            <th scope="col">Line total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items.map((item, index) => (
                            <tr key={`${order.id}-${item.productName}-${index}`}>
                              <td>
                                <div className="order-product-cell">
                                  <div className="order-product-image">
                                    {item.imageUrl
                                      ? <img src={imageSource(item.imageUrl)} alt={item.productName} loading="lazy" />
                                      : <span aria-hidden="true">AT</span>}
                                  </div>
                                  <strong>{item.productName}</strong>
                                </div>
                              </td>
                              <td className="order-product-description">{item.description}</td>
                              <td>{item.quantity}</td>
                              <td>{formatPrice(item.unitPrice)}</td>
                              <td><strong>{formatPrice(item.lineTotal)}</strong></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
