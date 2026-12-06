import { useEffect } from 'react';

export default function ScrollReveal() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supported = 'IntersectionObserver' in window;

    const observer = supported && !reduced
      ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px' })
      : null;

    function observe(node) {
      if (node.classList.contains('is-revealed')) return;
      if (!observer) {
        node.classList.add('is-revealed');
        return;
      }
      observer.observe(node);
    }

    function checkVisible() {
      document.querySelectorAll('[data-reveal]:not(.is-revealed)').forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.top < window.innerHeight - 24 && rect.bottom > 0) {
          node.classList.add('is-revealed');
          observer?.unobserve(node);
        }
      });
    }

    function observeWithin(root) {
      if (root.matches?.('[data-reveal]')) observe(root);
      root.querySelectorAll?.('[data-reveal]').forEach(observe);
    }

    document.querySelectorAll('[data-reveal]').forEach(observe);
    checkVisible();

    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === 1) observeWithin(node);
        });
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    const settle = window.setTimeout(checkVisible, 250);
    window.addEventListener('scroll', checkVisible, { passive: true });
    window.addEventListener('resize', checkVisible);

    return () => {
      observer?.disconnect();
      mutations.disconnect();
      window.clearTimeout(settle);
      window.removeEventListener('scroll', checkVisible);
      window.removeEventListener('resize', checkVisible);
    };
  }, []);

  return null;
}
