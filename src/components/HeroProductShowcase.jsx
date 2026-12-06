import { useEffect, useState } from 'react';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

function formatPrice(price) {
  const amount = Number(price);
  return `₹${Number.isFinite(amount) ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : price}`;
}

function imageSource(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${apiBaseUrl}${url}`;
}

function WhyArtisticTints() {
  return (
    <>
      <span className="shop-eyebrow">WHY ARTISTIC TINTS</span>
      <h2>Small things, made memorable.</h2>
      <ul className="hero-note-list">
        <li><span>01</span><div><strong>Original pieces</strong><small>Art with its own story.</small></div></li>
        <li><span>02</span><div><strong>Handmade details</strong><small>Made slowly, meant to be lived with.</small></div></li>
        <li><span>03</span><div><strong>Easy to discover</strong><small>Browse or search by name.</small></div></li>
      </ul>
    </>
  );
}

function BrowseLink() {
  return (
    <a className="hero-note-link" href="/products">Browse all products <span aria-hidden="true">→</span></a>
  );
}

function HeroNote() {
  return (
    <div className="hero-note">
      <WhyArtisticTints />
      <BrowseLink />
    </div>
  );
}

export default function HeroProductShowcase() {
  const [product, setProduct] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/api/products`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Catalog unavailable');
        return response.json();
      })
      .then((result) => {
        if (!active) return;
        const withImages = (result.products || [])
          .filter((item) => item.imageUrls?.length)
          .sort((a, b) => Number(b.id) - Number(a.id));
        setProduct(withImages[0] || null);
      })
      .catch(() => { if (active) setProduct(null); });

    return () => { active = false; };
  }, []);

  if (!product) return <HeroNote />;

  return (
    <div className="hero-note hero-product">
      <div className="hero-product-top">
        <span className="shop-eyebrow">FROM THE COLLECTION</span>
        <span className="hero-product-chip">FEATURED</span>
      </div>
      <div className="hero-product-feature">
        <div className="hero-product-image">
          <img src={imageSource(product.imageUrls[0])} alt={product.name} />
        </div>
        <div className="hero-product-copy">
          <strong>{product.name}</strong>
          <span>{product.categoryName}</span>
          <strong className="hero-product-price">{formatPrice(product.price)}</strong>
        </div>
      </div>
      <div className="hero-product-divider" />
      <WhyArtisticTints />
      <BrowseLink />
    </div>
  );
}
