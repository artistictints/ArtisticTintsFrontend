import AdminHeader from '../components/AdminHeader.jsx';

const overview = [
  {
    number: '01',
    title: 'Catalog',
    description: 'Products, categories, images, and bulk import/export tools are together on the Products page.',
  },
  {
    number: '02',
    title: 'People',
    description: 'Find customer accounts and manage usernames, email addresses, and roles on the Users page.',
  },
  {
    number: '03',
    title: 'Insights',
    description: 'Daily, monthly, yearly, and overall sales reports with charts are on the Reports page.',
  },
  {
    number: '04',
    title: 'Feedback',
    description: 'Customer feedback from the Contact page is saved in the admin workspace.',
    href: '/admin/feedback',
  },
];

export default function AdminDashboardPage() {
  return (
    <main className="admin-dashboard-page">
      <AdminHeader />
      <div className="admin-dashboard-shell">
        <section className="admin-hero spotlight">
          <div className="admin-hero-grid" aria-hidden="true" />
          <div className="admin-hero-mark" aria-hidden="true">AT</div>
          <div className="admin-hero-content">
            <span className="admin-hero-eyebrow">ARTISTIC TINTS · ADMINISTRATION</span>
            <h1>Welcome back.</h1>
            <p>Your store workspace is ready. Use the menu above to look after the catalog, your customers, and the numbers behind the business.</p>
            <div className="admin-hero-rule" aria-hidden="true" />
          </div>
        </section>

        <section className="admin-overview" aria-label="Workspace overview" data-reveal>
          <div className="admin-overview-heading">
            <span className="shop-eyebrow">WORKSPACE OVERVIEW</span>
            <h2>Everything in its place.</h2>
          </div>
          <ol className="admin-overview-list">
            {overview.map((item) => (
              <li key={item.number}>
                <span className="admin-overview-number" aria-hidden="true">{item.number}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  {item.href && <a className="admin-overview-link" href={item.href}>Open feedback <span aria-hidden="true">→</span></a>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p className="admin-dashboard-note">Artistic Tints · Store administration</p>
      </div>
    </main>
  );
}
