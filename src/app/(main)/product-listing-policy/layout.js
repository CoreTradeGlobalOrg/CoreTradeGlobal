/**
 * Product Listing Policy — SERVER metadata wrapper (see about-us/layout.js for rationale).
 */

const CANONICAL_URL = 'https://www.coretradeglobal.com/product-listing-policy';
const TITLE = 'Product Listing Policy | CoreTradeGlobal';
const DESCRIPTION =
  'The rules for listing products on CoreTradeGlobal: prohibited and restricted products, regional compliance, and how listings are enforced.';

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

export default function ProductListingPolicyLayout({ children }) {
  return children;
}
