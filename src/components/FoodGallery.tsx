import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X, Expand, Camera } from 'lucide-react';
import { GALLERY_CATEGORIES, GALLERY_ITEMS, GalleryItem } from '../data/restaurantData';
import { motion } from 'motion/react';

interface FoodGalleryProps {
  items?: GalleryItem[];
}

export const FoodGallery: React.FC<FoodGalleryProps> = ({ items }) => {
  const currentList = items && items.length > 0 ? items : GALLERY_ITEMS;
  const [activeFilter, setActiveFilter] = useState<string>('All Photos');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const visibleItems = useMemo(() => {
    if (activeFilter === 'All Photos') return currentList;
    return currentList.filter((item) => item.category === activeFilter);
  }, [activeFilter, currentList]);

  const goNext = useCallback(() => {
    setSelectedIdx((prev) =>
      prev !== null && visibleItems.length > 0 ? (prev + 1) % visibleItems.length : null
    );
  }, [visibleItems.length]);

  const goPrev = useCallback(() => {
    setSelectedIdx((prev) =>
      prev !== null && visibleItems.length > 0
        ? (prev - 1 + visibleItems.length) % visibleItems.length
        : null
    );
  }, [visibleItems.length]);

  // Keyboard navigation & body scroll lock while lightbox is open
  useEffect(() => {
    if (selectedIdx === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIdx(null);
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedIdx, goNext, goPrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const diffX = touchStartX.current - endX;
    const diffY = Math.abs(touchStartY.current - endY);

    // Trigger swipe only if horizontal drag dominates and exceeds 45px
    if (Math.abs(diffX) >= 45 && Math.abs(diffX) > diffY) {
      if (diffX > 0) {
        goNext();
      } else {
        goPrev();
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const activeItem = selectedIdx !== null ? visibleItems[selectedIdx] : null;

  return (
    <section
      id="gallery"
      className="relative py-16 sm:py-24 bg-[#F8F0E9] text-[#633C38] overflow-x-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8C5BE]/50 border border-[#E8C5BE] text-[#C97870] text-xs font-bold tracking-widest uppercase mb-3">
            <Camera className="w-3.5 h-3.5 text-[#C97870]" />
            <span>PHOTO GALLERY</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#633C38] mb-3">
            Explore <span className="text-[#C97870]">Our Dhaba</span>
          </h2>

          <p className="text-sm sm:text-base text-[#8C5752]">
            Experience our ambience, family dining and special celebrations.
          </p>
        </div>

        {/* Category Filter Pills — Horizontally scrollable on mobile */}
        <div
          role="tablist"
          aria-label="Photo gallery categories"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:flex-wrap sm:justify-center mb-8 sm:mb-10"
        >
          {GALLERY_CATEGORIES.map((category) => {
            const isActive = activeFilter === category;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveFilter(category);
                  setSelectedIdx(null);
                }}
                className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold tracking-wide transition-all duration-200 cursor-pointer border ${
                  isActive
                    ? 'bg-[#C97870] text-[#FFFDFC] border-[#C97870] shadow-sm'
                    : 'bg-[#FFFDFC] text-[#633C38] border-[#E8C5BE] hover:border-[#C97870] hover:text-[#C97870]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Handcrafted Masonry Photo Grid (2 cols mobile/tablet, 3 cols desktop) */}
        <motion.div
          key={activeFilter}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="columns-2 lg:columns-3 gap-3 sm:gap-5"
        >
          {visibleItems.map((item, idx) => (
            <motion.figure
              key={item.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.24) }}
              role="button"
              tabIndex={0}
              aria-label={`View ${item.title} (${item.category})`}
              onClick={() => setSelectedIdx(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedIdx(idx);
                }
              }}
              className="group break-inside-avoid mb-3 sm:mb-5 rounded-xl sm:rounded-2xl overflow-hidden border border-[#E8C5BE] hover:border-[#C97870] bg-[#FFFDFC] shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer"
            >
              <div
                className="relative w-full overflow-hidden bg-[#E8C5BE]/20"
                style={
                  item.width && item.height
                    ? { aspectRatio: `${item.width} / ${item.height}` }
                    : undefined
                }
              >
                <img
                  src={item.image}
                  alt={`${item.title} – ${item.category} at New Highway Chef Dhaba, NH-27 Rangia`}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover block group-hover:scale-[1.03] transition-transform duration-500"
                />

                {/* Small subtle category label */}
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FFFDFC]/92 text-[#633C38] border border-[#E8C5BE]/80 text-[10px] sm:text-[11px] font-semibold tracking-tight shadow-xs backdrop-blur-xs">
                  {item.category}
                </span>

                {/* Subtle expand hint on hover */}
                <span
                  aria-hidden="true"
                  className="hidden sm:flex absolute bottom-2.5 right-2.5 p-2 rounded-full bg-[#FFFDFC]/90 text-[#633C38] border border-[#E8C5BE] shadow-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                >
                  <Expand className="w-3.5 h-3.5 text-[#C97870]" />
                </span>
              </div>

              <figcaption className="px-3 py-2.5 sm:px-4 sm:py-3 bg-[#FFFDFC] border-t border-[#E8C5BE]/60">
                <h3 className="text-xs sm:text-sm font-bold text-[#633C38] group-hover:text-[#C97870] transition-colors leading-snug line-clamp-1">
                  {item.title}
                </h3>
                <p className="hidden sm:block text-xs text-[#8C5752] mt-0.5 line-clamp-1">
                  {item.caption}
                </p>
              </figcaption>
            </motion.figure>
          ))}
        </motion.div>
      </div>

      {/* Full-Screen Lightbox Modal */}
      {selectedIdx !== null && activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setSelectedIdx(null)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-[70] bg-[#2A1810]/92 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={() => setSelectedIdx(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 p-2.5 rounded-full bg-[#FFFDFC] text-[#633C38] border border-[#E8C5BE] hover:bg-[#F8F0E9] transition-colors cursor-pointer shadow-lg"
            aria-label="Close gallery viewer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Previous Button */}
          {visibleItems.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-20 p-2.5 sm:p-3 rounded-full bg-[#FFFDFC]/95 text-[#633C38] border border-[#E8C5BE] hover:bg-[#F8F0E9] transition-colors cursor-pointer shadow-lg"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {/* Next Button */}
          {visibleItems.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-20 p-2.5 sm:p-3 rounded-full bg-[#FFFDFC]/95 text-[#633C38] border border-[#E8C5BE] hover:bg-[#F8F0E9] transition-colors cursor-pointer shadow-lg"
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {/* Lightbox Card */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-[#FFFDFC] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#E8C5BE] shadow-2xl flex flex-col max-h-[90vh]"
          >
            <div className="relative flex-1 overflow-hidden flex items-center justify-center bg-[#F8F0E9] p-2 sm:p-4">
              <img
                src={activeItem.image}
                alt={`${activeItem.title} – ${activeItem.category} at New Highway Chef Dhaba, NH-27 Rangia`}
                width={activeItem.width}
                height={activeItem.height}
                className="max-h-[66vh] sm:max-h-[72vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>

            <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#FFFDFC] text-[#633C38] border-t border-[#E8C5BE] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#C97870]">
                    {activeItem.category}
                  </span>
                  <span className="text-[11px] text-[#8C5752]">
                    · {selectedIdx + 1} of {visibleItems.length}
                  </span>
                </div>
                <h3 className="text-sm sm:text-lg font-bold text-[#633C38] truncate">
                  {activeItem.title}
                </h3>
                <p className="text-xs text-[#8C5752] mt-0.5 line-clamp-2">
                  {activeItem.caption}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
