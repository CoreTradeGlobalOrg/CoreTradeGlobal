/**
 * /categories — Server Shell
 *
 * Renders every category as a link to its listing (/products?categoryId=…)
 * in the server HTML. The page used to be 'use client' and fetch the list
 * after load, so its HTML had no category links at all and no title or
 * canonical of its own.
 */

import { getCategoriesWithCounts } from '@/lib/catalog-server';
import { CategoriesPageClient } from './CategoriesPageClient';

export const revalidate = 3600;

const CANONICAL_URL = 'https://www.coretradeglobal.com/categories';
const TITLE = 'Browse B2B Product Categories | CoreTradeGlobal';
const DESCRIPTION =
  'Explore B2B products by industry: agriculture, food, construction, apparel, electronics, machinery and more, from verified suppliers worldwide.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL_URL },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: CANONICAL_URL,
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'CoreTradeGlobal',
    images: [{ url: 'https://www.coretradeglobal.com/og-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['https://www.coretradeglobal.com/og-image.png'],
  },
};

export default async function CategoriesPage() {
  let categories = [];
  try {
    categories = (await getCategoriesWithCounts()).map((c) => ({ ...c, icon: c.icon || '📦' }));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[/categories] fetch failed:', err);
  }
  return <CategoriesPageClient categories={categories} />;
}
