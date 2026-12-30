import React, { PropsWithChildren, useEffect, useRef, useState } from 'react';
import { hasNavigated } from '../hooks/useHashRoute';

interface Props {
  className?: string;
  delay?: number;
  /** Play even after a page change. Home sections skip it so they are ready for the page transition. */
  always?: boolean;
}

/** Content drifts into focus the first time it is scrolled to. */
function Reveal({ children, className = '', delay = 0, always = false }: PropsWithChildren<Props>) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(
    () => !('IntersectionObserver' in window) || (hasNavigated() && !always),
  );

  useEffect(() => {
    if (shown || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setShown(true);
    }, { rootMargin: '0px 0px -8% 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [shown]);

  return (
    <div ref={ref} className={`reveal${shown ? ' is-shown' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export default Reveal;
