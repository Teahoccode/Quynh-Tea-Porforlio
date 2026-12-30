import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const PREFIX = '#/blog/';
/** Route of the password-locked space, `#/private` */
export const PRIVATE_PAGE = '/private';
const COVER = 'post-cover';

/** Slug of the open post, PRIVATE_PAGE, or null on the home page. */
const readSlug = () => {
  const { hash } = window.location;
  if (hash === `#${PRIVATE_PAGE}`) return PRIVATE_PAGE;
  return hash.startsWith(PREFIX) ? decodeURIComponent(hash.slice(PREFIX.length)) : null;
};

let navigated = false;
/** After the first page change, home content must be visible right away so it can be part of the transition. */
export const hasNavigated = () => navigated;

const jumpTo = (top: number) =>
  window.scrollTo({ top, left: 0, behavior: 'instant' as ScrollBehavior });

const onScreen = (el: Element) => {
  const box = el.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight;
};

/**
 * Hash routing (works on any static host) with a View Transition between pages.
 * The new page opens from the point that was clicked, and the clicked photo
 * grows into the post cover. Browsers without the API just switch pages.
 */
export function useHashRoute() {
  const [slug, setSlug] = useState<string | null>(readSlug);

  useEffect(() => {
    let current = readSlug();
    let homeScroll = 0;
    let click: { x: number; y: number; time: number; link: Element } | null = null;
    window.history.scrollRestoration = 'manual';

    const rememberClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link) return;
      const box = link.getBoundingClientRect();
      const byKeyboard = event.detail === 0;
      click = {
        x: byKeyboard ? box.left + box.width / 2 : event.clientX,
        y: byKeyboard ? box.top + box.height / 2 : event.clientY,
        time: performance.now(),
        link,
      };
    };

    const handleHash = () => {
      const next = readSlug();
      if (next === current) return;
      const previous = current;
      current = next;
      navigated = true;
      const source = click && performance.now() - click.time < 500 ? click : null;
      if (previous === null) homeScroll = window.scrollY;

      const update = () => {
        flushSync(() => setSlug(next));
        const section = next === null && source
          ? document.getElementById(window.location.hash.slice(1))
          : null;
        if (section) section.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
        else jumpTo(next === null ? homeScroll : 0);
        document.querySelector<HTMLElement>('[data-page-title]')?.focus({ preventScroll: true });
      };

      const doc = document as any;
      if (!doc.startViewTransition) {
        update();
        return;
      }

      const root = document.documentElement;
      root.style.setProperty('--from-x', `${source ? source.x : window.innerWidth / 2}px`);
      root.style.setProperty('--from-y', `${source ? source.y : window.innerHeight / 2}px`);

      const findCard = (id: string) => document.querySelector<HTMLElement>(`[data-cover="${CSS.escape(id)}"]`);
      const openCover = document.querySelector<HTMLElement>('.post-cover');
      if (openCover && (next !== null || !onScreen(openCover))) openCover.style.viewTransitionName = 'none';
      if (previous === null && next !== null) {
        const card = source?.link.querySelector<HTMLElement>('[data-cover]') || findCard(next);
        if (card && onScreen(card)) card.style.viewTransitionName = COVER;
      }

      let returnCard: HTMLElement | null = null;
      const transition = doc.startViewTransition(() => {
        update();
        if (next === null && previous !== null) {
          const card = findCard(previous);
          if (card && onScreen(card)) {
            returnCard = card;
            card.style.viewTransitionName = COVER;
          }
        }
      });
      // A skipped transition (fast repeat navigation) rejects `ready`; the page itself has still updated.
      transition.ready.catch(() => undefined);
      transition.finished.finally(() => {
        if (returnCard) returnCard.style.viewTransitionName = '';
      });
    };

    document.addEventListener('click', rememberClick, true);
    window.addEventListener('hashchange', handleHash);
    return () => {
      document.removeEventListener('click', rememberClick, true);
      window.removeEventListener('hashchange', handleHash);
    };
  }, []);

  return slug;
}
