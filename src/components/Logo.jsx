import logoImage from '../assets/artistic-tints-logo.png';

export default function Logo({ compact = false }) {
  return (
    <a className={`shop-logo${compact ? ' shop-logo--compact' : ''}`} href="/customerhome" aria-label="Artistic Tints home">
      <img src={logoImage} alt="" />
      <span>
        <strong>Artistic Tints</strong>
        <small>Art &amp; handmade finds</small>
      </span>
    </a>
  );
}
