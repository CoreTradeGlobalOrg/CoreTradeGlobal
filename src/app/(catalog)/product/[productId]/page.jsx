/**
 * Product Detail — Server Shell
 *
 * The interactive UI lives in ProductDetailClient (a client component
 * with all the hooks, modals, and per-user state). This shell handles
 * the SEO surface Googlebot needs on first render:
 *
 *   - fetches the product + seller doc via firebase-admin so the SSR
 *     HTML already has the real product content (client component
 *     seeded via initialProduct prop uses it as its first-render state)
 *   - generateMetadata emits product-specific title, description,
 *     canonical URL, and OpenGraph tags
 *   - Product JSON-LD script inline
 *
 * The earlier setup was `'use client'` at the top of page.jsx, so the
 * server-rendered HTML was empty (just navbar + footer) and every page
 * claimed canonical='/' — Google indexed nothing.
 */

import { notFound } from 'next/navigation';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { getCategories, getSimilarProducts, toPlain } from '@/lib/catalog-server';
import { ProductDetailClient } from './ProductDetailClient';

// Similar products rendered on the server, so each product page links to
// a few others in the HTML (the client-only list gave crawlers nothing).
const SIMILAR_COUNT = 3;

// Revalidate hourly as a fallback; edits and deletes made in the app
// refresh the page right away through /api/revalidate.
export const revalidate = 3600;

// No paths at build time: each product page is rendered on its first
// visit and then served from the cache (ISR). Without this the route is
// dynamic, so every request re-ran the Firestore reads and Next streamed
// the title/description/canonical into <body> instead of <head>.
export async function generateStaticParams() {
  return [];
}

// Returns null only when the product does not exist. A Firestore error
// throws instead, so the cache never keeps a 404 for a page that exists.
async function fetchProduct(productId) {
  if (!productId) return null;
  try {
    const snap = await getAdminFirestore().collection('products').doc(productId).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[product page] fetch failed:', err);
    throw err;
  }
}

async function fetchSeller(userId) {
  if (!userId) return null;
  try {
    const snap = await getAdminFirestore().collection('users').doc(userId).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() };
  } catch {
    return null;
  }
}

// Products store categoryId, not the human-readable category name. The
// client component resolves it via useCategories (which fetches the
// whole collection), but SSR runs before that hook and renders
// "Unknown Category" — which is also what Googlebot's rich results
// test ends up seeing in the Product JSON-LD. Resolving server-side
// gives both the crawler and the first-paint UI the real name.
async function fetchCategoryName(categoryId) {
  if (!categoryId) return null;
  try {
    const snap = await getAdminFirestore().collection('categories').doc(categoryId).get();
    if (!snap.exists) return null;
    return snap.data()?.name || null;
  } catch {
    return null;
  }
}

// Similar products are a nice-to-have: a failure leaves the client's own
// lookup to fill the section.
// The category name goes on each card (`category`) so it shows in the
// server HTML too.
async function fetchSimilar(product) {
  try {
    const [similar, categories] = await Promise.all([
      getSimilarProducts(product, SIMILAR_COUNT),
      getCategories(),
    ]);
    const names = new Map(categories.map((c) => [c.id, c.name]));
    return similar.map((p) => ({ ...p, category: p.category || names.get(p.categoryId) || '' }));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[product page] similar products failed:', err);
    return null;
  }
}

function truncate(text, max) {
  if (!text) return '';
  const s = String(text).replace(/\s+/g, ' ').trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export async function generateMetadata({ params }) {
  const { productId } = await params;
  const product = await fetchProduct(productId);
  if (!product) {
    return {
      title: 'Product not found | CoreTradeGlobal',
      alternates: { canonical: `/product/${productId}` },
      robots: { index: false, follow: false },
    };
  }

  const seller = await fetchSeller(product.userId);
  const sellerName = seller?.companyName || seller?.displayName || 'CoreTradeGlobal supplier';
  const rawDescription = product.description || `${product.name}: B2B wholesale offer on CoreTradeGlobal.`;

  const title = `${product.name} by ${sellerName} | CoreTradeGlobal`;
  const description = truncate(rawDescription, 155);
  const canonical = `/product/${productId}`;
  const image = product.images?.[0];

  // This openGraph replaces the root layout's one entirely, so a product
  // without photos needs the default og-image or link previews (ChatGPT,
  // WhatsApp, ...) show no image. Product photos vary in size, so no
  // width/height is declared for them.
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      siteName: 'CoreTradeGlobal',
      images: image
        ? [{ url: image, alt: product.name }]
        : [{ url: 'https://www.coretradeglobal.com/og-image.png', width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image || 'https://www.coretradeglobal.com/og-image.png'],
    },
  };
}

// Emit a Product JSON-LD block so crawlers that parse structured data
// (Google, Bing, LLM search) can pick up the name/image/price/brand
// even before they render the interactive card.
//
// Only for products with a price. Google requires `offers`, `review` or
// `aggregateRating` on a Product and counts one without them as an
// invalid item (a critical issue in Search Console). A negotiable product
// (price 0) has none of them, so it gets no Product block at all; its name
// and description are still in the page and its meta tags.
function ProductJsonLd({ product, seller }) {
  if (!product || !(product.price > 0)) return null;
  const sellerName = seller?.companyName || seller?.displayName || 'CoreTradeGlobal';
  const canonicalUrl = `https://www.coretradeglobal.com/product/${product.id}`;
  const image = product.images?.[0] || undefined;
  const payload = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    description: (product.description || '').slice(0, 500) || product.name,
    ...(image ? { image } : {}),
    brand: { '@type': 'Brand', name: sellerName },
    // Products persist `categoryId`; the human-readable name is
    // injected server-side as `categoryName` so Google (and the UI
    // first paint) see the real category instead of nothing.
    ...(product.categoryName ? { category: product.categoryName } : {}),
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: product.currency || 'USD',
      availability: product.status === 'active'
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: canonicalUrl,
      seller: { '@type': 'Organization', name: sellerName },
    },
  };

  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }}
    />
  );
}

// Home › Products › Category › Product, matching the breadcrumb shown
// above the product.
function BreadcrumbJsonLd({ product }) {
  if (!product) return null;
  const items = [
    { name: 'Home', item: 'https://www.coretradeglobal.com' },
    { name: 'Products', item: 'https://www.coretradeglobal.com/products' },
  ];
  if (product.categoryId && product.categoryName) {
    items.push({
      name: product.categoryName,
      item: `https://www.coretradeglobal.com/products?categoryId=${product.categoryId}`,
    });
  }
  items.push({ name: product.name, item: `https://www.coretradeglobal.com/product/${product.id}` });
  const payload = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((entry, i) => ({ '@type': 'ListItem', position: i + 1, ...entry })),
  };
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }}
    />
  );
}

export default async function ProductDetailPage({ params }) {
  const { productId } = await params;
  const product = await fetchProduct(productId);
  if (!product) return notFound();
  const [seller, categoryName, similar] = await Promise.all([
    fetchSeller(product.userId),
    fetchCategoryName(product.categoryId),
    fetchSimilar(product),
  ]);

  const plainProduct = toPlain(product);
  const plainSeller = toPlain(seller);
  if (plainProduct && categoryName) plainProduct.categoryName = categoryName;

  return (
    <>
      <ProductJsonLd product={plainProduct} seller={plainSeller} />
      <BreadcrumbJsonLd product={plainProduct} />
      <ProductDetailClient
        initialProduct={plainProduct}
        initialSeller={plainSeller}
        initialSimilar={similar}
      />
    </>
  );
}
