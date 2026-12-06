import { categoryPageHref, categoryPages } from '../utils/categoryPages.js';

export default function CategorySidebar({ currentSlug = null }) {
  return (
    <aside className="category-sidebar" aria-label="Shop by category">
      <span className="shop-eyebrow">SHOP BY CATEGORY</span>
      <nav className="category-sidebar-nav">
        <a
          href="/products"
          className={currentSlug ? '' : 'is-active'}
          aria-current={currentSlug ? undefined : 'page'}
        >
          All products
        </a>
        {categoryPages.map((page) => {
          const active = currentSlug === page.slug;
          return (
            <a
              href={categoryPageHref(page)}
              className={active ? 'is-active' : undefined}
              aria-current={active ? 'page' : undefined}
              key={page.slug}
            >
              {page.label}
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
