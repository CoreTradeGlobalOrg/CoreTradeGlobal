/**
 * Cookie Policy — SERVER metadata wrapper (see about-us/layout.js for rationale).
 */

const CANONICAL_URL = 'https://www.coretradeglobal.com/cookie-policy';
const TITLE = 'Cookie Policy | CoreTradeGlobal';
const DESCRIPTION =
  'How CoreTradeGlobal uses cookies and similar technologies, which types of cookies we set, and how you can manage your cookie preferences.';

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

export default function CookiePolicyLayout({ children }) {
  return children;
}
