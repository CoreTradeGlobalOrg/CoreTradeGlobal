/**
 * Server-side catalog reads for the crawlable listing pages
 * (/products, /products?categoryId=…, /categories) and the similar
 * products on /product/[id].
 *
 * Google found most product pages only through sitemap.xml ("Discovered -
 * currently not indexed"): the SSR HTML of /products held 11 product
 * links, /categories none and product pages none. These helpers give the
 * server what it needs to render real <a href> links to every product.
 *
 * Everything is cached for an hour (Vercel data cache). The index of all
 * active products is kept slim on purpose: the data cache refuses items
 * over 2 MB, and full docs for ~900 products are past that.
 */

import { unstable_cache } from 'next/cache';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { compareProductsForListing, LISTING_PAGE_SIZE } from '@/core/utils/productOrder';

const REVALIDATE_SECONDS = 3600;

// Firestore Timestamps can't cross the server/client boundary.
export function toPlain(obj) {
  if (!obj) return null;
  return JSON.parse(JSON.stringify(obj, (_, value) => {
    if (value && typeof value === 'object' && typeof value._seconds === 'number') {
      return new Date(value._seconds * 1000).toISOString();
    }
    if (value && typeof value === 'object' && typeof value.toDate === 'function') {
      return value.toDate().toISOString();
    }
    return value;
  }));
}

// Every active product as { id, categoryId, hasImage, createdAt }, in
// listing order. Same query as the client grid (status + createdAt index).
export const getActiveProductIndex = unstable_cache(
  async () => {
    const snap = await getAdminFirestore()
      .collection('products')
      .where('status', '==', 'active')
      .orderBy('createdAt', 'desc')
      .select('categoryId', 'images', 'createdAt')
      .get();
    const entries = snap.docs.map((d) => {
      const data = d.data();
      const created = data.createdAt?.toDate?.();
      return {
        id: d.id,
        categoryId: data.categoryId || null,
        hasImage: !!(data.images && data.images[0]),
        createdAt: created ? created.toISOString() : null,
      };
    });
    return entries.sort(compareProductsForListing);
  },
  ['catalog-active-product-index'],
  { revalidate: REVALIDATE_SECONDS, tags: ['products'] }
);

export const getCategories = unstable_cache(
  async () => {
    const snap = await getAdminFirestore().collection('categories').orderBy('name', 'asc').get();
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name || '',
        icon: data.iconUrl || data.icon || data.emoji || null,
      };
    });
  },
  ['catalog-categories'],
  { revalidate: REVALIDATE_SECONDS, tags: ['categories'] }
);

// Full product docs, in the order of `ids`. Missing docs are left out.
export const getProductsByIds = unstable_cache(
  async (ids) => {
    if (!ids.length) return [];
    const db = getAdminFirestore();
    const snaps = await db.getAll(...ids.map((id) => db.collection('products').doc(id)));
    return snaps.filter((s) => s.exists).map((s) => toPlain({ id: s.id, ...s.data() }));
  },
  ['catalog-products-by-ids'],
  { revalidate: REVALIDATE_SECONDS, tags: ['products'] }
);

export async function getCategoriesWithCounts() {
  const [categories, index] = await Promise.all([getCategories(), getActiveProductIndex()]);
  const counts = new Map();
  index.forEach((p) => counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1));
  return categories.map((c) => ({ ...c, productCount: counts.get(c.id) || 0 }));
}

// One page of the listing, optionally inside one category.
export async function getListingPage({ categoryId = null, page = 1 } = {}) {
  const index = await getActiveProductIndex();
  const scoped = categoryId ? index.filter((p) => p.categoryId === categoryId) : index;
  const totalPages = Math.max(1, Math.ceil(scoped.length / LISTING_PAGE_SIZE));
  const offset = (page - 1) * LISTING_PAGE_SIZE;
  const ids = scoped.slice(offset, offset + LISTING_PAGE_SIZE).map((p) => p.id);
  const products = await getProductsByIds(ids);
  return { products, total: scoped.length, totalPages, offset };
}

// The products that follow `id` in listing order, wrapping round. Taking
// the next ones (not the category's top few) means every product is
// linked from the products just before it, so links spread over the
// whole catalog instead of piling onto a handful of pages.
function productsAfter(list, id, count, skip = new Set()) {
  const at = list.findIndex((p) => p.id === id);
  const out = [];
  for (let step = 1; step <= list.length && out.length < count; step += 1) {
    const next = list[(at + step) % list.length];
    if (next.id !== id && !skip.has(next.id)) out.push(next);
  }
  return out;
}

// Similar products for a product page: same category first, topped up
// from the whole catalog when the category is small.
export async function getSimilarProducts(product, count) {
  const index = await getActiveProductIndex();
  const inCategory = product.categoryId
    ? index.filter((p) => p.categoryId === product.categoryId)
    : [];
  const picks = productsAfter(inCategory, product.id, count);
  if (picks.length < count) {
    const taken = new Set(picks.map((p) => p.id));
    picks.push(...productsAfter(index, product.id, count - picks.length, taken));
  }
  return getProductsByIds(picks.map((p) => p.id));
}
