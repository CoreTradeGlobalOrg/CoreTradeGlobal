/**
 * Order of products in the /products listing: products with an image
 * first (visual browsing beats a wall of placeholder tiles), then newest
 * createdAt, then document id so ties (bulk uploads share a timestamp)
 * always land the same way.
 *
 * The client grid (ProductGrid) and the server listing pages
 * (src/lib/catalog-server.js) both sort with this, so the products a
 * crawler sees on /products?page=3 are the ones the grid shows there.
 * Works on full product docs and on the server's slim index entries
 * ({ id, hasImage, createdAt }).
 */

function hasImage(p) {
    if (typeof p.hasImage === 'boolean') return p.hasImage;
    return !!(p.images && p.images[0]);
}

function createdTime(p) {
    const d = p.createdAt?.toDate?.() || new Date(p.createdAt || 0);
    return d.getTime() || 0;
}

export function compareProductsForListing(a, b) {
    const aImg = hasImage(a);
    const bImg = hasImage(b);
    if (aImg !== bImg) return bImg - aImg;
    const byDate = createdTime(b) - createdTime(a);
    if (byDate !== 0) return byDate;
    if (a.id === b.id) return 0;
    return a.id < b.id ? -1 : 1;
}

// Products per crawlable listing page. With the sponsored tile in front
// that is 48 tiles, which fills every row in the 1-4 column layouts.
export const LISTING_PAGE_SIZE = 47;
