/**
 * Contact CoreTradeGlobal — SERVER metadata wrapper (see about-us/layout.js for rationale).
 */

const CANONICAL_URL = 'https://www.coretradeglobal.com/contact';
const TITLE = 'Contact CoreTradeGlobal | B2B Trade Support';
const DESCRIPTION =
  'Get in touch with the CoreTradeGlobal team for account help, partnerships, advertising, or support with buying and selling on our B2B platform.';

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

export default function ContactLayout({ children }) {
  return children;
}
