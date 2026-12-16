/**
 * /news and /news/* — 410 Gone.
 *
 * The news module was retired in Sept 2026 (scripts/wipe-news-collection.js).
 * Its old article URLs still show up in Search Console as 404s. 410 tells
 * Google the pages are gone for good, so it drops them faster than a 404.
 * Not blocked in robots.txt on purpose: a blocked URL is never re-crawled,
 * so Google would never see the 410.
 */

const BODY = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page removed | CoreTradeGlobal</title></head>
<body style="font-family:sans-serif;background:#0a0f1a;color:#f5f5f5;text-align:center;padding:80px 16px">
<h1>This page has been removed</h1>
<p><a href="https://www.coretradeglobal.com/" style="color:#FFD700">Go to CoreTradeGlobal</a></p>
</body>
</html>`;

export function GET() {
  return new Response(BODY, {
    status: 410,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex',
    },
  });
}
