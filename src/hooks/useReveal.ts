import { useEffect, useRef, useState } from 'react';

export function useReveal(threshold = 0.02) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(true);
      return;
    }

    // Immediately reveal if already scrolled into or past viewport (e.g. reload mid-page)
    const checkNow = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.05) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (checkNow()) return;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) || checkNow()) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px 40px 0px' }
    );

    const onScroll = () => {
      if (checkNow()) {
        obs.disconnect();
        window.removeEventListener('scroll', onScroll);
      }
    };

    obs.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      obs.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [threshold]);

  return { ref, visible };
}
