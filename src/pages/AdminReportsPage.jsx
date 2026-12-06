import { useEffect, useState } from 'react';
import AdminHeader from '../components/AdminHeader.jsx';
import { adminRequest } from '../api/adminApi.js';
import useAnimatedNumber from '../hooks/useAnimatedNumber.js';

const periods = [
  { id: 'daily', label: 'Daily Business' },
  { id: 'monthly', label: 'Monthly Business' },
  { id: 'yearly', label: 'Yearly Business' },
  { id: 'overall', label: 'Overall Business' },
];

const chartColors = ['#29335c', '#4f83cc', '#2478B7', '#596d9e', '#40517f', '#d9f0ff'];

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatRevenue(value) {
  const amount = Number(value);
  return new Intl.NumberFormat('en-IN', {
    currency: 'INR',
    maximumFractionDigits: 2,
    style: 'currency',
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatShortRevenue(value) {
  const amount = Number(value) || 0;
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${amount.toFixed(0)}`;
}

function periodLabel(period, filters) {
  if (period === 'daily') return filters.date;
  if (period === 'monthly') return filters.month;
  if (period === 'yearly') return filters.year;
  return 'All time';
}

function RevenueDonut({ rows, total }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="admin-chart-card">
      <h3>Revenue share</h3>
      <svg className="admin-donut" viewBox="0 0 140 140" role="img" aria-label="Revenue share by category">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#eef4fb" strokeWidth="18" />
        {rows.map((row, index) => {
          const value = Math.max(0, Number(row.totalRevenue) || 0);
          const dash = total > 0 ? (value / total) * circumference : 0;
          const segment = (
            <circle
              key={`${row.category}-${index}`}
              className="admin-donut-segment"
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={chartColors[index % chartColors.length]}
              strokeWidth="18"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            >
              <title>{`${row.category}: ${formatRevenue(value)}`}</title>
            </circle>
          );
          offset += dash;
          return segment;
        })}
        <text className="admin-donut-total" x="70" y="68" textAnchor="middle">{formatShortRevenue(total)}</text>
        <text className="admin-donut-caption" x="70" y="86" textAnchor="middle">TOTAL</text>
      </svg>
      <ul className="admin-chart-legend">
        {rows.map((row, index) => (
          <li key={`${row.category}-legend-${index}`}>
            <span style={{ backgroundColor: chartColors[index % chartColors.length] }} aria-hidden="true" />
            {row.category}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RevenueBars({ rows, total }) {
  const max = Math.max(...rows.map((row) => Math.max(0, Number(row.totalRevenue) || 0)), 1);
  return (
    <div className="admin-chart-card">
      <h3>Revenue by category</h3>
      <div className="admin-bar-chart">
        {rows.map((row, index) => {
          const value = Math.max(0, Number(row.totalRevenue) || 0);
          const share = total > 0 ? (value / total) * 100 : 0;
          return (
            <div className="admin-bar-row" key={`${row.category}-bar-${index}`}>
              <span className="admin-bar-label">{row.category}</span>
              <span
                aria-label={`${row.category}: ${formatRevenue(value)}, ${share.toFixed(1)} percent`}
                className="admin-bar-track"
                data-tooltip={`${row.category} · ${formatRevenue(value)} (${share.toFixed(1)}%)`}
                tabIndex={0}
                title={`${row.category}: ${formatRevenue(value)} (${share.toFixed(1)}%)`}
              >
                <span
                  className="admin-bar-fill"
                  style={{ width: `${(value / max) * 100}%`, backgroundColor: chartColors[index % chartColors.length] }}
                />
              </span>
              <span className="admin-bar-value">{formatRevenue(value)}</span>
              <span className="admin-bar-share">{share.toFixed(1)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReportResults({ report, label, loading }) {
  const rows = Array.isArray(report?.categories) ? report.categories : [];
  const total = Number(report?.totalRevenue) || 0;
  const itemsSold = rows.reduce((sum, row) => sum + Number(row.itemsSold || 0), 0);
  const animatedTotal = useAnimatedNumber(total);
  const animatedItems = useAnimatedNumber(itemsSold);
  const animatedCategories = useAnimatedNumber(rows.length);

  if (loading) {
    return <div className="admin-report-state" role="status"><span className="shop-spinner" aria-hidden="true" />Generating report…</div>;
  }
  if (!report) {
    return <div className="admin-report-state">Choose your filters and generate a report to see the charts.</div>;
  }
  if (rows.length === 0) {
    return <div className="admin-report-state admin-report-state--empty">No sales in this period</div>;
  }

  return (
    <div className="admin-report-results">
      <div className="admin-report-stat-grid">
        <div><span>Total revenue</span><strong>{formatRevenue(animatedTotal)}</strong></div>
        <div><span>Items sold</span><strong>{Math.round(animatedItems).toLocaleString('en-IN')}</strong></div>
        <div><span>Categories</span><strong>{Math.round(animatedCategories)}</strong></div>
        <div><span>Period</span><strong>{label}</strong></div>
      </div>

      <div className="admin-chart-grid">
        <RevenueBars rows={rows} total={total} />
        <RevenueDonut rows={rows} total={total} />
      </div>

      <section className="admin-report-table-card" data-reveal>
        <div className="admin-report-table-heading">
          <div>
            <span className="shop-eyebrow">CATEGORY BREAKDOWN</span>
            <h3>Sales by category</h3>
          </div>
          <span className="admin-report-table-count">
            {rows.length} {rows.length === 1 ? 'category' : 'categories'}
          </span>
        </div>
        <div className="admin-report-table-wrap">
          <table className="admin-report-table">
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Items sold</th>
                <th scope="col">Revenue</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const value = Math.max(0, Number(row.totalRevenue) || 0);
                const share = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={`${row.category}-table-${index}`}>
                    <td>
                      <span className="admin-report-category">
                        <span style={{ backgroundColor: chartColors[index % chartColors.length] }} aria-hidden="true" />
                        {row.category}
                      </span>
                    </td>
                    <td>{row.itemsSold}</td>
                    <td>{formatRevenue(value)}</td>
                    <td><span className="admin-report-share">{share}%</span></td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <th>{itemsSold}</th>
                <th>{formatRevenue(total)}</th>
                <th>100.0%</th>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('overall');
  const [filters, setFilters] = useState({
    date: formatDate(new Date()),
    month: formatDate(new Date()).slice(0, 7),
    year: String(new Date().getFullYear()),
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');

  async function generate(nextPeriod = period) {
    setLoading(true);
    setError('');
    try {
      const query = nextPeriod === 'daily' ? `?date=${filters.date}`
        : nextPeriod === 'monthly' ? `?month=${Number(filters.month.slice(5))}&year=${filters.month.slice(0, 4)}`
          : nextPeriod === 'yearly' ? `?year=${filters.year}` : '';
      const result = await adminRequest(`/admin/reports/${nextPeriod}${query}`, {
        notFoundMessage: 'The report API is not available in the running backend yet.',
      });
      setReport(result);
      setUpdatedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    } catch (requestError) {
      setReport(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    generate('overall');
  }, []);

  function changePeriod(nextPeriod) {
    setPeriod(nextPeriod);
    setReport(null);
    setUpdatedAt('');
    generate(nextPeriod);
  }

  return (
    <main className="admin-reports-page">
      <AdminHeader />

      <div className="admin-products-content">
        <div className="admin-page-heading">
          <div>
            <span className="shop-eyebrow">ARTISTIC TINTS · ADMIN</span>
            <h1>Business reports</h1>
            <p>Sales performance across a chosen day, month, year, or all time.</p>
          </div>
        </div>

        <div className="admin-report-tabs" role="tablist" aria-label="Business report period">
          {periods.map((item) => (
            <button
              aria-selected={period === item.id}
              className={period === item.id ? 'is-active' : ''}
              key={item.id}
              onClick={() => changePeriod(item.id)}
              role="tab"
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>

        {period === 'overall' ? (
          <div className="admin-report-controls">
            <p>All successful orders in the store, grouped by category.</p>
            <button disabled={loading} onClick={() => generate('overall')} type="button">Refresh report</button>
          </div>
        ) : (
          <form className="admin-report-controls" onSubmit={(event) => { event.preventDefault(); generate(period); }}>
            {period === 'daily' && (
              <label>Report date
                <input onChange={(event) => setFilters({ ...filters, date: event.target.value })} required type="date" value={filters.date} />
              </label>
            )}
            {period === 'monthly' && (
              <label>Report month
                <input onChange={(event) => setFilters({ ...filters, month: event.target.value })} required type="month" value={filters.month} />
              </label>
            )}
            {period === 'yearly' && (
              <label>Report year
                <input max="2100" min="2000" onChange={(event) => setFilters({ ...filters, year: event.target.value })} required step="1" type="number" value={filters.year} />
              </label>
            )}
            <button disabled={loading} type="submit">{loading ? 'Generating…' : 'Generate report'}</button>
          </form>
        )}

        {error && <div className="admin-feedback is-error" role="alert">{error}</div>}
        {updatedAt && !error && <p className="admin-report-updated">Updated at {updatedAt}</p>}

        <ReportResults label={periodLabel(period, filters)} loading={loading} report={report} />
      </div>
    </main>
  );
}
