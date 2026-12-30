import React, { useEffect, useRef, useState } from 'react';
import { prefersStill } from '../lib/motion';
import '../assets/styles/Backdrop.scss';

const scenes = ['dusk', 'ceil', 'ruby', 'blue', 'sand'];

/** Fixed colour field behind the page. It dissolves into a new scene as each [data-scene] section reaches mid-screen. */
function Backdrop({ page }: { page: string | null }) {
  const [scene, setScene] = useState('dusk');
  const field = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) setScene((entry.target as HTMLElement).dataset.scene || 'dusk');
      }),
      { rootMargin: '-50% 0px -49% 0px' },
    );
    document.querySelectorAll('[data-scene]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [page]);

  // On the home page the colours lean toward the mouse. How far they lean is set in Backdrop.scss.
  useEffect(() => {
    const element = field.current;
    if (page !== null || !element) return;
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || prefersStill()) return;
      element.classList.add('is-following');
      element.style.setProperty('--px', (event.clientX / window.innerWidth - 0.5).toFixed(3));
      element.style.setProperty('--py', (event.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    const rest = () => {
      element.classList.remove('is-following');
      element.style.removeProperty('--px');
      element.style.removeProperty('--py');
    };
    window.addEventListener('pointermove', follow, { passive: true });
    document.documentElement.addEventListener('pointerleave', rest);
    return () => {
      window.removeEventListener('pointermove', follow);
      document.documentElement.removeEventListener('pointerleave', rest);
      rest();
    };
  }, [page]);

  return (
    <div ref={field} className="backdrop" aria-hidden="true">
      {scenes.map((name) => (
        <div key={name} className={`scene scene-${name}${name === scene ? ' is-on' : ''}`} />
      ))}
      <div className="pointer-glow" />
    </div>
  );
}

export default Backdrop;
