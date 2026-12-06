import { useState } from 'react';
import { adminDownload, adminRequest } from '../api/adminApi.js';

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function UserDetails({ user }) {
  if (!user) return null;
  return (
    <div className="admin-user-results">
      <h3>Account details</h3>
      <dl className="admin-report-summary">
        <div><dt>Username</dt><dd>{user.username}</dd></div>
        <div><dt>Email</dt><dd>{user.email}</dd></div>
        <div><dt>Role</dt><dd>{user.role}</dd></div>
        <div><dt>Created</dt><dd>{formatTimestamp(user.createdAt)}</dd></div>
      </dl>
    </div>
  );
}

export function ViewUserDetailsForm({ onSuccess, onError }) {
  const [userId, setUserId] = useState('');
  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await adminRequest(`/admin/users/${userId}`, {
        notFoundMessage: 'User not found',
      });
      setUser(result);
      onSuccess('User details loaded.');
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-modal-form" onSubmit={submit}>
      <label>User ID
        <input min="1" onChange={(event) => setUserId(event.target.value)} placeholder="e.g. 12" required step="1" type="number" value={userId} />
      </label>
      <button className="admin-save-button" disabled={saving || !userId} type="submit">
        {saving ? 'Loading…' : 'View details'}
      </button>
      <UserDetails user={user} />
    </form>
  );
}

export function ModifyUserForm({ onSuccess, onError }) {
  const [form, setForm] = useState({ userId: '', username: '', email: '', role: 'CUSTOMER' });
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function loadUser() {
    setLoading(true);
    try {
      const result = await adminRequest(`/admin/users/${form.userId}`, {
        notFoundMessage: 'User not found',
      });
      setUser(result);
      setForm({ userId: form.userId, username: result.username, email: result.email, role: result.role });
      onSuccess('User details loaded. Update the fields below and save.');
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await adminRequest(`/admin/users/${form.userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.trim(),
          email: form.email.trim(),
          role: form.role,
        }),
        notFoundMessage: 'User not found',
      });
      setUser(result);
      onSuccess(`Account “${result.username}” was updated.`);
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-modal-form" onSubmit={submit}>
      <label>User ID
        <input min="1" onChange={(event) => setForm({ ...form, userId: event.target.value })} placeholder="e.g. 12" required step="1" type="number" value={form.userId} />
      </label>
      <button className="admin-save-button" disabled={loading || !form.userId} onClick={loadUser} type="button">
        {loading ? 'Loading…' : 'Load current details'}
      </button>
      <label>Username
        <input maxLength={100} onChange={(event) => setForm({ ...form, username: event.target.value })} required value={form.username} />
      </label>
      <label>Email
        <input maxLength={254} onChange={(event) => setForm({ ...form, email: event.target.value })} required type="email" value={form.email} />
      </label>
      <label>Role
        <select onChange={(event) => setForm({ ...form, role: event.target.value })} value={form.role}>
          <option value="CUSTOMER">CUSTOMER</option>
          <option value="ADMIN">ADMIN</option>
        </select>
      </label>
      <p className="admin-modal-hint">All three details are saved together. Load first to avoid overwriting unknown values.</p>
      <button className="admin-save-button" disabled={saving || !form.userId} type="submit">
        {saving ? 'Saving…' : 'Save changes'}
      </button>
      <UserDetails user={user} />
    </form>
  );
}

export function ExportExcelForm({ onSuccess, onError }) {
  const [downloading, setDownloading] = useState(false);

  async function download(event) {
    event.preventDefault();
    setDownloading(true);
    try {
      const filename = await adminDownload(
        '/admin/data/export',
        `artistic-tints-data-${formatDate(new Date())}.xlsx`,
      );
      onSuccess(`Downloaded ${filename}.`);
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <form className="admin-modal-form" onSubmit={download}>
      <p className="admin-modal-hint">
        The workbook includes users, categories, products, product images, cart items, orders, and order items.
        Password hashes and login tokens are never included.
      </p>
      <button className="admin-save-button" disabled={downloading} type="submit">
        {downloading ? 'Preparing workbook…' : 'Download Excel file'}
      </button>
    </form>
  );
}

export function ImportProductsForm({ onSuccess, onError }) {
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);

  async function downloadTemplate() {
    setDownloadingTemplate(true);
    try {
      const filename = await adminDownload('/admin/products/import/template', 'product-import-template.xlsx');
      onSuccess(`Downloaded ${filename}. Fill in the Products sheet, then upload it here.`);
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setDownloadingTemplate(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!file) {
      onError('Choose an Excel file first.');
      return;
    }
    setImporting(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const result = await adminRequest('/admin/products/import', { method: 'POST', body });
      setFile(null);
      event.target.reset();
      onSuccess(`${result?.imported ?? 0} product(s) imported.`);
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <form className="admin-modal-form" onSubmit={submit}>
      <p className="admin-modal-hint">
        Columns: Name, Description, Price, Stock, Category, Image URL. The category must already exist and each image
        link must be a public http:// or https:// URL.
      </p>
      <button className="admin-save-button" disabled={downloadingTemplate} onClick={downloadTemplate} type="button">
        {downloadingTemplate ? 'Preparing template…' : 'Download template'}
      </button>
      <label>Excel file
        <input
          accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
          type="file"
        />
      </label>
      <button className="admin-save-button" disabled={importing} type="submit">
        {importing ? 'Importing…' : 'Import products'}
      </button>
    </form>
  );
}
