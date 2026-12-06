import { useEffect, useState } from 'react';
import AdminHeader from '../components/AdminHeader.jsx';
import { adminRequest } from '../api/adminApi.js';

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default function AdminFeedbackPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminRequest('/admin/feedback')
      .then((result) => {
        if (active) setMessages(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <main className="admin-dashboard-page">
      <AdminHeader />
      <div className="admin-products-content">
        <div className="admin-page-heading">
          <div>
            <span className="shop-eyebrow">ARTISTIC TINTS · ADMIN</span>
            <h1>Feedback</h1>
            <p>Customer messages submitted from the Contact page are saved here.</p>
          </div>
        </div>

        {error && <div className="admin-feedback is-error" role="alert">{error}</div>}
        {loading ? (
          <div className="catalog-state" role="status"><span className="shop-spinner" />Loading feedback…</div>
        ) : !error && (messages.length === 0 ? (
          <div className="catalog-state">No feedback has been submitted yet.</div>
        ) : (
          <section className="admin-feedback-list" aria-label="Customer feedback">
            {messages.map((message) => (
              <article className="admin-feedback-entry" key={message.id}>
                <header>
                  <h2>{message.name}</h2>
                  <time dateTime={message.createdAt}>{formatDate(message.createdAt)}</time>
                </header>
                <a href={`mailto:${message.email}`}>{message.email}</a>
                <p>{message.message}</p>
                <small>Saved for: {message.recipient}</small>
              </article>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
