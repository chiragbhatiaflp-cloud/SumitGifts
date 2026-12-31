'use client';

import { useEffect } from 'react';

export function TapGiftsEffect() {
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'OPTION'].includes(target.tagName)) {
        return;
      }

      const el = document.createElement('span');
      el.className = 'gifts-tap-burst';
      el.textContent = 'GIFTS';
      el.style.left = `${e.clientX}px`;
      el.style.top = `${e.clientY}px`;
      el.style.setProperty('--rot', `${Math.round(Math.random() * 16 - 8)}deg`);
      document.body.appendChild(el);

      window.setTimeout(() => el.remove(), 700);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return null;
}
