import { useState } from 'react';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

export default function AdminCategoryManager({ categories, onChange }) {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function request(path, options = {}) {
    const response = await fetch(`${apiBaseUrl}${path}`, { ...options, credentials: 'include' });
    if (response.status === 401) {
      window.location.replace('/admin/login');
      throw new Error('Your admin session has expired. Please sign in again.');
    }
    const result = response.status === 204 ? null : await response.json().catch(() => ({}));
    if (response.status === 404) {
      throw new Error('The running backend does not have the admin category API yet. Restart it from the updated backend source, then reload this page.');
    }
    if (!response.ok) throw new Error(result?.message || result?.detail || 'The category request failed.');
    return result;
  }

  function edit(category) {
    setEditingId(category.id);
    setName(category.name);
    setError('');
    setNotice('');
  }

  function reset() {
    setEditingId(null);
    setName('');
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await request(editingId ? `/admin/categories/${editingId}` : '/admin/categories', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      await onChange();
      setNotice(editingId ? 'Category renamed.' : 'Category created.');
      reset();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(category) {
    if (!window.confirm(`Delete the “${category.name}” category? Its products will also be removed from the store.`)) return;
    setError('');
    setNotice('');
    try {
      await request(`/admin/categories/${category.id}`, { method: 'DELETE' });
      await onChange();
      setNotice('Category deleted.');
      if (editingId === category.id) reset();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section className="admin-category-manager" aria-labelledby="categories-title">
      <div className="admin-section-title"><div><span className="shop-eyebrow">ORGANIZE THE STORE</span><h2 id="categories-title">Categories</h2></div></div>
      {(error || notice) && <div className={`admin-feedback${error ? ' is-error' : ''}`} role={error ? 'alert' : 'status'}>{error || notice}</div>}
      <form className="admin-category-form" onSubmit={save}>
        <label htmlFor="category-name">{editingId ? 'Rename category' : 'New category'}</label>
        <div><input id="category-name" maxLength={100} required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Original Art" /><button disabled={saving} type="submit">{saving ? 'Saving…' : editingId ? 'Save name' : 'Add category'}</button>{editingId && <button className="admin-category-cancel" onClick={reset} type="button">Cancel</button>}</div>
      </form>
      {categories.length === 0 ? <p className="admin-category-empty">No categories yet.</p> :
        <ul className="admin-category-list">{categories.map((category) => <li key={category.id}><span>{category.name}</span><div><button type="button" onClick={() => edit(category)}>Rename</button><button className="delete-product-button" type="button" onClick={() => remove(category)}>Delete</button></div></li>)}</ul>}
    </section>
  );
}
