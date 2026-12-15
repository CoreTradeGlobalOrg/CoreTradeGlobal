'use client';

/**
 * CategoryLink
 *
 * Makes the category label on a card clickable.
 *
 * Most cards are a <Link> as a whole, and an <a> inside an <a> is invalid
 * HTML that React reports as a hydration error. Inside such a card pass
 * `nested`: the label renders as a span with role="link" that navigates
 * on click or Enter and keeps the click from reaching the card.
 * Ctrl/Cmd-click and middle-click open a new tab, as on a normal link.
 *
 * Without `nested` it is a plain next/link; the click still stops there so
 * cards with their own onClick navigation don't fire as well.
 *
 * Prefetch is off: a grid shows dozens of these, and the homepage holds
 * prefetching back until it has settled (see DeferredLink).
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function CategoryLink({ href, nested = false, className = '', children }) {
  const router = useRouter();
  const classes = `hover:underline underline-offset-2 ${className}`;

  if (!nested) {
    return (
      <Link href={href} prefetch={false} className={classes} onClick={(e) => e.stopPropagation()}>
        {children}
      </Link>
    );
  }

  const open = (e, newTab) => {
    e.preventDefault();
    e.stopPropagation();
    if (newTab) window.open(href, '_blank', 'noopener');
    else router.push(href);
  };

  return (
    <span
      role="link"
      tabIndex={0}
      className={`cursor-pointer ${classes}`}
      onClick={(e) => open(e, e.metaKey || e.ctrlKey)}
      onAuxClick={(e) => { if (e.button === 1) open(e, true); }}
      onKeyDown={(e) => { if (e.key === 'Enter') open(e, e.metaKey || e.ctrlKey); }}
    >
      {children}
    </span>
  );
}
