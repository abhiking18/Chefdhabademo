import React from 'react';
import { MapPin, Phone, Clock, ArrowUp, MessageCircle, Lock } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/restaurantData';
import { trackEvent } from '../lib/seoConfig';

interface FooterProps {
  onOpenAdmin?: () => void;
  onNavigate?: (route: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdmin, onNavigate }) => {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(href);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinks = [
    { label: 'Home', href: '/#hero' },
    { label: 'Menu', href: '/#menu' },
    { label: 'Specialties', href: '/#specialties' },
    { label: 'Experience', href: '/#experience' },
    { label: 'Gallery', href: '/#gallery' },
    { label: 'Reviews', href: '/#reviews' },
    { label: 'FAQ', href: '/#faq' },
    { label: 'Location', href: '/#location' },
    { label: 'Contact Us', href: '/contact' },
  ];

  const legalLinks = [
    { label: 'Privacy Policy', href: '/privacy-policy' },
    { label: 'Terms & Conditions', href: '/terms' },
    { label: 'Cookie Policy', href: '/cookie-policy' },
    { label: 'Cancellation & Refund Policy', href: '/refund-policy' },
    { label: 'Disclaimer', href: '/disclaimer' },
  ];

  return (
    <footer className="relative bg-[#633C38] text-[#FFFDFC] pt-16 pb-12 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#E8C5BE]/30">
          {/* Col 1: Wordmark & Summary (4 cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#FFFDFC] p-1 flex items-center justify-center border border-[#E8C5BE] overflow-hidden shrink-0">
                  <img
                    src="/assets/seo/brand-logo.webp"
                    alt="New Highway Chef Dhaba Official Logo"
                    width={40}
                    height={40}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight text-[#FFFDFC]">
                    NEW HIGHWAY CHEF DHABA
                  </h3>
                  <p className="text-[10px] uppercase font-bold tracking-widest text-[#E8C5BE]">
                    NH-27 · Rangia, Assam
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#E8C5BE] leading-relaxed max-w-sm mb-6">
                Taste that lingers. Hospitality that welcomes. Fresh thalis, live charcoal tandoor,
                and authentic Indian roadside dining for families and travelers.
              </p>
            </div>

            {/* Verified Contact Channel */}
            <div className="flex items-center gap-2.5">
              <a
                href={`https://wa.me/91${RESTAURANT_INFO.phoneRaw}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', { location: 'footer' })}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#FFFDFC]/10 text-[#FFFDFC] hover:bg-[#25D366] transition-colors border border-[#E8C5BE]/20 text-xs font-semibold"
                aria-label="Chat with New Highway Chef Dhaba on WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Col 2: Navigation Links (2 cols) */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-[#FFFDFC] mb-4 pb-1 border-b border-[#E8C5BE]/30 inline-block uppercase tracking-wider">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-xs text-[#E8C5BE]">
              {navLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    onClick={(e) => handleNav(e, link.href)}
                    className="hover:text-[#FFFDFC] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Policies & Legal (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-bold text-[#FFFDFC] mb-4 pb-1 border-b border-[#E8C5BE]/30 inline-block uppercase tracking-wider">
              Policies
            </h4>
            <ul className="space-y-2.5 text-xs text-[#E8C5BE]">
              {legalLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    onClick={(e) => handleNav(e, link.href)}
                    className="hover:text-[#FFFDFC] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Direct Contact (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-bold text-[#FFFDFC] mb-4 pb-1 border-b border-[#E8C5BE]/30 inline-block uppercase tracking-wider">
              Direct Contact
            </h4>

            <div className="space-y-3 text-xs text-[#E8C5BE]">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E8C5BE] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-semibold text-[#FFFDFC]">{RESTAURANT_INFO.location}</p>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#E8C5BE] shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${RESTAURANT_INFO.phoneRaw}`}
                  onClick={() => trackEvent('phone_call_click', { location: 'footer' })}
                  className="hover:text-[#FFFDFC] transition-colors font-bold text-[#FFFDFC]"
                >
                  {RESTAURANT_INFO.phone}
                </a>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#E8C5BE] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-semibold">{RESTAURANT_INFO.closingTime} · Cash Only</p>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFDFC]/10 hover:bg-[#C97870] text-[#FFFDFC] text-xs font-bold tracking-wider border border-[#E8C5BE]/30 transition-all cursor-pointer"
              >
                <span>Back to top</span>
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8C5BE]">
          <p>© {new Date().getFullYear()} New Highway Chef Dhaba. All rights reserved.</p>

          <div className="flex items-center gap-4">
            <p>
              Proprietor: <strong className="text-[#FFFDFC] font-bold">Nayan Jyoti Sarma</strong>
            </p>

            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDFC]/10 hover:bg-[#C97870] text-[#FFFDFC] text-xs font-bold border border-[#E8C5BE]/30 transition-all cursor-pointer"
                aria-label="Open owner management studio"
              >
                <Lock className="w-3 h-3 text-[#FFFDFC]" aria-hidden="true" />
                <span>Admin Portal</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
