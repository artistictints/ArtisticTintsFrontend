export function addWorkingDays(date, count) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let added = 0;
  while (added < count) {
    result.setDate(result.getDate() + 1);
    if (result.getDay() !== 0 && result.getDay() !== 6) added += 1;
  }
  return result;
}

export function deliveryWindow() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return {
    earliest: addWorkingDays(today, 10),
    latest: addWorkingDays(today, 15),
  };
}

export function formatDeliveryDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function shippingChargeFor(pincode) {
  if (!/^\d{6}$/.test(String(pincode || ''))) return 0;
  const firstDigit = String(pincode)[0];
  return firstDigit >= '1' && firstDigit <= '5' ? 60 : 100;
}
