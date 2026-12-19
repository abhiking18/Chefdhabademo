import fs from 'node:fs';
import path from 'node:path';
import {
  SEO_ROUTES,
  RESTAURANT_FAQS,
  buildStructuredDataGraph,
  getCanonicalBaseUrl,
  type PublicRoutePath,
  type SeoRoutePath,
} from '../src/lib/seoConfig.ts';
import { GALLERY_ITEMS, INITIAL_MENU_ITEMS, RESTAURANT_INFO } from '../src/data/restaurantData.ts';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');
const TODAY = new Date().toISOString().slice(0, 10);

const PUBLIC_ROUTES: PublicRoutePath[] = [
  '/',
  '/contact',
  '/privacy-policy',
  '/terms',
  '/cookie-policy',
  '/refund-policy',
  '/disclaimer',
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildHomeFallbackHtml(): string {
  const thaliHighlights = INITIAL_MENU_ITEMS.filter((i) => i.category === 'Thali').slice(0, 6);
  const signatureHighlights = INITIAL_MENU_ITEMS.filter((i) => i.isSignature).slice(0, 6);

  const menuList = [...thaliHighlights, ...signatureHighlights]
    .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx)
    .slice(0, 10)
    .map(
      (item) =>
        `<li><strong>${escapeHtml(item.name)}</strong> – ₹${item.price}${item.description ? ` (${escapeHtml(item.description)})` : ''}</li>`
    )
    .join('\n          ');

  const faqList = RESTAURANT_FAQS.map(
    (faq) =>
      `<article><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></article>`
  ).join('\n        ');

  return `
    <header>
      <nav aria-label="Primary navigation">
        <a href="/">New Highway Chef Dhaba – NH-27 Rangia, Assam</a>
        <a href="/#gallery">Gallery</a>
        <a href="/#menu">Menu</a>
        <a href="/#experience">Experience</a>
        <a href="/#faq">FAQ</a>
        <a href="/#location">Location</a>
        <a href="/contact">Contact Us</a>
      </nav>
    </header>
    <main id="main-content">
      <section id="hero">
        <p>NH-27 RANGIA · ASSAM</p>
        <h1>New Highway Chef Dhaba</h1>
        <p>Authentic Assamese &amp; North Indian cuisine, fresh thalis, clay tandoor, thatched cottages, bamboo machan, family dining hall, conference hall, and birthday celebration venue directly on NH-27 in Rangia, Kamrup, Assam – 781354. Open daily from 8:00 AM to 11:30 PM.</p>
        <p>Call: <a href="tel:${RESTAURANT_INFO.phoneRaw}">${RESTAURANT_INFO.phone}</a></p>
      </section>
      <section id="menu">
        <h2>Menu Highlights &amp; Signature Thalis</h2>
        <ul>
          ${menuList}
        </ul>
      </section>
      <section id="gallery">
        <h2>Explore Our Dhaba</h2>
        <p>Night view, indoor family dining hall, air-conditioned conference hall, birthday celebrations, outdoor bamboo gazebo seating, and events &amp; gatherings in Rangia.</p>
      </section>
      <section id="faq">
        <h2>Frequently Asked Questions</h2>
        ${faqList}
      </section>
      <section id="location">
        <h2>Visit Us on NH-27, Rangia</h2>
        <p>${escapeHtml(RESTAURANT_INFO.location)} · ${escapeHtml(RESTAURANT_INFO.closingTime)} · Cash Only · Free Highway Parking</p>
      </section>
    </main>
    <footer>
      <p>© ${new Date().getFullYear()} ${escapeHtml(RESTAURANT_INFO.name)}. Proprietor: ${escapeHtml(RESTAURANT_INFO.owner.name)}.</p>
      <nav aria-label="Policy navigation">
        <a href="/contact">Contact Us</a>
        <a href="/privacy-policy">Privacy Policy</a>
        <a href="/terms">Terms &amp; Conditions</a>
        <a href="/cookie-policy">Cookie Policy</a>
        <a href="/refund-policy">Cancellation &amp; Refund Policy</a>
        <a href="/disclaimer">Disclaimer</a>
      </nav>
    </footer>`.trim();
}

function buildRouteFallbackHtml(route: SeoRoutePath): string {
  if (route === '/') {
    return buildHomeFallbackHtml();
  }
  const meta = SEO_ROUTES[route];
  if (route === '/404') {
    return `
    <main id="main-content">
      <h1>Page Not Found</h1>
      <p>The page you are looking for may have moved or does not exist.</p>
      <p><a href="/">Back to New Highway Chef Dhaba Home</a> · <a href="/#menu">View Menu</a> · <a href="/contact">Contact Us</a></p>
    </main>`.trim();
  }

  return `
    <main id="main-content">
      <h1>${escapeHtml(meta.breadcrumbName)}</h1>
      <p>${escapeHtml(meta.description)}</p>
      <p>${escapeHtml(RESTAURANT_INFO.name)}, ${escapeHtml(RESTAURANT_INFO.location)} · Phone: <a href="tel:${RESTAURANT_INFO.phoneRaw}">${RESTAURANT_INFO.phone}</a> · ${escapeHtml(RESTAURANT_INFO.closingTime)}</p>
      <nav aria-label="Page links">
        <a href="/">Home</a> · <a href="/#menu">Menu</a> · <a href="/#gallery">Gallery</a> · <a href="/contact">Contact Us</a>
      </nav>
    </main>`.trim();
}

function injectMeta(baseHtml: string, route: SeoRoutePath, baseUrl: string): string {
  const meta = SEO_ROUTES[route];
  const canonicalUrl = `${baseUrl}${route === '/404' ? '/' : route}`;
  const jsonLd = buildStructuredDataGraph(baseUrl, route);
  const ogImageUrl = `${baseUrl}/assets/seo/og-new-highway-chef-dhaba.jpg`;

  let html = baseHtml;

  // Replace title
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);

  // Replace description
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`
  );

  // Replace robots
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${meta.robots}" />`
  );

  // Replace canonical
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );

  // Replace OG tags
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(ogImageUrl)}" />`
  );

  // Replace Twitter tags
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />`
  );

  // Inject optional Search Console / Bing verification tags only when configured
  const extraHeadTags: string[] = [];
  const gscVerification = (process.env.VITE_GSC_VERIFICATION || '').trim();
  const bingVerification = (process.env.VITE_BING_VERIFICATION || '').trim();
  const ga4Id = (process.env.VITE_GA4_MEASUREMENT_ID || '').trim();

  if (gscVerification && /^[A-Za-z0-9_-]+$/.test(gscVerification)) {
    extraHeadTags.push(
      `    <meta name="google-site-verification" content="${escapeHtml(gscVerification)}" />`
    );
  }
  if (bingVerification && /^[A-Za-z0-9_-]+$/.test(bingVerification)) {
    extraHeadTags.push(
      `    <meta name="msvalidate.01" content="${escapeHtml(bingVerification)}" />`
    );
  }
  if (ga4Id && /^G-[A-Z0-9]+$/.test(ga4Id)) {
    extraHeadTags.push(
      `    <script async src="https://www.googletagmanager.com/gtag/js?id=${ga4Id}"></script>`,
      `    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}',{anonymize_ip:true});</script>`
    );
  }

  // Replace JSON-LD script
  html = html.replace(
    /<script id="seo-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="seo-jsonld" type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
  );

  if (extraHeadTags.length > 0) {
    html = html.replace('</head>', `${extraHeadTags.join('\n')}\n  </head>`);
  }

  // Remove hero image preload on secondary routes (only homepage displays hero photo)
  if (route !== '/') {
    html = html.replace(/\s*<link\s+rel="preload"\s+as="image"[^>]*\/?>/i, '');
  }

  // Inject semantic HTML fallback inside <div id="root">...</div>
  const fallback = buildRouteFallbackHtml(route);
  html = html.replace('<div id="root"></div>', `<div id="root">${fallback}</div>`);

  return html;
}

function buildSitemapXml(baseUrl: string): string {
  const imageEntries = GALLERY_ITEMS.map(
    (item) => `
    <image:image>
      <image:loc>${escapeXml(`${baseUrl}${item.image}`)}</image:loc>
      <image:title>${escapeXml(item.title)}</image:title>
      <image:caption>${escapeXml(item.caption)}</image:caption>
    </image:image>`
  ).join('');

  const urls = PUBLIC_ROUTES.map((route) => {
    const meta = SEO_ROUTES[route];
    const loc = escapeXml(`${baseUrl}${route}`);
    const imagesBlock = route === '/' ? imageEntries : '';
    return `  <url>
    <loc>${loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${meta.changefreq}</changefreq>
    <priority>${meta.priority}</priority>${imagesBlock}
  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;
}

function buildRobotsTxt(baseUrl: string): string {
  return `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${baseUrl}/sitemap.xml
`;
}

function run() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    throw new Error(`Build output not found at ${BASE_HTML_PATH}. Run vite build first.`);
  }

  const baseUrl = getCanonicalBaseUrl();
  const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf8');

  // Generate prerendered HTML for all public routes
  for (const route of PUBLIC_ROUTES) {
    const html = injectMeta(baseHtml, route, baseUrl);
    if (route === '/') {
      fs.writeFileSync(BASE_HTML_PATH, html, 'utf8');
    } else {
      const routeDir = path.join(DIST_DIR, route.slice(1));
      fs.mkdirSync(routeDir, { recursive: true });
      fs.writeFileSync(path.join(routeDir, 'index.html'), html, 'utf8');
    }
  }

  // Generate prerendered 404.html with noindex
  const notFoundHtml = injectMeta(baseHtml, '/404', baseUrl);
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  // Generate sitemap.xml (with image sitemap) and robots.txt
  const sitemapXml = buildSitemapXml(baseUrl);
  const robotsTxt = buildRobotsTxt(baseUrl);
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  console.log(
    `SEO prerender complete: ${PUBLIC_ROUTES.length} public routes, 404.html, sitemap.xml (${GALLERY_ITEMS.length} images), robots.txt (canonical base: ${baseUrl})`
  );
}

run();
