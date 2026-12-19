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

const CRITICAL_SSR_CSS = `
.nhcd-ssr,.nhcd-ssr *,.nhcd-ssr *::before,.nhcd-ssr *::after{box-sizing:border-box}
.nhcd-ssr{min-height:100vh;display:flex;flex-direction:column;background:#F8F0E9;color:#633C38;font-family:'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;line-height:1.5;overflow-x:hidden}
.nhcd-ssr a{color:inherit;text-decoration:none}
.nhcd-ssr-skip{position:absolute;left:-9999px;top:12px;z-index:100;padding:8px 16px;border-radius:9999px;background:#633C38;color:#FFFDFC;font-size:12px;font-weight:700}
.nhcd-ssr-skip:focus{position:fixed;left:12px}
.nhcd-ssr-header{position:sticky;top:0;z-index:50;width:100%;background:#FAF4EC;border-bottom:1.5px solid #E2D5C4;box-shadow:0 4px 15px rgba(0,0,0,0.08)}
.nhcd-ssr-header-inner{max-width:1280px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.nhcd-ssr-brand{display:flex;align-items:center;gap:10px;min-width:0;flex:0 1 auto}
.nhcd-ssr-logo-wrap{width:42px;height:42px;border-radius:9999px;border:2px solid #D95326;background:#fff;padding:2px;flex-shrink:0;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1)}
.nhcd-ssr-logo-wrap img{width:100%;height:100%;object-fit:cover;transform:scale(1.15);display:block}
.nhcd-ssr-brand-text{display:flex;flex-direction:column;min-width:0}
.nhcd-ssr-brand-name{font-family:'Cinzel','Playfair Display',Georgia,'Times New Roman',serif;font-weight:800;font-size:14px;color:#2A1810;line-height:1.15;letter-spacing:0.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nhcd-ssr-brand-sub{font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#B85038;margin-top:2px;line-height:1}
.nhcd-ssr-nav{display:none;align-items:center;gap:22px;font-size:14px;font-weight:600;color:#2A1810}
.nhcd-ssr-nav a:hover{color:#B85038}
.nhcd-ssr-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}
.nhcd-ssr-phone-pill{display:none;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#2A1810;padding:6px 12px;border-radius:9999px;border:1px solid #E2D5C4;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,0.05)}
.nhcd-ssr-order-btn{display:inline-flex;align-items:center;gap:6px;background:#C84B31;color:#fff!important;font-weight:700;font-size:11px;padding:8px 12px;border-radius:9999px;text-transform:uppercase;letter-spacing:0.06em;box-shadow:0 2px 8px rgba(200,75,49,0.3);white-space:nowrap}
.nhcd-ssr-order-full{display:none}
.nhcd-ssr-main{flex:1}
.nhcd-ssr-hero{position:relative;min-height:88vh;display:flex;flex-direction:column;justify-content:center;padding:48px 0;overflow:hidden;background:#0F0A08;color:#F5EFE6}
.nhcd-ssr-hero-bg{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.nhcd-ssr-hero-bg img{width:100%;height:100%;object-fit:cover;object-position:center;filter:blur(3px) brightness(0.95) contrast(1.08);transform:scale(1.04);display:block}
.nhcd-ssr-hero-vignette{position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,rgba(15,10,8,0.5) 0%,rgba(15,10,8,0.75) 100%)}
.nhcd-ssr-container{max-width:1280px;margin:0 auto;padding:0 16px;width:100%;position:relative;z-index:1}
.nhcd-ssr-hero-flex{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:32px}
.nhcd-ssr-hero-mascot-m{width:150px;height:112px;flex-shrink:0}
.nhcd-ssr-hero-mascot-d{display:none;width:340px;height:254px;flex-shrink:0}
.nhcd-ssr-hero-col{width:100%;display:flex;flex-direction:column;align-items:center;text-align:center}
.nhcd-ssr-pill-badge{display:inline-flex;align-items:center;gap:10px;padding:8px 20px;margin-bottom:20px;background:#FFF8F0;border:1px solid #E8C5BE;border-radius:9999px;box-shadow:0 10px 25px rgba(0,0,0,0.2)}
.nhcd-ssr-pill-badge img{width:28px;height:28px;object-fit:contain;display:block}
.nhcd-ssr-pill-badge span{font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#633C38}
.nhcd-ssr-welcome{margin:0 0 8px;font-size:14px;font-weight:700;letter-spacing:0.25em;text-transform:uppercase;color:#FFF8F0;text-shadow:0 2px 10px rgba(0,0,0,0.6)}
.nhcd-ssr-h1{margin:0 0 20px;font-family:'Cinzel','Playfair Display',Georgia,'Times New Roman',serif;font-size:36px;font-weight:800;line-height:1.08;letter-spacing:-0.01em;text-transform:uppercase;color:#F2B84B;text-shadow:0 4px 16px rgba(0,0,0,0.85)}
.nhcd-ssr-h1 span{display:block}
.nhcd-ssr-hero-sub{margin:0 0 32px;max-width:576px;font-size:14px;font-weight:500;line-height:1.65;color:#F5EFE6;text-shadow:0 2px 8px rgba(0,0,0,0.9)}
.nhcd-ssr-cta-row{display:flex;flex-direction:column;align-items:center;gap:14px;margin-bottom:32px;width:100%}
.nhcd-ssr-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:256px;padding:14px 28px;border-radius:9999px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#fff!important;box-shadow:0 6px 20px rgba(0,0,0,0.4)}
.nhcd-ssr-btn-primary{background:#C96A63;border:1px solid #C96A63}
.nhcd-ssr-btn-secondary{background:#9E8244;border:1px solid #9E8244}
.nhcd-ssr-infobar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px 20px;padding:14px 18px;border-radius:16px;background:rgba(255,253,252,0.95);border:1px solid #E8C5BE;box-shadow:0 10px 25px rgba(0,0,0,0.2);font-size:12px;font-weight:600;color:#633C38;width:100%}
.nhcd-ssr-stars{color:#C97870;letter-spacing:1px;margin-right:4px}
.nhcd-ssr-sep{display:none;width:1px;height:16px;background:#E8C5BE}
.nhcd-ssr-section{padding:56px 0}
.nhcd-ssr-section-alt{background:#F3E7DD;border-top:1px solid #E8C5BE;border-bottom:1px solid #E8C5BE}
.nhcd-ssr-eyebrow{margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#C97870;text-align:center}
.nhcd-ssr-h2{margin:0 0 12px;font-family:'Playfair Display',Georgia,'Times New Roman',serif;font-size:28px;font-weight:800;line-height:1.2;color:#633C38;text-align:center}
.nhcd-ssr-lead{margin:0 auto 32px;max-width:680px;font-size:14px;color:#8C5752;text-align:center;line-height:1.65}
.nhcd-ssr-grid{display:grid;grid-template-columns:1fr;gap:16px}
.nhcd-ssr-card{background:#FFFDFC;border:1px solid #E8C5BE;border-radius:16px;padding:18px 20px;box-shadow:0 4px 14px rgba(99,60,56,0.06)}
.nhcd-ssr-dish-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.nhcd-ssr-dish-name{margin:0;font-size:15px;font-weight:700;color:#633C38}
.nhcd-ssr-dish-meta{margin:4px 0 0;font-size:12px;color:#8C5752}
.nhcd-ssr-price{font-size:15px;font-weight:800;color:#C97870;white-space:nowrap;flex-shrink:0}
.nhcd-ssr-gallery-grid{display:grid;grid-template-columns:1fr;gap:16px}
.nhcd-ssr-photo-card{background:#FFFDFC;border:1px solid #E8C5BE;border-radius:16px;overflow:hidden;box-shadow:0 4px 14px rgba(99,60,56,0.06)}
.nhcd-ssr-photo-card img{width:100%;height:200px;object-fit:cover;display:block}
.nhcd-ssr-photo-body{padding:14px 16px}
.nhcd-ssr-photo-title{margin:0 0 4px;font-size:14px;font-weight:700;color:#633C38}
.nhcd-ssr-photo-cap{margin:0;font-size:12px;color:#8C5752;line-height:1.5}
.nhcd-ssr-faq-list{display:grid;grid-template-columns:1fr;gap:12px;max-width:860px;margin:0 auto}
.nhcd-ssr-faq-q{margin:0 0 6px;font-size:15px;font-weight:700;color:#633C38}
.nhcd-ssr-faq-a{margin:0;font-size:13px;color:#8C5752;line-height:1.6}
.nhcd-ssr-loc-card{max-width:860px;margin:0 auto;background:#FFFDFC;border:1px solid #E8C5BE;border-radius:20px;padding:24px;text-align:center;box-shadow:0 8px 24px rgba(99,60,56,0.08)}
.nhcd-ssr-loc-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:18px}
.nhcd-ssr-pill-link{display:inline-flex;align-items:center;gap:6px;padding:10px 20px;border-radius:9999px;font-size:12px;font-weight:700;border:1px solid #E8C5BE;background:#FAF4EC;color:#633C38}
.nhcd-ssr-pill-link-dark{background:#633C38;border-color:#633C38;color:#FFFDFC!important}
.nhcd-ssr-page{padding:40px 16px 64px;max-width:860px;margin:0 auto;width:100%}
.nhcd-ssr-crumb{font-size:12px;color:#8C5752;margin:0 0 16px}
.nhcd-ssr-crumb a{color:#B85038;font-weight:600}
.nhcd-ssr-page-card{background:#FFFDFC;border:1px solid #E8C5BE;border-radius:20px;padding:28px 24px;box-shadow:0 8px 24px rgba(99,60,56,0.06)}
.nhcd-ssr-page-h1{margin:0 0 12px;font-family:'Playfair Display',Georgia,'Times New Roman',serif;font-size:30px;font-weight:800;color:#633C38;line-height:1.2}
.nhcd-ssr-page-p{margin:0 0 16px;font-size:14px;color:#633C38;line-height:1.7}
.nhcd-ssr-footer{background:#633C38;color:#FFFDFC;padding:48px 0 36px;margin-top:auto}
.nhcd-ssr-footer-grid{display:grid;grid-template-columns:1fr;gap:28px;padding-bottom:28px;border-bottom:1px solid rgba(232,197,190,0.3)}
.nhcd-ssr-footer-brand{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.nhcd-ssr-footer-logo{width:40px;height:40px;border-radius:9999px;background:#FFFDFC;padding:4px;border:1px solid #E8C5BE;overflow:hidden;flex-shrink:0}
.nhcd-ssr-footer-logo img{width:100%;height:100%;object-fit:contain;display:block}
.nhcd-ssr-footer h3{margin:0;font-size:16px;font-weight:800;color:#FFFDFC}
.nhcd-ssr-footer h4{margin:0 0 12px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#FFFDFC;border-bottom:1px solid rgba(232,197,190,0.3);padding-bottom:4px;display:inline-block}
.nhcd-ssr-footer p{margin:0;font-size:13px;color:#E8C5BE;line-height:1.6}
.nhcd-ssr-footer-links{display:flex;flex-direction:column;gap:8px;font-size:12px;color:#E8C5BE}
.nhcd-ssr-footer-links a:hover{color:#FFFDFC}
.nhcd-ssr-footer-bot{padding-top:20px;display:flex;flex-direction:column;gap:8px;font-size:12px;color:#E8C5BE}
@media(min-width:640px){
.nhcd-ssr-header-inner{padding:14px 32px}
.nhcd-ssr-brand-name{font-size:18px}
.nhcd-ssr-brand-sub{font-size:11px}
.nhcd-ssr-order-btn{font-size:12px;padding:10px 16px}
.nhcd-ssr-order-short{display:none}
.nhcd-ssr-order-full{display:inline}
.nhcd-ssr-container{padding:0 24px}
.nhcd-ssr-hero{min-height:100vh;padding:72px 0}
.nhcd-ssr-h1{font-size:58px}
.nhcd-ssr-welcome{font-size:18px}
.nhcd-ssr-hero-sub{font-size:18px}
.nhcd-ssr-cta-row{flex-direction:row;width:auto}
.nhcd-ssr-btn{width:auto;font-size:13px}
.nhcd-ssr-infobar{width:auto;font-size:13px;padding:16px 20px}
.nhcd-ssr-sep{display:block}
.nhcd-ssr-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.nhcd-ssr-gallery-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.nhcd-ssr-footer-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.nhcd-ssr-footer-bot{flex-direction:row;align-items:center;justify-content:space-between}
}
@media(min-width:1024px){
.nhcd-ssr-nav{display:flex}
.nhcd-ssr-container{padding:0 32px}
.nhcd-ssr-hero-flex{flex-direction:row;align-items:center}
.nhcd-ssr-hero-mascot-m{display:none}
.nhcd-ssr-hero-mascot-d{display:block;width:360px;height:268px}
.nhcd-ssr-hero-col{width:60%;align-items:flex-start;text-align:left}
.nhcd-ssr-h1{font-size:70px}
.nhcd-ssr-cta-row{justify-content:flex-start}
.nhcd-ssr-footer-grid{grid-template-columns:2fr 1fr 1.2fr 1.2fr}
}
@media(min-width:1280px){
.nhcd-ssr-phone-pill{display:inline-flex}
}
`.trim();

function buildSsrHeader(): string {
  return `
    <a href="#main-content" class="nhcd-ssr-skip">Skip to main content</a>
    <header class="nhcd-ssr-header">
      <div class="nhcd-ssr-header-inner">
        <a href="/" class="nhcd-ssr-brand">
          <div class="nhcd-ssr-logo-wrap">
            <img src="/assets/seo/brand-logo.webp" alt="New Highway Chef Dhaba Logo" width="42" height="42" decoding="async" />
          </div>
          <div class="nhcd-ssr-brand-text">
            <span class="nhcd-ssr-brand-name">NEW HIGHWAY CHEF DHABA</span>
            <span class="nhcd-ssr-brand-sub">NH-27 RANGIA, ASSAM</span>
          </div>
        </a>
        <nav class="nhcd-ssr-nav" aria-label="Primary navigation">
          <a href="/#hero">Home</a>
          <a href="/#gallery">Gallery</a>
          <a href="/#menu">Menu</a>
          <a href="/#faq">FAQ</a>
          <a href="/#location">Location</a>
          <a href="/contact">Contact</a>
        </nav>
        <div class="nhcd-ssr-actions">
          <a href="tel:${RESTAURANT_INFO.phoneRaw}" class="nhcd-ssr-phone-pill">${RESTAURANT_INFO.phone}</a>
          <a href="https://wa.me/${RESTAURANT_INFO.whatsappNumber}" target="_blank" rel="noopener noreferrer" class="nhcd-ssr-order-btn">
            <span class="nhcd-ssr-order-short">ORDER</span>
            <span class="nhcd-ssr-order-full">ORDER ONLINE</span>
          </a>
        </div>
      </div>
    </header>`.trim();
}

function buildSsrFooter(): string {
  return `
    <footer class="nhcd-ssr-footer">
      <div class="nhcd-ssr-container">
        <div class="nhcd-ssr-footer-grid">
          <div>
            <div class="nhcd-ssr-footer-brand">
              <div class="nhcd-ssr-footer-logo">
                <img src="/assets/seo/brand-logo.webp" alt="New Highway Chef Dhaba Official Logo" width="40" height="40" loading="lazy" decoding="async" />
              </div>
              <div>
                <h3>NEW HIGHWAY CHEF DHABA</h3>
                <p style="font-size:10px;letter-spacing:0.12em;text-transform:uppercase">NH-27 · Rangia, Assam</p>
              </div>
            </div>
            <p>Taste that lingers. Hospitality that welcomes. Fresh thalis, live charcoal tandoor, and authentic Indian roadside dining for families and travelers.</p>
          </div>
          <div>
            <h4>Navigation</h4>
            <div class="nhcd-ssr-footer-links">
              <a href="/#hero">Home</a>
              <a href="/#menu">Menu</a>
              <a href="/#gallery">Gallery</a>
              <a href="/#faq">FAQ</a>
              <a href="/#location">Location</a>
              <a href="/contact">Contact Us</a>
            </div>
          </div>
          <div>
            <h4>Policies</h4>
            <div class="nhcd-ssr-footer-links">
              <a href="/privacy-policy">Privacy Policy</a>
              <a href="/terms">Terms &amp; Conditions</a>
              <a href="/cookie-policy">Cookie Policy</a>
              <a href="/refund-policy">Cancellation &amp; Refund Policy</a>
              <a href="/disclaimer">Disclaimer</a>
            </div>
          </div>
          <div>
            <h4>Direct Contact</h4>
            <div class="nhcd-ssr-footer-links">
              <span>${escapeHtml(RESTAURANT_INFO.location)}</span>
              <a href="tel:${RESTAURANT_INFO.phoneRaw}"><strong>${RESTAURANT_INFO.phone}</strong></a>
              <span>${escapeHtml(RESTAURANT_INFO.closingTime)} · Cash Only</span>
            </div>
          </div>
        </div>
        <div class="nhcd-ssr-footer-bot">
          <span>© ${new Date().getFullYear()} ${escapeHtml(RESTAURANT_INFO.name)}. All rights reserved.</span>
          <span>Proprietor: <strong style="color:#FFFDFC">${escapeHtml(RESTAURANT_INFO.owner.name)}</strong></span>
        </div>
      </div>
    </footer>`.trim();
}

function buildHomeFallbackHtml(): string {
  const whatsappUrl = `https://wa.me/${RESTAURANT_INFO.whatsappNumber}?text=${encodeURIComponent(
    'Hello Chef Dhaba! I would like to place an order or inquire about table booking.'
  )}`;

  const thaliHighlights = INITIAL_MENU_ITEMS.filter((i) => i.category === 'Thali').slice(0, 6);
  const signatureHighlights = INITIAL_MENU_ITEMS.filter((i) => i.isSignature).slice(0, 6);

  const menuCards = [...thaliHighlights, ...signatureHighlights]
    .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx)
    .slice(0, 10)
    .map(
      (item) => `
          <article class="nhcd-ssr-card">
            <div class="nhcd-ssr-dish-row">
              <div>
                <h3 class="nhcd-ssr-dish-name">${escapeHtml(item.name)}</h3>
                <p class="nhcd-ssr-dish-meta">${escapeHtml(item.category)}${item.tag ? ` · ${escapeHtml(item.tag)}` : ''}${item.isVeg ? ' · Pure Veg' : ''}</p>
              </div>
              <span class="nhcd-ssr-price">₹${item.price}</span>
            </div>
          </article>`
    )
    .join('');

  const featuredPhotos = GALLERY_ITEMS.slice(0, 3)
    .map(
      (item) => `
          <article class="nhcd-ssr-photo-card">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" width="${item.width || 1200}" height="${item.height || 900}" loading="lazy" decoding="async" />
            <div class="nhcd-ssr-photo-body">
              <h3 class="nhcd-ssr-photo-title">${escapeHtml(item.title)}</h3>
              <p class="nhcd-ssr-photo-cap">${escapeHtml(item.caption)}</p>
            </div>
          </article>`
    )
    .join('');

  const faqList = RESTAURANT_FAQS.map(
    (faq) => `
          <article class="nhcd-ssr-card">
            <h3 class="nhcd-ssr-faq-q">${escapeHtml(faq.question)}</h3>
            <p class="nhcd-ssr-faq-a">${escapeHtml(faq.answer)}</p>
          </article>`
  ).join('');

  return `<div class="nhcd-ssr">
    ${buildSsrHeader()}
    <main id="main-content" class="nhcd-ssr-main">
      <section id="hero" class="nhcd-ssr-hero">
        <picture class="nhcd-ssr-hero-bg" aria-hidden="true">
          <source type="image/avif" srcset="/assets/seo/hero-night-signboard-mobile.avif 768w, /assets/seo/hero-night-signboard.avif 1400w" sizes="100vw" />
          <source type="image/webp" srcset="/assets/seo/hero-night-signboard-mobile.webp 768w, /assets/seo/hero-night-signboard.webp 1400w" sizes="100vw" />
          <img src="/assets/seo/hero-night-signboard.webp" width="1400" height="1051" fetchpriority="high" loading="eager" decoding="async" alt="" />
        </picture>
        <div class="nhcd-ssr-hero-vignette" aria-hidden="true"></div>
        <div class="nhcd-ssr-container">
          <div class="nhcd-ssr-hero-flex">
            <div class="nhcd-ssr-hero-mascot-m" aria-hidden="true"></div>
            <div class="nhcd-ssr-hero-col">
              <div class="nhcd-ssr-pill-badge">
                <img src="/assets/seo/brand-logo.webp" alt="New Highway Chef Dhaba Logo" width="28" height="28" decoding="async" />
                <span>NH-27 RANGIA · ASSAM</span>
              </div>
              <p class="nhcd-ssr-welcome">WELCOME TO</p>
              <h1 class="nhcd-ssr-h1">
                <span>NEW HIGHWAY</span>
                <span>CHEF</span>
                <span>DHABA</span>
              </h1>
              <p class="nhcd-ssr-hero-sub">Authentic Assamese &amp; North Indian Cuisine • Thatched Cottages &amp; Bamboo Machan • Open Daily Till 11:30 PM</p>
              <div class="nhcd-ssr-cta-row">
                <a href="#menu" class="nhcd-ssr-btn nhcd-ssr-btn-primary">Explore Menu</a>
                <a href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer" class="nhcd-ssr-btn nhcd-ssr-btn-secondary">WhatsApp Order</a>
              </div>
              <div class="nhcd-ssr-infobar">
                <span><span class="nhcd-ssr-stars" aria-hidden="true">★★★★★</span>3.8/5.0 (1,039+ Reviews)</span>
                <span class="nhcd-ssr-sep" aria-hidden="true"></span>
                <span>Open Daily: 8:00 AM – 11:30 PM</span>
                <span class="nhcd-ssr-sep" aria-hidden="true"></span>
                <span>NH-27 Rangia, Assam</span>
              </div>
            </div>
            <div class="nhcd-ssr-hero-mascot-d" aria-hidden="true"></div>
          </div>
        </div>
      </section>

      <section id="menu" class="nhcd-ssr-section">
        <div class="nhcd-ssr-container">
          <p class="nhcd-ssr-eyebrow">Authentic Flavours</p>
          <h2 class="nhcd-ssr-h2">Menu Highlights &amp; Signature Thalis</h2>
          <p class="nhcd-ssr-lead">Fresh Assamese and North Indian dishes prepared daily on NH-27 in Rangia, Kamrup, Assam.</p>
          <div class="nhcd-ssr-grid">${menuCards}
          </div>
        </div>
      </section>

      <section id="gallery" class="nhcd-ssr-section nhcd-ssr-section-alt">
        <div class="nhcd-ssr-container">
          <p class="nhcd-ssr-eyebrow">Ambience &amp; Celebrations</p>
          <h2 class="nhcd-ssr-h2">Explore Our Dhaba</h2>
          <p class="nhcd-ssr-lead">Night view, indoor family dining hall, air-conditioned conference hall, birthday celebrations, outdoor bamboo gazebo seating, and events &amp; gatherings in Rangia.</p>
          <div class="nhcd-ssr-gallery-grid">${featuredPhotos}
          </div>
        </div>
      </section>

      <section id="faq" class="nhcd-ssr-section">
        <div class="nhcd-ssr-container">
          <p class="nhcd-ssr-eyebrow">Quick Answers</p>
          <h2 class="nhcd-ssr-h2">Frequently Asked Questions</h2>
          <div class="nhcd-ssr-faq-list">${faqList}
          </div>
        </div>
      </section>

      <section id="location" class="nhcd-ssr-section nhcd-ssr-section-alt">
        <div class="nhcd-ssr-container">
          <div class="nhcd-ssr-loc-card">
            <p class="nhcd-ssr-eyebrow">NH-27 Highway Stop</p>
            <h2 class="nhcd-ssr-h2">Visit Us on NH-27, Rangia</h2>
            <p class="nhcd-ssr-lead" style="margin-bottom:8px">${escapeHtml(RESTAURANT_INFO.location)} · ${escapeHtml(RESTAURANT_INFO.closingTime)} · Cash Only · Free Highway Parking</p>
            <div class="nhcd-ssr-loc-actions">
              <a href="tel:${RESTAURANT_INFO.phoneRaw}" class="nhcd-ssr-pill-link nhcd-ssr-pill-link-dark">Call ${RESTAURANT_INFO.phone}</a>
              <a href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer" class="nhcd-ssr-pill-link">WhatsApp Inquiry</a>
              <a href="/contact" class="nhcd-ssr-pill-link">Full Contact Details</a>
            </div>
          </div>
        </div>
      </section>
    </main>
    ${buildSsrFooter()}
  </div>`;
}

function buildRouteFallbackHtml(route: SeoRoutePath): string {
  if (route === '/') {
    return buildHomeFallbackHtml();
  }
  const meta = SEO_ROUTES[route];
  if (route === '/404') {
    return `<div class="nhcd-ssr">
    ${buildSsrHeader()}
    <main id="main-content" class="nhcd-ssr-main">
      <div class="nhcd-ssr-page">
        <div class="nhcd-ssr-page-card" style="text-align:center">
          <p class="nhcd-ssr-eyebrow">Error 404</p>
          <h1 class="nhcd-ssr-page-h1">Page Not Found</h1>
          <p class="nhcd-ssr-page-p">The page you are looking for may have moved or does not exist.</p>
          <div class="nhcd-ssr-loc-actions">
            <a href="/" class="nhcd-ssr-pill-link nhcd-ssr-pill-link-dark">Back to Home</a>
            <a href="/#menu" class="nhcd-ssr-pill-link">View Menu</a>
            <a href="/contact" class="nhcd-ssr-pill-link">Contact Us</a>
          </div>
        </div>
      </div>
    </main>
    ${buildSsrFooter()}
  </div>`;
  }

  return `<div class="nhcd-ssr">
    ${buildSsrHeader()}
    <main id="main-content" class="nhcd-ssr-main">
      <div class="nhcd-ssr-page">
        <p class="nhcd-ssr-crumb"><a href="/">Home</a> / ${escapeHtml(meta.breadcrumbName)}</p>
        <div class="nhcd-ssr-page-card">
          <h1 class="nhcd-ssr-page-h1">${escapeHtml(meta.breadcrumbName)}</h1>
          <p class="nhcd-ssr-page-p">${escapeHtml(meta.description)}</p>
          <p class="nhcd-ssr-page-p"><strong>${escapeHtml(RESTAURANT_INFO.name)}</strong><br />${escapeHtml(RESTAURANT_INFO.location)} · ${escapeHtml(RESTAURANT_INFO.closingTime)}</p>
          <div class="nhcd-ssr-loc-actions" style="justify-content:flex-start">
            <a href="/" class="nhcd-ssr-pill-link nhcd-ssr-pill-link-dark">Back to Home</a>
            <a href="tel:${RESTAURANT_INFO.phoneRaw}" class="nhcd-ssr-pill-link">Call ${RESTAURANT_INFO.phone}</a>
            <a href="/#menu" class="nhcd-ssr-pill-link">Explore Menu</a>
            <a href="/contact" class="nhcd-ssr-pill-link">Contact Us</a>
          </div>
        </div>
      </div>
    </main>
    ${buildSsrFooter()}
  </div>`;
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
  const extraHeadTags: string[] = [
    `    <style id="nhcd-ssr-critical">${CRITICAL_SSR_CSS}</style>`,
  ];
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

  // Inject styled semantic HTML inside <div id="root">...</div> (instant styled render + full SEO + no-JS usable)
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
