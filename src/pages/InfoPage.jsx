import { useCallback, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = window.location.hostname === 'artistic-tints-web.onrender.com'
  ? window.location.origin
  : configuredApiBaseUrl;

const instagramUrl = 'https://www.instagram.com/artistic_tints_2?fqnt=cGx2OWYwNG5yeW93';

const pages = {
  about: {
    eyebrow: 'A NOTE FROM OUR STUDIO',
    title: 'About Artistic Tints',
    lead: 'Artistic Tints brings together original art and handmade objects chosen to make everyday spaces feel personal, warm, and a little more you.',
    sections: [
      {
        heading: 'Original, not mass-produced',
        body: 'Every piece in the collection is selected for its own character. We keep batches small so the details, textures, and stories behind each item stay intact.',
      },
      {
        heading: 'Made to be lived with',
        body: 'From artworks and bookmarks to coasters, magnets, keychains, and lippan art, each piece is meant to be used, displayed, and enjoyed rather than tucked away.',
      },
      {
        heading: 'A simple way to discover',
        body: 'Browse by category, search by name, or use the sort control to find something that fits your space. Anyone can explore the catalog; an account is only needed to order.',
      },
    ],
  },
  contact: {
    eyebrow: 'WE WOULD LOVE TO HEAR FROM YOU',
    title: 'Contact',
    lead: 'Questions about a piece, an order, or delivery? Reach the Artistic Tints team using the details below.',
  },
  terms: {
    eyebrow: 'THE Basics',
    title: 'Terms of use',
    lead: 'These terms explain how this store works so you can browse and order with confidence.',
    sections: [
      {
        heading: 'Accounts',
        body: 'Browsing the catalog is open to everyone. Adding items to the cart, placing an order, and completing payment require a customer account.',
      },
      {
        heading: 'Orders and payment',
        body: 'Order totals are calculated by the store using the current catalog prices. Payments are processed through Razorpay, and an order is confirmed only after payment verification succeeds.',
      },
      {
        heading: 'Product information',
        body: 'We take care to describe and photograph each piece accurately. Handmade items may have small variations that are part of their character.',
      },
      {
        heading: 'Delivery and support',
        body: 'Order status is shown in My Orders. For help with an order, contact the store using the details on the Contact page.',
      },
    ],
  },
  privacy: {
    eyebrow: 'YOUR INFORMATION',
    title: 'Privacy policy',
    lead: 'We collect only the information needed to run your account, process orders, and keep the store secure.',
    sections: [
      {
        heading: 'What we collect',
        body: 'We store the username, email address, and password hash you provide when you register, along with your cart and order history.',
      },
      {
        heading: 'How we use it',
        body: 'Your details are used to sign you in, keep your cart and orders attached to your account, and respond to order-related questions.',
      },
      {
        heading: 'Payments',
        body: 'Card and payment details are handled by Razorpay. The store does not store full card numbers or payment credentials.',
      },
      {
        heading: 'Your choices',
        body: 'You can sign out at any time from the profile menu. For account or order questions, contact the store using the details on the Contact page.',
      },
    ],
  },
};

export default function InfoPage({ type }) {
  const [error, setError] = useState('');
  const [feedbackForm, setFeedbackForm] = useState({ name: '', email: '', message: '' });
  const [feedbackStatus, setFeedbackStatus] = useState('');
  const [feedbackError, setFeedbackError] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const page = pages[type] || pages.about;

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

  async function submitFeedback(event) {
    event.preventDefault();
    setFeedbackStatus('');
    setFeedbackError(false);
    setSubmittingFeedback(true);

    try {
      const response = await fetch(`${apiBaseUrl}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedbackForm),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFeedbackStatus(result.message || 'We could not save your feedback. Please try again.');
        setFeedbackError(true);
        return;
      }
      setFeedbackStatus('Thank you — your feedback has been saved.');
      setFeedbackForm({ name: '', email: '', message: '' });
    } catch {
      setFeedbackStatus('Unable to save your feedback. Check your connection and try again.');
      setFeedbackError(true);
    } finally {
      setSubmittingFeedback(false);
    }
  }

  return (
    <div className="customer-shop">
      <Header onLogout={logout} />
      <main className="info-page-main">
        <section className="info-page-card" aria-labelledby="info-title">
          <span className="shop-eyebrow">{page.eyebrow}</span>
          <h1 id="info-title">{page.title}</h1>
          <p className="info-lead">{page.lead}</p>
          {error && <div className="shop-alert" role="alert">{error}</div>}
          {type === 'contact' ? (
            <>
              <div className="info-contact">
                <a href="mailto:artistictints2@gmail.com">Email : artistictints2@gmail.com</a>
                <span>Location : Bengaluru, India</span>
                <a href={instagramUrl} rel="noopener noreferrer" target="_blank">Instagram: @artistic_tints_2</a>
              </div>
              <section className="contact-feedback" aria-labelledby="feedback-title">
                <h2 id="feedback-title">Feedback</h2>
                <p>Tell us what you liked or what we can improve. Your feedback is saved in the Artistic Tints admin workspace.</p>
                <form onSubmit={submitFeedback}>
                  <label htmlFor="feedback-name">
                    Your name
                    <input id="feedback-name" type="text" value={feedbackForm.name}
                      onChange={(event) => setFeedbackForm((current) => ({ ...current, name: event.target.value }))}
                      placeholder="Your name" required />
                  </label>
                  <label htmlFor="feedback-email">
                    Email address
                    <input id="feedback-email" type="email" value={feedbackForm.email}
                      onChange={(event) => setFeedbackForm((current) => ({ ...current, email: event.target.value }))}
                      placeholder="you@example.com" required />
                  </label>
                  <label htmlFor="feedback-message">
                    Your feedback
                    <textarea id="feedback-message" value={feedbackForm.message}
                      onChange={(event) => setFeedbackForm((current) => ({ ...current, message: event.target.value }))}
                      placeholder="Share your feedback here" rows="4" required />
                  </label>
                  <button type="submit" disabled={submittingFeedback}>
                    {submittingFeedback ? 'Saving…' : 'Send feedback'}
                  </button>
                </form>
                {feedbackStatus && (
                  <p className={`contact-feedback-status${feedbackError ? ' is-error' : ''}`}
                    role={feedbackError ? 'alert' : 'status'}>{feedbackStatus}</p>
                )}
              </section>
            </>
          ) : (
            <div className="info-sections">
              {page.sections.map((section) => (
                <div className="info-section" key={section.heading}>
                  <h2>{section.heading}</h2>
                  <p>{section.body}</p>
                </div>
              ))}
            </div>
          )}
          <a className="hero-note-link" href="/products">Browse all products <span aria-hidden="true">→</span></a>
        </section>
      </main>
      <Footer />
    </div>
  );
}
