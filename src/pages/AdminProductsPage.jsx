import { useCallback, useEffect, useState } from 'react';
import AdminHeader from '../components/AdminHeader.jsx';
import AdminCategoryManager from '../components/AdminCategoryManager.jsx';
import { ExportExcelForm, ImportProductsForm } from '../components/AdminToolsForms.jsx';
import { resetCardTilt, trackCardTilt } from '../utils/interactions.js';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

function publicImageUrl(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${apiBaseUrl}${url}`;
}

async function adminRequest(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, credentials: 'include' });
  if (response.status === 401) {
    window.location.replace('/admin/login');
    throw new Error('Your admin session has expired. Please sign in again.');
  }
  const result = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (response.status === 404) {
    throw new Error('The running backend does not have the admin category/product APIs yet. Restart it from the updated backend source, then reload this page.');
  }
  if (!response.ok) throw new Error(result?.message || result?.detail || 'The request failed. Please try again.');
  return result;
}

const emptyForm = { name: '', description: '', price: '', stock: '', categoryId: '', imageUrl: '' };

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadProducts = useCallback(async () => {
    const result = await adminRequest('/admin/products');
    setProducts(result);
  }, []);

  const loadCategories = useCallback(async () => {
    const result = await adminRequest('/admin/categories');
    setCategories(result);
    return result;
  }, []);

  const reloadAfterCategoryChange = useCallback(async () => {
    const [categoryList] = await Promise.all([loadCategories(), loadProducts()]);
    setForm((current) => {
      const stillAvailable = categoryList.some((category) => String(category.id) === current.categoryId);
      return { ...current, categoryId: stillAvailable ? current.categoryId : String(categoryList[0]?.id || '') };
    });
    return categoryList;
  }, [loadCategories, loadProducts]);

  useEffect(() => {
    Promise.all([loadCategories(), loadProducts()])
      .then(([categoryList]) => {
        setCategories(categoryList);
        setForm((current) => ({ ...current, categoryId: current.categoryId || String(categoryList[0]?.id || '') }));
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [loadCategories, loadProducts]);

  function startNewProduct() {
    setSelectedProduct(null);
    setImages([]);
    setError('');
    setNotice('');
    setForm({ ...emptyForm, categoryId: String(categories[0]?.id || '') });
    document.getElementById('product-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function editProduct(product) {
    setSelectedProduct(product);
    setImages([]);
    setError('');
    setNotice('');
    setForm({ name: product.name, description: product.description, price: String(product.price),
      stock: String(product.stock ?? ''), categoryId: String(product.categoryId || ''),
      imageUrl: publicImageUrl(product.imageUrls?.[0] || '') });
    document.getElementById('product-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function saveProduct(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const body = { ...form, price: Number(form.price), stock: Number(form.stock),
        categoryId: Number(form.categoryId), imageUrl: form.imageUrl.trim() };
      const saved = await adminRequest(selectedProduct ? `/admin/products/${selectedProduct.id}` : '/admin/products', {
        method: selectedProduct ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (images.length > 0) {
        const upload = new FormData();
        images.forEach((image) => upload.append('images', image));
        await adminRequest(`/admin/products/${saved.id}/images`, { method: 'POST', body: upload });
      }
      await loadProducts();
      setNotice(selectedProduct ? 'Product updated.' : 'Product created.');
      setSelectedProduct(null);
      setImages([]);
      setForm({ ...emptyForm, categoryId: String(categories[0]?.id || '') });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    setError('');
    setNotice('');
    try {
      await adminRequest(`/admin/products/${product.id}`, { method: 'DELETE' });
      if (selectedProduct?.id === product.id) startNewProduct();
      await loadProducts();
      setNotice('Product deleted.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteAllProducts() {
    if (!window.confirm('Are you sure you want to delete all products? Every product will be removed from the store and from all carts. This cannot be undone from the dashboard.')) return;
    setDeletingAll(true);
    setError('');
    setNotice('');
    try {
      const result = await adminRequest('/admin/products', { method: 'DELETE' });
      startNewProduct();
      await loadProducts();
      setNotice(`${result?.deleted ?? 0} product(s) deleted.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDeletingAll(false);
    }
  }

  return (
    <main className="admin-products-page">
      <AdminHeader />
      <div className="admin-products-content">
        <div className="admin-page-heading">
          <div><span className="shop-eyebrow">ARTISTIC TINTS · ADMIN</span><h1>Product studio</h1><p>Add pieces, manage photos, categories, and bulk data — all in one place.</p></div>
          <div className="admin-header-actions">
            <button className="admin-delete-all" disabled={deletingAll || products.length === 0} onClick={deleteAllProducts} type="button">{deletingAll ? 'Deleting…' : 'Delete all products'}</button>
            <button className="admin-new-product" onClick={startNewProduct} type="button">＋ Add product</button>
          </div>
        </div>
        {(error || notice) && <div className={`admin-feedback${error ? ' is-error' : ''}`} role={error ? 'alert' : 'status'}>{error || notice}</div>}

        <AdminCategoryManager categories={categories} onChange={reloadAfterCategoryChange} />

        <section className="admin-tool-wrap" id="product-data-tools">
          <div className="admin-section-title"><div><span className="shop-eyebrow">BULK DATA TOOLS</span><h2>Import &amp; export</h2></div></div>
          <div className="admin-tool-grid">
            <article className="admin-tool-card">
              <h3>Import products</h3>
              <p>Download the template, fill in the Products sheet, and upload the completed file.</p>
              <ImportProductsForm
                onError={(message) => { setNotice(''); setError(message); }}
                onSuccess={(message) => { setError(''); setNotice(message); loadProducts(); }}
              />
            </article>
            <article className="admin-tool-card">
              <h3>Export data</h3>
              <p>Download every store record as an Excel workbook. Passwords and tokens are never included.</p>
              <ExportExcelForm
                onError={(message) => { setNotice(''); setError(message); }}
                onSuccess={(message) => { setError(''); setNotice(message); }}
              />
            </article>
          </div>
        </section>

        <section className="admin-product-editor" id="product-editor">
          <div className="admin-section-title"><div><span className="shop-eyebrow">PRODUCT DETAILS</span><h2>{selectedProduct ? 'Edit product' : 'Add a product'}</h2></div>{selectedProduct && <button className="admin-text-button" onClick={startNewProduct} type="button">Cancel edit</button>}</div>
          <form className="admin-product-form" onSubmit={saveProduct}>
            <label>Product name<input required maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Coastal Evening" /></label>
            <label>Description<textarea required maxLength={500} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="A short description of this piece" rows={3} /></label>
            <div className="admin-form-row">
              <label>Price (₹)<input required min="0" step="0.01" type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label>
              <label>Stock<input required min="0" step="1" type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></label>
              <label>Category<select required value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="" disabled>Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            </div>
            <label>Image link<input required maxLength={2048} type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="https://example.com/artwork.jpg" /><small>Public http:// or https:// link that customers can open.</small></label>
            <label className="admin-file-input">Additional product images<input accept="image/jpeg,image/png,image/webp,image/gif" multiple type="file" onChange={(event) => setImages(Array.from(event.target.files || []))} /><small>JPEG, PNG, WebP or GIF · up to 5 MB each. {images.length ? `${images.length} selected.` : 'Optional uploads.'}</small></label>
            {selectedProduct?.imageUrls?.length > 0 && <div className="admin-existing-images"><span>Current images</span>{selectedProduct.imageUrls.map((url) => <img key={url} src={url.startsWith('http') ? url : `${apiBaseUrl}${url}`} alt="Current product" />)}</div>}
            <button className="admin-save-button" disabled={saving || categories.length === 0} type="submit">{saving ? 'Saving…' : selectedProduct ? 'Save changes' : 'Create product'}</button>
          </form>
        </section>

        <section className="admin-inventory" data-reveal>
          <div className="admin-section-title"><div><span className="shop-eyebrow">YOUR CATALOG</span><h2>Products <span>{products.length}</span></h2></div></div>
          {loading ? <div className="catalog-state"><span className="shop-spinner" />Loading products…</div> : products.length === 0 ? <div className="catalog-state">No products yet. Add your first piece above.</div> :
            <div className="admin-inventory-grid">{products.map((product) => <article className="admin-inventory-card" key={product.id}
              onPointerLeave={resetCardTilt} onPointerMove={trackCardTilt}>
              <div className="admin-inventory-image">{product.imageUrls?.[0] ? <img src={product.imageUrls[0].startsWith('http') ? product.imageUrls[0] : `${apiBaseUrl}${product.imageUrls[0]}`} alt={product.name} /> : <span>AT</span>}</div>
              <div className="admin-inventory-info"><span>{product.categoryName}</span><h3>{product.name}</h3><p>₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })} · Stock {product.stock}</p><div><button type="button" onClick={() => editProduct(product)}>Edit</button><button className="delete-product-button" type="button" onClick={() => deleteProduct(product)}>Delete</button></div></div>
            </article>)}</div>}
        </section>
      </div>
    </main>
  );
}
