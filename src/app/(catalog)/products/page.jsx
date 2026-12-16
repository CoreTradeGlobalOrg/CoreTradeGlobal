/**
 * Products Listing — Server Shell
 *
 * The interactive page (search, filters, infinite scroll, URL sync) lives
 * in ProductsPageClient. This shell renders one crawlable listing page:
 *
 *   /products                         all products, page 1
 *   /products?page=3                  all products, page 3
 *   /products?categoryId=X[&page=2]   one category
 *
 * Each page carries its 47 products as real `/product/<id>` links plus
 * numbered links to the other pages, so Googlebot (which never scrolls)
 * can reach the whole catalog from here. Before this the HTML had 11
 * product links and most products were known to Google only from the
 * sitemap ("Discovered - currently not indexed").
 *
 * Search and country filters stay client-side: those URLs get page 1 of
 * the category and canonicalise to the unfiltered listing.
 */

import { notFound } from 'next/navigation';
import { getCategories, getListingPage } from '@/lib/catalog-server';
import { ProductsPageClient } from './ProductsPageClient';

const SITE_URL = 'https://www.coretradeglobal.com';
const OG_IMAGE = 'https://www.coretradeglobal.com/og-image.png';

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function readParams(searchParams) {
  const page = Number(firstValue(searchParams.page));
  return {
    categoryId: firstValue(searchParams.categoryId) || null,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    // Client-side filters: no crawlable pages of their own.
    filtered: !!(firstValue(searchParams.search) || firstValue(searchParams.country) || firstValue(searchParams.category)),
  };
}

async function findCategory(categoryId) {
  if (!categoryId) return { category: null, known: true };
  try {
    const categories = await getCategories();
    const category = categories.find((c) => c.id === categoryId) || null;
    return { category, known: !!category };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[/products] categories fetch failed:', err);
    // Unknown, not missing: don't answer 404 for a category that may exist.
    return { category: null, known: true };
  }
}

function listingPath(categoryId, page) {
  const query = new URLSearchParams();
  if (categoryId) query.set('categoryId', categoryId);
  if (page > 1) query.set('page', String(page));
  const qs = query.toString();
  return qs ? `/products?${qs}` : '/products';
}

export async function generateMetadata({ searchParams }) {
  const { categoryId, page, filtered } = readParams((await searchParams) || {});
  const { category } = await findCategory(categoryId);
  const name = category?.name;
  const shownPage = filtered ? 1 : page;
  const pageLabel = shownPage > 1 ? `, Page ${shownPage}` : '';

  const title = name
    ? `${name} Products & Suppliers${pageLabel} | CoreTradeGlobal`
    : `B2B Products Marketplace${pageLabel} | CoreTradeGlobal`;
  const description = name
    ? `Browse ${name} products from verified B2B suppliers worldwide on CoreTradeGlobal. Compare offers and contact sellers directly.`
    : 'Browse verified B2B products from suppliers around the world. Filter by category, country, and price to source what your business needs.';
  const canonical = `${SITE_URL}${listingPath(category ? categoryId : null, shownPage)}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: canonical,
      title,
      description,
      siteName: 'CoreTradeGlobal',
      images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [OG_IMAGE],
    },
  };
}

export default async function ProductsPage({ searchParams }) {
  // searchParams go to the client as a plain object so it doesn't need
  // useSearchParams for its first render — that hook triggers Next's
  // Suspense bailout and strips the whole product grid out of the HTML.
  const sp = (await searchParams) || {};
  const { categoryId, page, filtered } = readParams(sp);
  const { category, known } = await findCategory(categoryId);
  if (!known) notFound();

  let listing = null;
  try {
    listing = await getListingPage({ categoryId, page: filtered ? 1 : page });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[/products] listing fetch failed:', err);
  }
  // A page past the end is a real 404, not an empty grid (soft 404).
  if (listing && !filtered && page > listing.totalPages) notFound();

  const pagination = listing && !filtered
    ? {
        page,
        totalPages: listing.totalPages,
        offset: listing.offset,
        basePath: '/products',
        params: categoryId ? { categoryId } : {},
      }
    : null;

  return (
    <ProductsPageClient
      initialProducts={listing?.products || []}
      initialSearchParams={sp}
      initialCategoryName={category?.name || ''}
      pagination={pagination}
    />
  );
}
