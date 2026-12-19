import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { RESTAURANT_FAQS } from '../lib/seoConfig';
import { motion, AnimatePresence } from 'motion/react';

interface FaqSectionProps {
  onNavigate?: (route: string) => void;
}

export const FaqSection: React.FC<FaqSectionProps> = ({ onNavigate }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleIndex = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative py-20 sm:py-24 bg-[#F8F0E9] text-[#633C38] overflow-hidden"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8C5BE]/50 border border-[#E8C5BE] text-[#C97870] text-xs font-bold tracking-widest uppercase mb-3">
            <HelpCircle className="w-3.5 h-3.5 text-[#C97870]" aria-hidden="true" />
            <span>FREQUENTLY ASKED</span>
          </div>

          <h2
            id="faq-heading"
            className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#633C38] mb-3"
          >
            Quick <span className="text-[#C97870]">Answers</span> Before You Visit
          </h2>

          <p className="text-sm sm:text-base text-[#8C5752]">
            Helpful details about our NH-27 Rangia location, menu, timings, parking, and event
            bookings.
          </p>
        </div>

        {/* Accessible Accordion */}
        <div className="space-y-3">
          {RESTAURANT_FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            const buttonId = `faq-trigger-${idx}`;

            return (
              <div
                key={item.question}
                className="bg-[#FFFDFC] border border-[#E8C5BE] rounded-2xl overflow-hidden shadow-xs transition-colors"
              >
                <h3 className="m-0">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleIndex(idx)}
                    className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 text-sm sm:text-base font-bold text-[#633C38] hover:text-[#C97870] transition-colors cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#C97870] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-5 pt-0 text-xs sm:text-sm text-[#8C5752] leading-relaxed border-t border-[#E8C5BE]/50">
                        <p className="pt-3">{item.answer}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Helpful Internal Links */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm font-semibold text-[#633C38]">
          <a
            href="/#menu"
            onClick={(e) => handleLinkClick(e, '/#menu')}
            className="text-[#C97870] hover:underline"
          >
            View Full Menu
          </a>
          <span className="text-[#E8C5BE]" aria-hidden="true">
            •
          </span>
          <a
            href="/#gallery"
            onClick={(e) => handleLinkClick(e, '/#gallery')}
            className="text-[#C97870] hover:underline"
          >
            Explore Photo Gallery
          </a>
          <span className="text-[#E8C5BE]" aria-hidden="true">
            •
          </span>
          <a
            href="/contact"
            onClick={(e) => handleLinkClick(e, '/contact')}
            className="text-[#C97870] hover:underline"
          >
            Contact &amp; Event Bookings
          </a>
        </div>
      </div>
    </section>
  );
};
