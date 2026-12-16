/**
 * Freight Estimator: International Shipping Costs — SERVER metadata wrapper (see about-us/layout.js for rationale).
 */

const CANONICAL_URL = 'https://www.coretradeglobal.com/freight-estimator';
const TITLE = 'Freight Estimator: International Shipping Costs | CoreTradeGlobal';
const DESCRIPTION =
  'Estimate international freight costs between countries before you request quotes from logistics providers on CoreTradeGlobal.';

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

export default function FreightEstimatorLayout({ children }) {
  return children;
}
