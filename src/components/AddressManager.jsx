import { useState } from 'react';
import { shopRequest } from '../api/shopApi.js';
import { shippingChargeFor } from '../utils/delivery.js';

const emptyForm = {
  label: 'HOME',
  recipientName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
};

function labelText(label) {
  const value = String(label || 'HOME').toLowerCase();
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatPrice(value) {
  const amount = Number(value);
  return `₹${Number.isFinite(amount) ? amount.toFixed(2) : '0.00'}`;
}

export default function AddressManager({
  addresses = [],
  selectedId = null,
  onSelect,
  onChanged,
  showSelection = false,
}) {
  const [formVisible, setFormVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  }

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setFormVisible(true);
    setError('');
  }

  function startEdit(address) {
    setEditingId(address.id);
    setForm({
      label: address.label || 'HOME',
      recipientName: address.recipientName || '',
      phone: address.phone || '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      pincode: address.pincode || '',
    });
    setFormVisible(true);
    setError('');
  }

  function cancelForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFormVisible(false);
    setError('');
  }

  async function saveAddress(event) {
    event.preventDefault();
    if (!/^\d{6}$/.test(form.pincode) || !/^[1-9]/.test(form.pincode)) {
      setError('Enter a valid 6-digit Indian PIN code.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const saved = await shopRequest(
        editingId ? `/api/addresses/${editingId}` : '/api/addresses',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        },
      );
      if (onChanged) await onChanged(saved.id);
      cancelForm();
    } catch (requestError) {
      if (requestError.message !== 'Please sign in to continue.') {
        setError(requestError.message || 'Could not save this address.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteAddress(address) {
    if (!window.confirm(`Delete your ${labelText(address.label)} address?`)) return;
    setDeletingId(address.id);
    setError('');
    try {
      await shopRequest(`/api/addresses/${address.id}`, { method: 'DELETE' });
      if (onChanged) await onChanged();
      if (editingId === address.id) cancelForm();
    } catch (requestError) {
      if (requestError.message !== 'Please sign in to continue.') {
        setError(requestError.message || 'Could not delete this address.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="address-manager" aria-label="Delivery addresses">
      {!formVisible && (
        <div className="address-manager-head">
          <p>Save Home, Work, or Office addresses so checkout is quick next time.</p>
          <button className="address-add-trigger" type="button" onClick={startAdd}>
            + Add address
          </button>
        </div>
      )}

      {error && <div className="shop-alert address-alert" role="alert">{error}</div>}

      {addresses.length === 0 && !formVisible ? (
        <div className="address-empty">No saved addresses yet. Add one to continue.</div>
      ) : (
        <div className="address-grid">
          {addresses.map((address) => {
            const selected = Number(selectedId) === Number(address.id);
            return (
              <article className={`address-card${selected ? ' is-selected' : ''}`} key={address.id}>
                {showSelection && (
                  <input
                    aria-label={`Deliver to ${labelText(address.label)}`}
                    checked={selected}
                    className="address-radio"
                    name="deliveryAddress"
                    onChange={() => onSelect?.(address.id)}
                    type="radio"
                  />
                )}
                <div
                  className="address-card-main"
                  onClick={() => { if (showSelection) onSelect?.(address.id); }}
                >
                  <div className="address-card-top">
                    <span className="address-label-chip">{labelText(address.label)}</span>
                    <span className="address-shipping">
                      Shipping {formatPrice(address.shippingCharge ?? shippingChargeFor(address.pincode))}
                    </span>
                  </div>
                  <strong>{address.recipientName}</strong>
                  <span>{address.phone}</span>
                  <p>
                    {[address.addressLine1, address.addressLine2,
                      `${address.city}, ${address.state} - ${address.pincode}`,
                      address.country || 'India'].filter(Boolean).join(', ')}
                  </p>
                </div>
                <div className="address-card-actions">
                  <button type="button" onClick={() => startEdit(address)}>Edit</button>
                  <button
                    disabled={deletingId === address.id}
                    type="button"
                    onClick={() => deleteAddress(address)}
                  >
                    {deletingId === address.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {formVisible && (
        <form className="address-form" onSubmit={saveAddress}>
          <div className="address-form-head">
            <h3>{editingId ? 'Edit address' : 'Add a delivery address'}</h3>
            <p>Country: India · Shipping is calculated from your PIN code.</p>
          </div>
          <div className="address-form-grid">
            <label>
              <span>Address label</span>
              <select name="label" onChange={updateField} value={form.label}>
                <option value="HOME">Home</option>
                <option value="WORK">Work</option>
                <option value="OFFICE">Office</option>
              </select>
            </label>
            <label>
              <span>Recipient name</span>
              <input autoComplete="name" name="recipientName" onChange={updateField}
                placeholder="Full name" required value={form.recipientName} />
            </label>
            <label>
              <span>Phone number</span>
              <input autoComplete="tel" name="phone" onChange={updateField}
                placeholder="10-digit mobile number" required value={form.phone} />
            </label>
            <label>
              <span>PIN code</span>
              <input inputMode="numeric" name="pincode" onChange={updateField}
                maxLength={6} pattern="[1-9][0-9]{5}" placeholder="560001" required value={form.pincode} />
            </label>
            <label className="address-form-wide">
              <span>Address line 1</span>
              <input autoComplete="address-line1" name="addressLine1" onChange={updateField}
                placeholder="House / flat / street" required value={form.addressLine1} />
            </label>
            <label className="address-form-wide">
              <span>Address line 2 <small>(optional)</small></span>
              <input autoComplete="address-line2" name="addressLine2" onChange={updateField}
                placeholder="Landmark, area" value={form.addressLine2} />
            </label>
            <label>
              <span>City</span>
              <input autoComplete="address-level2" name="city" onChange={updateField}
                placeholder="City" required value={form.city} />
            </label>
            <label>
              <span>State</span>
              <input autoComplete="address-level1" name="state" onChange={updateField}
                placeholder="State" required value={form.state} />
            </label>
          </div>
          <div className="address-form-actions">
            <button className="address-save-button" disabled={saving} type="submit">
              {saving ? 'Saving…' : (editingId ? 'Save changes' : 'Save address')}
            </button>
            <button className="address-cancel-button" disabled={saving} type="button" onClick={cancelForm}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
