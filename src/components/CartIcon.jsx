export default function CartIcon({ count = 0 }) {
  return (
    <a className="shop-icon-button cart-button" href="/cart" aria-label={`Shopping bag, ${count} items`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
        <path d="M5 8h14l-1 13H6L5 8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
      <span key={count} className="cart-count" aria-live="polite">{count}</span>
    </a>
  );
}
