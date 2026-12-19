import { GALLERY_ITEMS, INITIAL_MENU_ITEMS, RESTAURANT_INFO } from '../data/restaurantData.ts';

export type PublicRoutePath =
  | '/'
  | '/contact'
  | '/privacy-policy'
  | '/terms'
  | '/cookie-policy'
  | '/refund-policy'
  | '/disclaimer';

export type SeoRoutePath = PublicRoutePath | '/404';

// Canonical production domain (never emits localhost or temporary preview hostnames)
export function getCanonicalBaseUrl(): string {
  const envUrl =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL) ||
    (typeof process !== 'undefined' ? process.env.VITE_SITE_URL || process.env.APP_URL : '');

  if (envUrl && /^https:\/\/(?!localhost|127\.0\.0\.1)/i.test(envUrl.trim())) {
    const cleaned = envUrl.trim().replace(/\/+$/, '');
    if (!cleaned.includes('.run.app')) {
      return cleaned;
    }
  }
  return 'https://newhighwaychefdhaba.in';
}

export interface RouteSeoMeta {
  path: SeoRoutePath;
  title: string;
  description: string;
  breadcrumbName: string;
  priority: string;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  robots: string;
}

export const SEO_ROUTES: Record<SeoRoutePath, RouteSeoMeta> = {
  '/': {
    path: '/',
    title: 'New Highway Chef Dhaba – Family Restaurant on NH-27, Rangia',
    description:
      'Family restaurant & dhaba on NH-27, Rangia, Assam. Fresh Assamese & North Indian thalis, clay tandoor, parking, conference hall & birthday venue.',
    breadcrumbName: 'Home',
    priority: '1.0',
    changefreq: 'weekly',
    robots: 'index, follow',
  },
  '/contact': {
    path: '/contact',
    title: 'Contact & Bookings – New Highway Chef Dhaba, Rangia',
    description:
      'Contact New Highway Chef Dhaba on NH-27, Rangia for table seating, birthday venue, conference hall bookings & directions. Open daily till 11:30 PM.',
    breadcrumbName: 'Contact Us',
    priority: '0.8',
    changefreq: 'monthly',
    robots: 'index, follow',
  },
  '/privacy-policy': {
    path: '/privacy-policy',
    title: 'Privacy Policy – New Highway Chef Dhaba, Rangia',
    description:
      'How New Highway Chef Dhaba protects customer privacy and handles enquiry and ordering details on our cookie-free restaurant website.',
    breadcrumbName: 'Privacy Policy',
    priority: '0.3',
    changefreq: 'yearly',
    robots: 'index, follow',
  },
  '/terms': {
    path: '/terms',
    title: 'Terms & Conditions – New Highway Chef Dhaba, Rangia',
    description:
      'Terms for viewing menu prices, placing WhatsApp or phone orders, dining, and event enquiries at New Highway Chef Dhaba on NH-27, Rangia.',
    breadcrumbName: 'Terms & Conditions',
    priority: '0.3',
    changefreq: 'yearly',
    robots: 'index, follow',
  },
  '/cookie-policy': {
    path: '/cookie-policy',
    title: 'Cookie Policy – New Highway Chef Dhaba, Rangia',
    description:
      'Verified cookie-free policy explaining zero tracking cookies and temporary in-memory cart functionality at New Highway Chef Dhaba.',
    breadcrumbName: 'Cookie Policy',
    priority: '0.3',
    changefreq: 'yearly',
    robots: 'index, follow',
  },
  '/refund-policy': {
    path: '/refund-policy',
    title: 'Cancellation & Refund Policy – New Highway Chef Dhaba',
    description:
      'Information on cancelling takeaway or dine-in orders and resolving billing concerns at New Highway Chef Dhaba, Rangia.',
    breadcrumbName: 'Cancellation & Refund Policy',
    priority: '0.3',
    changefreq: 'yearly',
    robots: 'index, follow',
  },
  '/disclaimer': {
    path: '/disclaimer',
    title: 'Disclaimer – New Highway Chef Dhaba, Rangia',
    description:
      'Important notices on menu availability, food allergens, restaurant photography, opening hours, and third-party links.',
    breadcrumbName: 'Disclaimer',
    priority: '0.3',
    changefreq: 'yearly',
    robots: 'index, follow',
  },
  '/404': {
    path: '/404',
    title: 'Page Not Found – New Highway Chef Dhaba',
    description: 'The requested page could not be found on New Highway Chef Dhaba.',
    breadcrumbName: 'Not Found',
    priority: '0.0',
    changefreq: 'yearly',
    robots: 'noindex, nofollow',
  },
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const RESTAURANT_FAQS: FaqItem[] = [
  {
    question: 'Where is New Highway Chef Dhaba located in Rangia?',
    answer:
      'We are located directly on NH-27 Highway in Rangia, Kamrup district, Assam – 781354, with direct roadside access and spacious parking for cars, tourist vans, and buses.',
  },
  {
    question: 'What are your opening and closing hours?',
    answer:
      'New Highway Chef Dhaba is open daily from 8:00 AM to 11:30 PM, serving breakfast, lunch, evening tea and pitha, dinner, and late-night highway meals.',
  },
  {
    question: 'What types of food and thalis do you serve?',
    answer:
      'We serve authentic Assamese and North Indian dishes including Veg, Fish, Chicken, Local Chicken, Duck, Mutton, Egg, and Paneer Thalis, clay-tandoor rotis and naans, biriyani, Chinese noodles, snacks, and beverages.',
  },
  {
    question: 'Is there a conference hall or birthday party venue in Rangia at your dhaba?',
    answer:
      'Yes. We offer an air-conditioned conference and seminar hall with seating and projector setup, as well as decorated outdoor and indoor spaces for birthday celebrations, family gatherings, and group events. Contact us in advance to check availability.',
  },
  {
    question: 'Is New Highway Chef Dhaba suitable for families with children?',
    answer:
      'Yes. We have a spacious indoor family dining hall, open-air bamboo gazebo seating, and a dedicated kids playground area with swings and slides.',
  },
  {
    question: 'Do you offer parking and takeaway orders?',
    answer:
      'Yes, direct roadside parking is available on NH-27. You can browse our full menu online and call 070164 07776 or message us on WhatsApp to prepare takeaway orders for quick pickup.',
  },
  {
    question: 'What payment methods are accepted?',
    answer:
      'We currently accept Cash Only at the restaurant counter. This website does not collect online card details, CVVs, or UPI PINs.',
  },
];

export function buildStructuredDataGraph(baseUrl: string, route: SeoRoutePath) {
  const restaurantId = `${baseUrl}/#restaurant`;
  const orgId = `${baseUrl}/#organization`;
  const websiteId = `${baseUrl}/#website`;
  const menuId = `${baseUrl}/#menu`;
  const getEnv = (key: string): string => {
    const viteVal =
      typeof import.meta !== 'undefined'
        ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[key]
        : undefined;
    const nodeVal = typeof process !== 'undefined' ? process.env[key] : undefined;
    return (viteVal || nodeVal || '').trim();
  };

  const ogImageUrl = `${baseUrl}/assets/seo/og-new-highway-chef-dhaba.jpg`;
  const logoUrl = `${baseUrl}/assets/seo/brand-logo-schema.webp`;
  const mapsUrl =
    'https://www.google.com/maps/search/?api=1&query=New%20Highway%20Chef%20Dhaba%20Rangia%20Assam';

  // Optional verified business fields (emitted ONLY when provided via env vars; never invented)
  const rawEmail = getEnv('VITE_BUSINESS_EMAIL');
  const verifiedEmail =
    rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail) ? rawEmail : undefined;

  const latNum = Number(getEnv('VITE_GEO_LAT'));
  const lngNum = Number(getEnv('VITE_GEO_LNG'));
  const hasVerifiedGeo =
    getEnv('VITE_GEO_LAT') !== '' &&
    getEnv('VITE_GEO_LNG') !== '' &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180;

  const socialUrls = getEnv('VITE_SOCIAL_URLS')
    .split(',')
    .map((u) => u.trim())
    .filter((u) => {
      try {
        return new URL(u).protocol === 'https:';
      } catch {
        return false;
      }
    });

  // Group menu items by category (using real verified menu items only)
  const menuSectionsMap = new Map<string, typeof INITIAL_MENU_ITEMS>();
  for (const item of INITIAL_MENU_ITEMS) {
    const existing = menuSectionsMap.get(item.category) || [];
    existing.push(item);
    menuSectionsMap.set(item.category, existing);
  }

  const hasMenuSection = Array.from(menuSectionsMap.entries()).map(([catName, items]) => ({
    '@type': 'MenuSection',
    name: catName,
    hasMenuItem: items.map((item) => ({
      '@type': 'MenuItem',
      name: item.name,
      suitableForDiet: item.isVeg
        ? 'https://schema.org/VegetarianDiet'
        : undefined,
      offers: {
        '@type': 'Offer',
        price: String(item.price),
        priceCurrency: 'INR',
      },
    })),
  }));

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      '@id': orgId,
      name: RESTAURANT_INFO.name,
      url: `${baseUrl}/`,
      logo: {
        '@type': 'ImageObject',
        url: logoUrl,
        width: 512,
        height: 286,
      },
      telephone: `+91${RESTAURANT_INFO.phoneRaw}`,
      ...(verifiedEmail ? { email: verifiedEmail } : {}),
      ...(socialUrls.length > 0 ? { sameAs: socialUrls } : {}),
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Rangia Highway, NH-27',
        addressLocality: 'Rangia',
        addressRegion: 'Assam',
        postalCode: '781354',
        addressCountry: 'IN',
      },
    },
    {
      '@type': 'WebSite',
      '@id': websiteId,
      url: `${baseUrl}/`,
      name: RESTAURANT_INFO.name,
      inLanguage: 'en-IN',
      publisher: { '@id': orgId },
    },
    {
      '@type': 'Restaurant',
      '@id': restaurantId,
      name: RESTAURANT_INFO.name,
      url: `${baseUrl}/`,
      image: [
        ogImageUrl,
        ...GALLERY_ITEMS.slice(0, 6).map((g) => `${baseUrl}${g.image}`),
      ],
      logo: logoUrl,
      description:
        'Family restaurant and highway dhaba on NH-27 in Rangia, Kamrup, Assam serving Assamese and North Indian dishes, fresh thalis, clay tandoor breads, outdoor seating, conference hall, and birthday celebration spaces.',
      telephone: `+91${RESTAURANT_INFO.phoneRaw}`,
      ...(verifiedEmail ? { email: verifiedEmail } : {}),
      ...(socialUrls.length > 0 ? { sameAs: socialUrls } : {}),
      hasMap: mapsUrl,
      servesCuisine: ['Assamese', 'North Indian', 'Indian', 'Tandoori', 'Chinese'],
      priceRange: '₹200–₹400',
      paymentAccepted: 'Cash',
      currenciesAccepted: 'INR',
      acceptsReservations: true,
      hasMenu: `${baseUrl}/#menu`,
      potentialAction: {
        '@type': 'ReserveAction',
        target: `${baseUrl}/contact`,
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Rangia Highway, NH-27',
        addressLocality: 'Rangia',
        addressRegion: 'Assam',
        postalCode: '781354',
        addressCountry: 'IN',
      },
      ...(hasVerifiedGeo
        ? {
            geo: {
              '@type': 'GeoCoordinates',
              latitude: latNum,
              longitude: lngNum,
            },
          }
        : {}),
      areaServed: [
        { '@type': 'City', name: 'Rangia' },
        { '@type': 'AdministrativeArea', name: 'Kamrup, Assam' },
      ],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ],
          opens: '08:00',
          closes: '23:30',
        },
      ],
      amenityFeature: [
        { '@type': 'LocationFeatureSpecification', name: 'Free Parking on NH-27', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Family Indoor Dining Hall', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Outdoor Bamboo Gazebo Seating', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Kids Playground & Swings', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Conference & Seminar Hall', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Birthday & Celebration Venue', value: true },
      ],
      parentOrganization: { '@id': orgId },
    },
  ];

  // Add Menu, ImageObjects, and FAQPage on the homepage
  if (route === '/') {
    graph.push({
      '@type': 'Menu',
      '@id': menuId,
      name: 'New Highway Chef Dhaba Menu',
      url: `${baseUrl}/#menu`,
      hasMenuSection,
    });

    graph.push({
      '@type': 'FAQPage',
      '@id': `${baseUrl}/#faq`,
      mainEntity: RESTAURANT_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });

    for (const img of GALLERY_ITEMS.slice(0, 6)) {
      graph.push({
        '@type': 'ImageObject',
        contentUrl: `${baseUrl}${img.image}`,
        name: img.title,
        caption: img.caption,
        width: img.width,
        height: img.height,
        representativeOfPage: img.id === 'g-night-entrance',
      });
    }
  }

  // BreadcrumbList for every public route
  if (route !== '/404') {
    const items: Array<Record<string, unknown>> = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${baseUrl}/`,
      },
    ];
    if (route !== '/') {
      items.push({
        '@type': 'ListItem',
        position: 2,
        name: SEO_ROUTES[route].breadcrumbName,
        item: `${baseUrl}${route}`,
      });
    }
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: items,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * Privacy-friendly conversion event helper.
 * Completely inactive (no network calls, no cookies) unless the owner configures VITE_GA4_MEASUREMENT_ID.
 */
export function trackEvent(
  eventName:
    | 'phone_call_click'
    | 'whatsapp_click'
    | 'menu_view'
    | 'directions_click'
    | 'enquiry_submit',
  params?: Record<string, string | number>
): void {
  if (typeof window === 'undefined') return;
  const gaId = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_GA4_MEASUREMENT_ID;
  if (!gaId) return;
  const w = window as unknown as {
    gtag?: (cmd: string, name: string, opts?: Record<string, string | number>) => void;
  };
  if (typeof w.gtag === 'function') {
    w.gtag('event', eventName, params);
  }
}
