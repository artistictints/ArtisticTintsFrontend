import { Fragment, useCallback, useEffect, useState } from 'react';
import AdminHeader from '../components/AdminHeader.jsx';
import { ModifyUserForm, ViewUserDetailsForm } from '../components/AdminToolsForms.jsx';
import { adminRequest } from '../api/adminApi.js';

function localDateKey(value) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDay(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day)
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'short' });
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatJoined(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatMoney(value) {
  return new Intl.NumberFormat('en-IN', { currency: 'INR', style: 'currency' })
    .format(Number(value) || 0);
}

function groupByDate(orders) {
  const groups = new Map();
  orders.forEach((order) => {
    const key = localDateKey(order.date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(order);
  });
  return Array.from(groups, ([date, entries]) => ({ date, entries }));
}

function OrderDay({ group }) {
  return (
    <div className="admin-order-day">
      <h4>{formatDay(group.date)}</h4>
      {group.entries.map((order) => (
        <article className="admin-order-entry" key={order.id}>
          <div className="admin-order-entry-head">
            <strong>Order #{order.id}</strong>
            <span>{formatTime(order.date)}</span>
            <span className={`admin-status-badge is-${String(order.status).toLowerCase()}`}>{order.status}</span>
            <span className="admin-order-entry-total">{formatMoney(order.totalAmount)}</span>
          </div>
          <ul>
            {(order.items || []).map((item, index) => (
              <li key={`${order.id}-${index}`}>
                <span>{item.productName} <small>× {item.quantity} @ {formatMoney(item.unitPrice)}</small></span>
                <span>{formatMoney(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

export default function AdminUsersPage() {
  const [feedback, setFeedback] = useState({ message: '', error: false });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminRequest('/admin/users');
      setUsers(Array.isArray(result) ? result : []);
    } catch (requestError) {
      setFeedback({ message: requestError.message, error: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function showSuccess(message) {
    setFeedback({ message, error: false });
    loadUsers();
  }

  function showError(message) {
    setFeedback({ message, error: true });
  }

  async function deleteUser(user) {
    if (user.role === 'ADMIN') return;
    const confirmed = window.confirm(
      `Delete ${user.username} (#${user.id}) permanently?\n\n`
      + 'This removes the account, its cart, saved addresses and order history. This cannot be undone.',
    );
    if (!confirmed) return;
    try {
      await adminRequest(`/admin/users/${user.id}`, { method: 'DELETE' });
      if (expandedId === user.id) setExpandedId(null);
      showSuccess(`Deleted ${user.username} and their account data.`);
    } catch (requestError) {
      showError(requestError.message);
    }
  }

  return (
    <main className="admin-dashboard-page">
      <AdminHeader />
      <div className="admin-products-content">
        <div className="admin-page-heading">
          <div>
            <span className="shop-eyebrow">ARTISTIC TINTS · ADMIN</span>
            <h1>Users &amp; orders</h1>
            <p>See every account, who placed which order, and when they placed it.</p>
          </div>
        </div>

        {feedback.message && (
          <div className={`admin-feedback${feedback.error ? ' is-error' : ''}`} role={feedback.error ? 'alert' : 'status'}>
            {feedback.message}
          </div>
        )}

        <section className="admin-user-directory" data-reveal>
          <div className="admin-section-title">
            <div><span className="shop-eyebrow">ACCOUNTS</span><h2>All users <span>{users.length}</span></h2></div>
          </div>
          {loading ? (
            <div className="catalog-state"><span className="shop-spinner" aria-hidden="true" />Loading users…</div>
          ) : users.length === 0 ? (
            <div className="catalog-state">No accounts found.</div>
          ) : (
            <div className="admin-user-table-wrap">
              <table className="admin-user-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Orders</th>
                    <th>Last order</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const orders = Array.isArray(user.orders) ? user.orders : [];
                    const expanded = expandedId === user.id;
                    return (
                      <Fragment key={user.id}>
                        <tr className={expanded ? 'is-expanded' : undefined}>
                          <td><strong>{user.username}</strong><small>#{user.id}</small></td>
                          <td>{user.email}</td>
                          <td><span className={`admin-role-badge is-${String(user.role).toLowerCase()}`}>{user.role}</span></td>
                          <td>{formatJoined(user.createdAt)}</td>
                          <td>{orders.length}</td>
                          <td>{orders.length ? formatDay(localDateKey(orders[0].date)) : '—'}</td>
                          <td>
                            <div className="admin-user-actions">
                              <button
                                aria-expanded={expanded}
                                className="admin-text-button"
                                onClick={() => setExpandedId(expanded ? null : user.id)}
                                type="button"
                              >
                                {expanded ? 'Hide orders' : 'View orders'}
                                <span className="admin-text-button-icon" aria-hidden="true">▾</span>
                              </button>
                              {user.role !== 'ADMIN' && (
                                <button
                                  className="admin-text-button is-danger"
                                  onClick={() => deleteUser(user)}
                                  type="button"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="admin-user-orders-row">
                            <td colSpan={7}>
                              <div className="admin-user-orders">
                                {orders.length === 0 ? (
                                  <p className="admin-orders-empty">This user has not placed any orders yet.</p>
                                ) : (
                                  groupByDate(orders).map((group) => <OrderDay group={group} key={group.date} />)
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="admin-tool-wrap">
          <div className="admin-section-title"><div><span className="shop-eyebrow">ACCOUNT TOOLS</span><h2>Manage an account</h2></div></div>
          <div className="admin-tool-grid">
            <section className="admin-tool-card">
              <h3>View user details</h3>
              <p>Find an account by its ID. Passwords are never shown.</p>
              <ViewUserDetailsForm onError={showError} onSuccess={showSuccess} />
            </section>
            <section className="admin-tool-card">
              <h3>Modify user</h3>
              <p>Load an account, then update its username, email, and role together.</p>
              <ModifyUserForm onError={showError} onSuccess={showSuccess} />
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
