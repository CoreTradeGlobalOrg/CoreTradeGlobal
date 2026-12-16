/**
 * ListingPagination
 *
 * Numbered page links under a listing grid (/products, a category). The
 * grid itself scrolls on forever for visitors; these plain <a href> links
 * are how Googlebot, which does not scroll, reaches every product.
 * Styles: .listing-pagination in globals.css (the unlayered `a` rule
 * there overrides Tailwind colour utilities on links).
 */

import Link from 'next/link';

// Up to this many pages every number is listed, so a crawler reaches any
// page in one hop from page 1.
const LIST_ALL_UP_TO = 20;

function pageHref(basePath, params, page) {
    const query = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
        if (value) query.set(key, value);
    });
    if (page > 1) query.set('page', String(page));
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
}

function pageItems(page, totalPages) {
    if (totalPages <= LIST_ALL_UP_TO) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const from = Math.max(2, page - 2);
    const to = Math.min(totalPages - 1, page + 2);
    const items = [1];
    if (from > 2) items.push('gap-before');
    for (let n = from; n <= to; n += 1) items.push(n);
    if (to < totalPages - 1) items.push('gap-after');
    items.push(totalPages);
    return items;
}

export function ListingPagination({ page, totalPages, basePath, params }) {
    if (!totalPages || totalPages < 2) return null;
    const href = (n) => pageHref(basePath, params, n);

    return (
        <nav aria-label="Pagination" className="listing-pagination">
            {page > 1 && (
                <Link href={href(page - 1)} rel="prev" prefetch={false} className="listing-pagination__item">
                    Previous
                </Link>
            )}
            {pageItems(page, totalPages).map((item) => {
                if (typeof item === 'string') {
                    return <span key={item} className="listing-pagination__gap">…</span>;
                }
                if (item === page) {
                    return (
                        <span key={item} aria-current="page" className="listing-pagination__item listing-pagination__item--current">
                            {item}
                        </span>
                    );
                }
                return (
                    <Link key={item} href={href(item)} prefetch={false} className="listing-pagination__item">
                        {item}
                    </Link>
                );
            })}
            {page < totalPages && (
                <Link href={href(page + 1)} rel="next" prefetch={false} className="listing-pagination__item">
                    Next
                </Link>
            )}
        </nav>
    );
}
