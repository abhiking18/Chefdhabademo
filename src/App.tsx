import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { MotionConfig } from 'motion/react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { OwnerWelcome } from './components/OwnerWelcome';
import { SignatureFood } from './components/SignatureFood';
import { InteractiveMenu } from './components/InteractiveMenu';
import { FoodExperience } from './components/FoodExperience';
import { WhyVisitUs } from './components/WhyVisitUs';
import { FoodGallery } from './components/FoodGallery';
import { ReviewsSection } from './components/ReviewsSection';
import { FaqSection } from './components/FaqSection';
import { LocationContact } from './components/LocationContact';
import { Footer } from './components/Footer';
import { BackToTop } from './components/BackToTop';
import type { CartItem } from './components/OrderModal';
import type { AppRoute } from './components/LegalPages';
import {
  SEO_ROUTES,
  buildStructuredDataGraph,
  getCanonicalBaseUrl,
  trackEvent,
} from './lib/seoConfig';
import { fetchGalleryPhotos, fetchMenuItems } from './services/supabaseService';
import { GalleryItem, MenuItem, GALLERY_ITEMS, INITIAL_MENU_ITEMS } from './data/restaurantData';

const OrderModal = lazy(() =>
  import('./components/OrderModal').then((m) => ({ default: m.OrderModal }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.TermsPage }))
);
const CookiePolicyPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.CookiePolicyPage }))
);
const RefundPolicyPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.RefundPolicyPage }))
);
const DisclaimerPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.DisclaimerPage }))
);
const ContactPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.ContactPage }))
);
const NotFoundPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.NotFoundPage }))
);



function resolveRoute(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (
    normalized === '/' ||
    normalized === '/privacy-policy' ||
    normalized === '/terms' ||
    normalized === '/cookie-policy' ||
    normalized === '/refund-policy' ||
    normalized === '/contact' ||
    normalized === '/disclaimer'
  ) {
    return normalized;
  }
  return '/404';
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? resolveRoute(window.location.pathname) : '/'
  );
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Public Catalog Data States
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(GALLERY_ITEMS);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);

  // Sync browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Update page title, meta description, canonical URL, OG/Twitter tags, and JSON-LD dynamically
  useEffect(() => {
    const meta = SEO_ROUTES[currentRoute];
    const baseUrl = getCanonicalBaseUrl();
    const canonicalUrl = `${baseUrl}${currentRoute === '/404' ? '/' : currentRoute}`;
    document.title = meta.title;

    const setMetaTag = (attr: 'name' | 'property', key: string, value: string) => {
      let tag = document.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', value);
    };

    setMetaTag('name', 'description', meta.description);
    setMetaTag('name', 'robots', meta.robots);
    setMetaTag('property', 'og:title', meta.title);
    setMetaTag('property', 'og:description', meta.description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('name', 'twitter:title', meta.title);
    setMetaTag('name', 'twitter:description', meta.description);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    const jsonLd = buildStructuredDataGraph(baseUrl, currentRoute);
    let scriptTag = document.getElementById('seo-jsonld') as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = 'seo-jsonld';
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(jsonLd);
  }, [currentRoute]);

  const handleNavigate = useCallback((target: string) => {
    const [rawPath, hash] = target.split('#');
    const path = resolveRoute(rawPath || '/');
    const nextUrl = hash ? `${path}#${hash}` : path;

    if (window.location.pathname + window.location.hash !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    setCurrentRoute(path);

    if (hash) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }, 60);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Load optional read-only catalog from Supabase on mount
  const loadCatalogData = useCallback(async () => {
    try {
      const [galleryRes, menuRes] = await Promise.all([
        fetchGalleryPhotos(),
        fetchMenuItems(),
      ]);

      if (galleryRes.items && galleryRes.items.length > 0) {
        const validCategories = new Set([
          'Night View',
          'Family Dining',
          'Conference Hall',
          'Birthday Celebrations',
          'Outdoor Dining',
          'Events & Gatherings',
        ]);
        const validRemoteItems = galleryRes.items.filter((item) =>
          validCategories.has(item.category)
        );
        if (validRemoteItems.length > 0) {
          setGalleryItems([
            ...GALLERY_ITEMS,
            ...validRemoteItems.filter(
              (remote) => !GALLERY_ITEMS.some((local) => local.id === remote.id)
            ),
          ]);
        }
      }
      if (menuRes.items && menuRes.items.length > 0) {
        setMenuItems(menuRes.items);
      }
    } catch {
      // Quietly retain local verified restaurant data
    }
  }, []);

  useEffect(() => {
    loadCatalogData();
  }, [loadCatalogData]);

  // Add item to cart
  const handleAddToCart = (dish: { id: string; name: string; price: number }) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { id: dish.id, name: dish.name, price: dish.price, quantity: 1 }];
    });
  };

  // Update item quantity in cart
  const handleUpdateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  // Remove single item
  const handleRemoveItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  // Clear entire cart
  const handleClearCart = () => {
    setCart([]);
  };

  // Open order modal optionally adding a canonical menu dish
  const handleOpenOrder = (selectedDishName?: string) => {
    if (selectedDishName) {
      const exists = cart.some((item) => item.name === selectedDishName);
      if (!exists) {
        const found = menuItems.find((m) => m.name === selectedDishName);
        if (found) {
          handleAddToCart({
            id: found.id,
            name: found.name,
            price: found.price,
          });
        }
      }
    }
    setIsOrderModalOpen(true);
  };

  const handleScrollToMenu = () => {
    trackEvent('menu_view', { source: 'hero_cta' });
    if (currentRoute !== '/') {
      handleNavigate('/#menu');
      return;
    }
    const menuEl = document.getElementById('menu');
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const cartTotalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8F0E9] text-[#633C38] font-sans selection:bg-[#C97870] selection:text-[#F8F0E9] flex flex-col relative overflow-x-hidden">
        {/* Skip to content link for keyboard and screen reader users */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#633C38] focus:text-[#FFFDFC] focus:text-xs focus:font-bold focus:shadow-lg"
        >
          Skip to main content
        </a>

        {/* 1. Sticky Navigation Bar */}
        <Navbar
          onOpenOrder={() => setIsOrderModalOpen(true)}
          cartCount={cartTotalItems}
          onNavigate={handleNavigate}
        />

        {/* 2. Route Views */}
        <main id="main-content" className="flex-1">
          {currentRoute === '/' && (
            <>
              <Hero
                onOpenOrder={() => setIsOrderModalOpen(true)}
                onExploreMenu={handleScrollToMenu}
              />

              <OwnerWelcome onOpenOrder={() => setIsOrderModalOpen(true)} />

              <SignatureFood
                onAddToCart={handleAddToCart}
                onOpenOrder={handleOpenOrder}
              />

              <InteractiveMenu
                items={menuItems}
                onAddToCart={handleAddToCart}
                onOpenOrder={handleOpenOrder}
              />

              <FoodExperience onOpenOrder={() => setIsOrderModalOpen(true)} />

              <WhyVisitUs />

              <FoodGallery items={galleryItems} />

              <ReviewsSection />

              <FaqSection onNavigate={handleNavigate} />

              <LocationContact onOpenOrder={() => setIsOrderModalOpen(true)} />
            </>
          )}

          {currentRoute !== '/' && (
            <Suspense
              fallback={
                <div className="min-h-[60vh] bg-[#F8F0E9] flex items-center justify-center text-sm text-[#8C5752]">
                  Loading page...
                </div>
              }
            >
              {currentRoute === '/privacy-policy' && (
                <PrivacyPolicyPage onNavigate={handleNavigate} />
              )}
              {currentRoute === '/terms' && <TermsPage onNavigate={handleNavigate} />}
              {currentRoute === '/cookie-policy' && (
                <CookiePolicyPage onNavigate={handleNavigate} />
              )}
              {currentRoute === '/refund-policy' && (
                <RefundPolicyPage onNavigate={handleNavigate} />
              )}
              {currentRoute === '/disclaimer' && (
                <DisclaimerPage onNavigate={handleNavigate} />
              )}
              {currentRoute === '/contact' && <ContactPage onNavigate={handleNavigate} />}
              {currentRoute === '/404' && <NotFoundPage onNavigate={handleNavigate} />}
            </Suspense>
          )}
        </main>

        {/* Footer with Legal Policies & Admin Launcher */}
        <Footer
          onOpenAdmin={() => setIsAdminPanelOpen(true)}
          onNavigate={handleNavigate}
        />

        {/* Lazy-loaded Ordering Modal */}
        {isOrderModalOpen && (
          <Suspense fallback={null}>
            <OrderModal
              isOpen={isOrderModalOpen}
              onClose={() => setIsOrderModalOpen(false)}
              cart={cart}
              menuItems={menuItems}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              onClearCart={handleClearCart}
            />
          </Suspense>
        )}

        {/* Lazy-loaded Owner Management Studio */}
        {isAdminPanelOpen && (
          <Suspense fallback={null}>
            <AdminPanel
              isOpen={isAdminPanelOpen}
              onClose={() => setIsAdminPanelOpen(false)}
              galleryItems={galleryItems}
              menuItems={menuItems}
              onRefreshData={loadCatalogData}
            />
          </Suspense>
        )}

        {/* Floating Order Online Action */}
        <BackToTop onOpenOrder={() => setIsOrderModalOpen(true)} />
      </div>
    </MotionConfig>
  );
}
