const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia(reducedMotionQuery).matches;
}

function pointerPosition(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
  return { x, y };
}

export function trackCardTilt(event) {
  if (prefersReducedMotion()) return;
  const element = event.currentTarget;
  const { x, y } = pointerPosition(event);
  const horizontal = x - 0.5;
  const vertical = y - 0.5;
  element.style.setProperty('--tilt-x', `${(-vertical * 8).toFixed(2)}deg`);
  element.style.setProperty('--tilt-y', `${(horizontal * 8).toFixed(2)}deg`);
  element.classList.add('is-tilting');
}

export function resetCardTilt(event) {
  const element = event.currentTarget;
  element.classList.remove('is-tilting');
  element.style.setProperty('--tilt-x', '0deg');
  element.style.setProperty('--tilt-y', '0deg');
}
