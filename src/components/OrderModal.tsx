import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Phone,
  MessageCircle,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Info,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  INITIAL_MENU_ITEMS,
  RESTAURANT_INFO,
  type MenuItem,
} from '../data/restaurantData';
import { submitValidatedOrder } from '../services/supabaseService';
import { trackEvent } from '../lib/seoConfig';
import { motion } from 'motion/react';
import { DietaryIcon } from './DietaryIcon';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

type DiningMode = 'Dine-In' | 'Takeaway' | 'Highway Pickup';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  menuItems?: MenuItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

const CLIENT_ID_ALIASES: Record<string, string> = {
  'tr-plain': 'tr-1',
  'tr-butter': 'tr-2',
  'naan-butter': 'tr-3',
  'naan-garlic': 'tr-4',
  'dk-half': 'dk-1-Half',
  'dk-full': 'dk-1-Full',
};

function verifyCartLocally(
  cart: CartItem[],
  catalog: MenuItem[]
): Array<{ id: string; name: string; unitPrice: number; quantity: number; lineTotal: number }> {
  const byId = new Map<string, { id: string; name: string; price: number }>();
  const byName = new Map<string, { id: string; name: string; price: number }>();

  const registerItem = (item: MenuItem) => {
    byId.set(item.id, { id: item.id, name: item.name, price: item.price });
    byName.set(item.name.toLowerCase(), { id: item.id, name: item.name, price: item.price });
    if (item.halfPrice) {
      byId.set(`${item.id}-Half`, {
        id: `${item.id}-Half`,
        name: `${item.name} (Half)`,
        price: item.halfPrice,
      });
      byId.set(`${item.id}-Full`, {
        id: `${item.id}-Full`,
        name: `${item.name} (Full)`,
        price: item.price,
      });
      byName.set(`${item.name} (half)`.toLowerCase(), {
        id: `${item.id}-Half`,
        name: `${item.name} (Half)`,
        price: item.halfPrice,
      });
      byName.set(`${item.name} (full)`.toLowerCase(), {
        id: `${item.id}-Full`,
        name: `${item.name} (Full)`,
        price: item.price,
      });
    }
  };

  INITIAL_MENU_ITEMS.forEach(registerItem);
  catalog.forEach(registerItem);

  return cart.map((cartItem) => {
    const mappedId = CLIENT_ID_ALIASES[cartItem.id] || cartItem.id;
    const match =
      byId.get(mappedId) || byName.get(cartItem.name.trim().toLowerCase());
    const unitPrice = match ? match.price : Math.max(1, Number(cartItem.price) || 0);
    const qty = Math.max(1, Math.min(50, Math.round(Number(cartItem.quantity) || 1)));
    const finalName = match ? match.name : cartItem.name;
    return {
      id: match ? match.id : cartItem.id,
      name: finalName,
      unitPrice,
      quantity: qty,
      lineTotal: unitPrice * qty,
    };
  });
}

export const OrderModal: React.FC<OrderModalProps> = ({
  isOpen,
  onClose,
  cart,
  menuItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [diningMode, setDiningMode] = useState<DiningMode>('Takeaway');
  const [customerNote, setCustomerNote] = useState('');
  const [orderStatus, setOrderStatus] = useState<{
    type: 'success' | 'error';
    text: string;
    orderRef?: string;
    whatsappUrl?: string;
  } | null>(null);
  const orderKeyRef = useRef<string>(`ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const activeCatalog = useMemo(
    () => (menuItems && menuItems.length > 0 ? menuItems : INITIAL_MENU_ITEMS),
    [menuItems]
  );

  // Reset idempotency key and status when cart changes
  useEffect(() => {
    orderKeyRef.current = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setOrderStatus(null);
  }, [cart]);

  // Escape-to-close & body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const verifiedLocalItems = verifyCartLocally(cart, activeCatalog);
  const totalAmount = verifiedLocalItems.reduce((acc, item) => acc + item.lineTotal, 0);

  const buildWhatsappUrl = (
    itemsList: Array<{ name: string; quantity: number; lineTotal: number }>,
    verifiedTotal: number,
    orderRef?: string
  ) => {
    let message = RESTAURANT_INFO.whatsappPrefilledMessage;
    if (itemsList.length > 0) {
      const formattedItems = itemsList
        .map((item, index) => `${index + 1}. ${item.name} x ${item.quantity} — ₹${item.lineTotal}`)
        .join('\n');
      const cleanNote = customerNote.trim().replace(/[\r\n]+/g, ' ');
      const lines = [
        '*New Order - New Highway Chef Dhaba*',
        orderRef ? `Order Ref: ${orderRef}` : '',
        `Order Type: ${diningMode}`,
        '',
        '*Items Ordered:*',
        formattedItems,
        '',
        `*Estimated Total: ₹${verifiedTotal}*`,
        'Payment: Cash Only at Counter',
        cleanNote ? `Note: ${cleanNote}` : '',
        '',
        'Please confirm availability and preparation time. Thank you!',
      ].filter((line, idx, arr) => {
        if (line !== '') return true;
        return idx > 0 && arr[idx - 1] !== '';
      });
      message = lines.join('\n');
    }
    return `https://wa.me/${RESTAURANT_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
  };

  const launchWhatsApp = (url: string) => {
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const openedWindow = window.open(url, '_blank', 'noopener,noreferrer');
    if (!openedWindow && isMobile) {
      window.location.href = url;
    }
  };

  const handleWhatsAppOrder = async () => {
    if (submitting) return;
    setOrderStatus(null);

    if (cart.length === 0) {
      trackEvent('whatsapp_click', { location: 'order_modal_empty' });
      const url = buildWhatsappUrl([], 0);
      setOrderStatus({
        type: 'success',
        text: 'Opening WhatsApp to chat with New Highway Chef Dhaba.',
        whatsappUrl: url,
      });
      launchWhatsApp(url);
      return;
    }

    const cleanNote = customerNote.trim();
    if (/\b(?:\d[ -]*?){13,19}\b/.test(cleanNote)) {
      setOrderStatus({
        type: 'error',
        text: 'For your safety, please do not enter card numbers, CVVs, or UPI PINs.',
      });
      return;
    }

    const notesPayload = [diningMode, cleanNote].filter(Boolean).join(' | ');

    setSubmitting(true);
    const result = await submitValidatedOrder({
      clientOrderId: orderKeyRef.current,
      customerName: 'Website Guest',
      phone: 'WhatsApp Direct',
      items: verifiedLocalItems.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.unitPrice,
        quantity: i.quantity,
      })),
      notes: notesPayload,
    });
    setSubmitting(false);

    if (!result.success && result.rejectedInput) {
      setOrderStatus({
        type: 'error',
        text: result.error || 'Please check your order items and try again.',
      });
      return;
    }

    const finalItems =
      result.success && result.items && result.items.length > 0
        ? result.items.map((i) => ({
            name: i.name,
            quantity: i.quantity,
            lineTotal: i.lineTotal,
          }))
        : verifiedLocalItems.map((i) => ({
            name: i.name,
            quantity: i.quantity,
            lineTotal: i.lineTotal,
          }));

    const finalTotal =
      result.success && typeof result.totalAmount === 'number'
        ? result.totalAmount
        : totalAmount;

    const finalRef =
      result.success && result.orderRef
        ? result.orderRef
        : `NHCD-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    const whatsappUrl = buildWhatsappUrl(finalItems, finalTotal, finalRef);

    setOrderStatus({
      type: 'success',
      text: 'Order summary ready! Opening WhatsApp now.',
      orderRef: finalRef,
      whatsappUrl,
    });

    trackEvent('whatsapp_click', { location: 'order_modal_cart', items: finalItems.length });
    launchWhatsApp(whatsappUrl);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#633C38]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg box-border bg-[#FFFDFC] rounded-3xl overflow-hidden border border-[#E8C5BE] shadow-2xl flex flex-col max-h-[92dvh] text-[#633C38]"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-6 bg-[#F8F0E9] text-[#633C38] flex items-center justify-between gap-3 border-b border-[#E8C5BE]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#C97870] text-[#FFFDFC] flex items-center justify-center font-bold shadow-md shrink-0">
              <ShoppingBag className="w-5 h-5 text-[#FFFDFC]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="order-modal-title" className="text-base sm:text-xl font-bold truncate">
                Your Dhaba Order
              </h3>
              <p className="text-xs text-[#8C5752] truncate">
                Direct WhatsApp &amp; Highway Kitchen Order
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#E8C5BE]/40 text-[#8C5752] hover:text-[#633C38] transition-colors cursor-pointer shrink-0"
            aria-label="Close order dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden flex-1 space-y-5">
          {/* Information Notice */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] flex items-start gap-2.5 text-xs text-[#8C5752] leading-relaxed">
            <Info className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Dishes are cooked fresh to order on live clay tandoors and cast-iron tawas. Payment is
              accepted in person (Cash Only at counter).
            </span>
          </div>

          {/* Selected Dishes Tray */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h4 className="text-sm sm:text-base font-bold text-[#633C38]">
                Selected Items ({cart.reduce((a, b) => a + b.quantity, 0)})
              </h4>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs text-[#C97870] hover:underline font-bold cursor-pointer shrink-0"
                >
                  Clear all
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-7 px-4 bg-[#F8F0E9] rounded-2xl border border-dashed border-[#E8C5BE]">
                <p className="text-sm text-[#633C38] font-bold">Your cart is empty</p>
                <p className="text-xs text-[#8C5752] mt-1">
                  Explore our menu and click &ldquo;+ Add&rdquo;, or order directly on WhatsApp
                  below.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-0.5">
                {verifiedLocalItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-3 sm:p-3.5 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] text-sm"
                  >
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <DietaryIcon
                          isVeg={
                            !item.name.toLowerCase().includes('chicken') &&
                            !item.name.toLowerCase().includes('duck') &&
                            !item.name.toLowerCase().includes('fish') &&
                            !item.name.toLowerCase().includes('mutton') &&
                            !item.name.toLowerCase().includes('egg') &&
                            !item.name.toLowerCase().includes('prawn')
                          }
                          className="w-3.5 h-3.5 shrink-0"
                        />
                        <p className="font-bold text-[#633C38] truncate text-xs sm:text-sm">
                          {item.name}
                        </p>
                      </div>
                      <p className="text-xs text-[#C97870] font-bold mt-0.5">
                        ₹{item.unitPrice} each
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      <div className="flex items-center gap-1 sm:gap-1.5 bg-[#FFFDFC] rounded-full p-1 border border-[#E8C5BE]">
                        <button
                          type="button"
                          onClick={() => {
                            const orig = cart.find(
                              (c) =>
                                c.id === item.id ||
                                (CLIENT_ID_ALIASES[c.id] || c.id) === item.id ||
                                c.name.toLowerCase() === item.name.toLowerCase()
                            );
                            if (orig) onUpdateQuantity(orig.id, -1);
                          }}
                          className="w-6 h-6 rounded-full bg-[#E8C5BE] flex items-center justify-center text-[#633C38] hover:bg-[#C97870] hover:text-[#FFFDFC] transition-colors cursor-pointer"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold text-[#633C38]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const orig = cart.find(
                              (c) =>
                                c.id === item.id ||
                                (CLIENT_ID_ALIASES[c.id] || c.id) === item.id ||
                                c.name.toLowerCase() === item.name.toLowerCase()
                            );
                            if (orig) onUpdateQuantity(orig.id, 1);
                          }}
                          className="w-6 h-6 rounded-full bg-[#E8C5BE] flex items-center justify-center text-[#633C38] hover:bg-[#C97870] hover:text-[#FFFDFC] transition-colors cursor-pointer"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const orig = cart.find(
                            (c) =>
                              c.id === item.id ||
                              (CLIENT_ID_ALIASES[c.id] || c.id) === item.id ||
                              c.name.toLowerCase() === item.name.toLowerCase()
                          );
                          if (orig) onRemoveItem(orig.id);
                        }}
                        className="p-1.5 text-[#8C5752] hover:text-[#C97870] transition-colors cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Subtotal */}
            {cart.length > 0 && (
              <div className="flex items-center justify-between pt-3 px-1 text-sm sm:text-base font-bold text-[#633C38]">
                <span>Estimated Total</span>
                <span className="text-[#C97870] text-lg sm:text-xl font-bold">₹{totalAmount}</span>
              </div>
            )}
          </div>

          {/* Dining Mode & Optional Note */}
          {cart.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Takeaway', 'Dine-In', 'Highway Pickup'] as DiningMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDiningMode(mode)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                      diningMode === mode
                        ? 'bg-[#633C38] text-[#FFFDFC] border-[#633C38]'
                        : 'bg-[#F8F0E9] text-[#633C38] border-[#E8C5BE] hover:border-[#C97870]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <input
                type="text"
                maxLength={120}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Optional note (e.g. spice level, arrival in 15 mins)"
                aria-label="Optional cooking or arrival note"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F0E9] border border-[#E8C5BE] text-xs text-[#633C38] placeholder-[#8C5752]/70 focus:outline-none focus:border-[#C97870]"
              />
            </div>
          )}

          {orderStatus && (
            <div
              role="status"
              aria-live="polite"
              className="p-3.5 rounded-2xl bg-[#F8F0E9] border border-[#C97870] flex items-start gap-2.5 text-xs text-[#633C38]"
            >
              {orderStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#25D366] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{orderStatus.text}</p>
                {orderStatus.orderRef && (
                  <p className="text-[11px] text-[#8C5752] mt-0.5">
                    Reference: <strong className="text-[#633C38]">{orderStatus.orderRef}</strong>
                  </p>
                )}
                {orderStatus.whatsappUrl && (
                  <a
                    href={orderStatus.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1fb858] text-white font-bold text-[11px] uppercase tracking-wider shadow-sm"
                  >
                    <span>Open WhatsApp Now</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Action Order Buttons */}
          <div className="space-y-3 pt-1">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              onClick={handleWhatsAppOrder}
              className="w-full py-3.5 px-4 sm:px-6 rounded-full bg-[#C97870] hover:bg-[#b5655d] disabled:opacity-60 text-[#FFFDFC] font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer text-center"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {submitting
                  ? 'Preparing Order...'
                  : cart.length > 0
                  ? 'Send Order on WhatsApp'
                  : 'Order via WhatsApp'}
              </span>
            </motion.button>

            <motion.a
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              href={`tel:${RESTAURANT_INFO.phoneRaw}`}
              onClick={() => trackEvent('phone_call_click', { location: 'order_modal' })}
              className="w-full py-3.5 px-4 sm:px-6 rounded-full bg-[#FFFDFC] hover:bg-[#F8F0E9] text-[#633C38] font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 border border-[#E8C5BE] transition-all shadow-sm text-center"
            >
              <Phone className="w-4 h-4 text-[#C97870] shrink-0" aria-hidden="true" />
              <span className="truncate">Call to Order: {RESTAURANT_INFO.phone}</span>
            </motion.a>
          </div>

          {/* Payment and Hours Reminder */}
          <div className="text-center text-xs text-[#8C5752]">
            <p>Cash Only at counter · Open Daily till 11:30 PM</p>
            <p className="mt-0.5 text-[11px] text-[#8C5752]/80">NH-27 Rangia, Assam 781354</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
