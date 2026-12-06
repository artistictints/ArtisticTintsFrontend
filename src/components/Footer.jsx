const instagramUrl = 'https://www.instagram.com/artistic_tints_2?fqnt=cGx2OWYwNG5yeW93';

export default function Footer() {
  return (
    <footer className="shop-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <a className="footer-wordmark" href="/customerhome">Artistic Tints</a>
          <p>Art for the spaces and moments that feel like you.</p>
          <a className="footer-instagram" href={instagramUrl} rel="noopener noreferrer" target="_blank">
            Instagram: @artistic_tints_2
          </a>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          <span className="footer-label">Explore</span>
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
          <a href="/terms">Terms</a>
          <a href="/privacy">Privacy</a>
        </nav>
        <div className="footer-contact">
          <span className="footer-label">Contact</span>
          <a href="mailto:artistictints2@gmail.com">artistictints2@gmail.com</a>
          <span className="footer-location">Location : Bengaluru, India</span>
          <a className="footer-mini-link" href="/products">Browse the collection <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <div className="footer-base">
        <span>© {new Date().getFullYear()} Artistic Tints</span>
        <span>Original art &amp; handmade objects, Bengaluru</span>
      </div>
    </footer>
  );
}
