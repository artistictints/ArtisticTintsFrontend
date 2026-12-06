export const CART_CHANGED_EVENT = 'artistic-tints:cart-changed';

export function notifyCartChanged() {
  window.dispatchEvent(new Event(CART_CHANGED_EVENT));
}
