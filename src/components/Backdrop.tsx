import React, { useEffect, useState } from 'react';
import '../assets/styles/Backdrop.scss';

const scenes = ['dusk', 'ceil', 'ruby', 'blue', 'sand'];

/** Fixed colour field behind the page. It dissolves into a new scene as each [data-scene] section reaches mid-screen. */
function Backdrop({ page }: { page: string | null }) {
  const [scene, setScene] = useState('dusk');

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

  return (
    <div className="backdrop" aria-hidden="true">
      {scenes.map((name) => (
        <div key={name} className={`scene scene-${name}${name === scene ? ' is-on' : ''}`} />
      ))}
    </div>
  );
}

export default Backdrop;
