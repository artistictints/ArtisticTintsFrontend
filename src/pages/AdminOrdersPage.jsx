import { useCallback, useEffect, useState } from 'react';
import AdminHeader from '../components/AdminHeader.jsx';
import { adminRequest, apiBaseUrl } from '../api/adminApi.js';

function formatMoney(value) {
  return new Intl.NumberFormat('en-IN', { currency: 'INR', style: 'currency' })
    .format(Number(value) || 0);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || '—';
  return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function imageSource(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${apiBaseUrl}${url}`;
}

function fulfillmentLabel(order) {
  if (String(order.status).toUpperCase() !== 'SUCCESS') return '';
  const state = order.fulfillmentStatus || 'AWAITING_DELIVERY';
  return {
    AWAITING_DELIVERY: 'Awaiting delivery',
    DELIVERED: 'Delivered',
    CLOSED: 'Closed',
  }[state] || state;
}

function fulfillmentClass(order) {
  return String(order.fulfillmentStatus || 'AWAITING_DELIVERY')
    .toLowerCase()
    .replaceAll('_', '-');
}

function isUpiOrder(order) {
  return String(order.paymentMethod).toUpperCase() === 'UPI';
}

function isCodOrder(order) {
  return String(order.paymentMethod).toUpperCase() === 'COD';
}

function isPendingUpiOrder(order) {
  return isUpiOrder(order) && String(order.status).toUpperCase() === 'PENDING';
}

function paymentReference(order) {
  if (isCodOrder(order)) return `Cash on delivery · collect ${formatMoney(order.totalAmount)}`;
  if (isUpiOrder(order)) return order.upiReference ? `UPI ref · ${order.upiReference}` : 'UPI ref missing';
  if (order.razorpayPaymentId) return `Paid · ${order.razorpayPaymentId}`;
  return order.razorpayOrderId ? `Razorpay ref · ${order.razorpayOrderId}` : 'Payment reference unavailable';
}

function OrderCard({ order, section, busy, onAction }) {
  const [rejectNote, setRejectNote] = useState('');
  const fulfillment = order.fulfillmentStatus || 'AWAITING_DELIVERY';
  const upi = isUpiOrder(order);
  const cod = isCodOrder(order);
  const pendingUpi = isPendingUpiOrder(order);
  const action = section === 'received'
    ? { key: 'deliver', label: 'Mark delivered' }
    : section === 'delivered' && fulfillment === 'DELIVERED'
      ? { key: 'close', label: 'Close order' }
      : null;

  return (
    <article className={`admin-order-entry${pendingUpi ? ' is-upi-pending' : ''}`}>
      <div className="admin-order-entry-head">
        <strong>Order #{order.id}</strong>
        <span>{formatDate(order.date)}</span>
        <span className={`admin-status-badge is-${String(order.status).toLowerCase()}`}>{order.status}</span>
        <span className={`admin-payment-badge is-${cod ? 'cod' : upi ? 'upi' : 'razorpay'}`}>
          {cod ? 'Cash on delivery' : upi ? 'UPI QR' : 'Razorpay'}
        </span>
        {fulfillmentLabel(order) && (
          <span className={`admin-fulfillment-badge is-${fulfillmentClass(order)}`}>
            {fulfillmentLabel(order)}
          </span>
        )}
        <span className="admin-order-entry-total">{formatMoney(order.totalAmount)}</span>
      </div>

      <div className="admin-order-customer">
        <span><strong>{order.customer?.username || 'Customer'}</strong><small>#{order.customer?.id}</small></span>
        <span>{order.customer?.email || '—'}</span>
        <span>{paymentReference(order)}</span>
      </div>

      {Number(order.discountAmount) > 0 && (
        <div className="admin-order-discount">
          <span>Subtotal {formatMoney(order.subtotalAmount)}</span>
          <span>
            Discount{order.discountCode ? ` (${order.discountCode})` : ''}{' '}
            <strong>− {formatMoney(order.discountAmount)}</strong>
          </span>
          <span>Paid {formatMoney(order.totalAmount)}</span>
        </div>
      )}

      {order.delivery && (
        <div className="admin-order-delivery">
          <span>
            <strong>{order.delivery.label || 'HOME'}</strong> · {order.delivery.recipientName} · {order.delivery.phone}
          </span>
          <span>
            {[order.delivery.addressLine1, order.delivery.addressLine2,
              `${order.delivery.city}, ${order.delivery.state} - ${order.delivery.pincode}`,
              order.delivery.country || 'India'].filter(Boolean).join(', ')}
          </span>
          <span>
            Est. delivery: {formatDate(order.delivery.earliestDeliveryDate)} – {formatDate(order.delivery.latestDeliveryDate)}
            {' · '}Shipping {formatMoney(order.delivery.shippingAmount)}
          </span>
        </div>
      )}

      {upi && (
        <section className="admin-upi-review" aria-label={`UPI payment review for order ${order.id}`}>
          <div className="admin-upi-review-head">
            <span className="shop-eyebrow">UPI PAYMENT REVIEW</span>
            <strong>{pendingUpi ? 'Check the reference and screenshot, then verify or reject.' : 'Review completed.'}</strong>
          </div>
          <div className="admin-upi-review-body">
            <div className="admin-upi-proof">
              {order.upiScreenshotUrl ? (
                <a href={imageSource(order.upiScreenshotUrl)} rel="noreferrer" target="_blank">
                  <img alt={`UPI payment screenshot for order ${order.id}`} src={imageSource(order.upiScreenshotUrl)} />
                  <span>Open full screenshot</span>
                </a>
              ) : (
                <span className="admin-upi-proof-empty">No screenshot uploaded</span>
              )}
            </div>
            <div className="admin-upi-meta">
              <p><span>UPI reference</span><strong>{order.upiReference || '—'}</strong></p>
              <p><span>Amount claimed</span><strong>{formatMoney(order.totalAmount)}</strong></p>
              {order.paymentReviewNote && (
                <p className="admin-upi-note"><span>Admin note</span><strong>{order.paymentReviewNote}</strong></p>
              )}
              {pendingUpi && (
                <>
                  <label htmlFor={`reject-note-${order.id}`}>Reject note (optional)</label>
                  <textarea
                    id={`reject-note-${order.id}`}
                    maxLength={500}
                    onChange={(event) => setRejectNote(event.target.value)}
                    placeholder="Explain why this payment could not be verified"
                    value={rejectNote}
                  />
                  <div className="admin-upi-actions">
                    <button
                      className="admin-order-action-button is-verify"
                      disabled={busy}
                      onClick={() => onAction(order, 'verify')}
                      type="button"
                    >
                      {busy ? 'Working…' : 'Verify payment'}
                    </button>
                    <button
                      className="admin-order-action-button is-reject"
                      disabled={busy}
                      onClick={() => onAction(order, 'reject', rejectNote)}
                      type="button"
                    >
                      {busy ? 'Working…' : 'Reject payment'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      <ul>
        {(order.items || []).map((item, index) => (
          <li key={`${order.id}-${item.productName}-${index}`}>
            <span className="admin-order-item-name">
              <span className="admin-order-item-image">
                {item.imageUrl
                  ? <img src={imageSource(item.imageUrl)} alt="" loading="lazy" />
                  : <span aria-hidden="true">AT</span>}
              </span>
              <span>
                {item.productName}
                <small>× {item.quantity} @ {formatMoney(item.unitPrice)}</small>
              </span>
            </span>
            <span>{formatMoney(item.lineTotal)}</span>
          </li>
        ))}
      </ul>

      {action && (
        <div className="admin-order-actions">
          <button
            className="admin-order-action-button"
            disabled={busy}
            onClick={() => onAction(order, action.key)}
            type="button"
          >
            {busy ? 'Working…' : action.label}
          </button>
        </div>
      )}
      {section === 'delivered' && fulfillment === 'CLOSED' && (
        <p className="admin-order-closed-note">Closed by admin</p>
      )}
    </article>
  );
}

function OrderSection({ eyebrow, title, subtitle, orders, emptyMessage, section, busyOrderId, onAction }) {
  return (
    <section className="admin-order-section" data-reveal>
      <div className="admin-section-title">
        <div>
          <span className="shop-eyebrow">{eyebrow}</span>
          <h2>{title} <span>{orders.length}</span></h2>
        </div>
        <p>{subtitle}</p>
      </div>
      {orders.length === 0 ? (
        <p className="admin-orders-empty">{emptyMessage}</p>
      ) : (
        <div className="admin-order-list">
          {orders.map((order) => (
            <OrderCard
              busy={busyOrderId === order.id}
              key={order.id}
              onAction={onAction}
              order={order}
              section={section}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function AdminOrdersPage() {
  const [overview, setOverview] = useState({ received: [], delivered: [], unsuccessful: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminRequest('/admin/orders');
      setOverview({
        received: Array.isArray(result?.received) ? result.received : [],
        delivered: Array.isArray(result?.delivered) ? result.delivered : [],
        unsuccessful: Array.isArray(result?.unsuccessful) ? result.unsuccessful : [],
      });
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleAction = useCallback(async (order, action, note = '') => {
    setBusyOrderId(order.id);
    setFeedback(null);
    try {
      const options = { method: 'PUT' };
      if (action === 'reject') {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify({ note: note.trim() });
      }
      await adminRequest(`/admin/orders/${order.id}/${action}`, options);
      const message = action === 'verify'
        ? `Order #${order.id} UPI payment verified. Cart items were cleared.`
        : action === 'reject'
          ? `Order #${order.id} UPI payment rejected.`
          : `Order #${order.id} ${action === 'deliver' ? 'marked delivered' : 'closed'}.`;
      setFeedback({ message, type: 'success' });
      await loadOrders();
    } catch (requestError) {
      setFeedback({ message: requestError.message, type: 'error' });
    } finally {
      setBusyOrderId(null);
    }
  }, [loadOrders]);

  const received = overview.received;
  const delivered = overview.delivered;
  const unsuccessful = overview.unsuccessful;
  const paidValue = [...received, ...delivered]
    .filter((order) => !isCodOrder(order))
    .reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0);
  const codValue = [...received, ...delivered]
    .filter(isCodOrder)
    .reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0);

  return (
    <main className="admin-dashboard-page">
      <AdminHeader />
      <div className="admin-products-content">
        <div className="admin-page-heading">
          <div>
            <span className="shop-eyebrow">ARTISTIC TINTS · ADMIN</span>
            <h1>Orders</h1>
            <p>Follow confirmed orders from received to delivered, then close completed ones. Cash on delivery stays marked for collection.</p>
          </div>
        </div>

        {error && <div className="admin-feedback is-error" role="alert">{error}</div>}
        {feedback && (
          <div className={`admin-feedback is-${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>
            {feedback.message}
          </div>
        )}

        <section className="admin-order-summary" aria-label="Order summary" data-reveal>
          <div>
            <span>RECEIVED</span>
            <strong>{loading ? '—' : received.length}</strong>
            <small>Confirmed orders awaiting delivery</small>
          </div>
          <div>
            <span>DELIVERED</span>
            <strong>{loading ? '—' : delivered.length}</strong>
            <small>Delivered or closed by admin</small>
          </div>
          <div>
            <span>PENDING &amp; FAILED</span>
            <strong>{loading ? '—' : unsuccessful.length}</strong>
            <small>Visible for follow-up</small>
          </div>
          <div>
            <span>ONLINE PAID</span>
            <strong>{loading ? '—' : formatMoney(paidValue)}</strong>
            <small>{loading ? 'Online payments only' : `COD to collect: ${formatMoney(codValue)}`}</small>
          </div>
        </section>

        {loading ? (
          <div className="catalog-state" role="status"><span className="shop-spinner" />Loading orders…</div>
        ) : !error && (
          <div className="admin-order-sections">
            <OrderSection
              busyOrderId={busyOrderId}
              emptyMessage="No confirmed orders are waiting for delivery."
              eyebrow="RECEIVED ORDERS"
              orders={received}
              onAction={handleAction}
              section="received"
              subtitle="Confirmed orders ready for dispatch. Mark them delivered when they reach the customer."
              title="Received"
            />
            <OrderSection
              busyOrderId={busyOrderId}
              emptyMessage="No delivered orders yet."
              eyebrow="DELIVERED ORDERS"
              orders={delivered}
              onAction={handleAction}
              section="delivered"
              subtitle="Orders already delivered. Close the ones that are complete."
              title="Delivered"
            />
            <OrderSection
              busyOrderId={busyOrderId}
              emptyMessage="No pending or failed orders right now."
              eyebrow="PAYMENT FOLLOW-UP"
              orders={unsuccessful}
              onAction={handleAction}
              section="unsuccessful"
              subtitle="Orders still awaiting payment or payment attempts that did not succeed."
              title="Pending & failed"
            />
          </div>
        )}
      </div>
    </main>
  );
}
