import { useCallback, useEffect, useState } from 'react';
import { CART_CHANGED_EVENT } from '../api/cartEvents.js';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? configuredApiBaseUrl
  : window.location.origin;

export default function useCartCount() {
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    const response = await fetch(`${apiBaseUrl}/api/cart/count`, { credentials: 'include', cache: 'no-store' });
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
