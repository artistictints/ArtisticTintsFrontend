import { useCallback, useEffect, useState } from 'react';
import { CART_CHANGED_EVENT } from '../api/cartEvents.js';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = window.location.hostname === 'artistic-tints-web.onrender.com'
  ? window.location.origin
  : configuredApiBaseUrl;

export default function useCartCount() {
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    const response = await fetch(`${apiBaseUrl}/api/cart/count`, { credentials: 'include' });
    if (!response.ok) {
      setCount(0);
      return;
    }
    const result = await response.json().catch(() => ({}));
    setCount(Number(result.count) || 0);
  }, []);

  useEffect(() => {
    const handleCartChange = () => refresh().catch(() => {});
    refresh().catch(() => {});
    window.addEventListener(CART_CHANGED_EVENT, handleCartChange);
    return () => window.removeEventListener(CART_CHANGED_EVENT, handleCartChange);
  }, [refresh]);

  return count;
}
