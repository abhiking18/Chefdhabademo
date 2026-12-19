import React, { useState, useEffect, useRef } from 'react';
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
} from 'lucide-react';
import { RESTAURANT_INFO } from '../data/restaurantData';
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

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [orderStatus, setOrderStatus] = useState<{
    type: 'success' | 'error';
    text: string;
    orderRef?: string;
  } | null>(null);
  const orderKeyRef = useRef<string>(`ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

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

  const totalAmount = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const buildWhatsappUrl = (
    itemsList: Array<{ name: string; quantity: number; lineTotal: number }>,
    verifiedTotal: number,
    orderRef?: string
  ) => {
    let message = RESTAURANT_INFO.whatsappPrefilledMessage;
    if (itemsList.length > 0) {
      const formattedItems = itemsList
        .map((item) => `• ${item.name} x${item.quantity} (₹${item.lineTotal})`)
        .join('\n');
      const refLine = orderRef ? `Order Ref: ${orderRef}\n\n` : '';
      message = `Hello New Highway Chef Dhaba, I would like to place an order for:\n\n${refLine}${formattedItems}\n\nEstimated Total: ₹${verifiedTotal}\n\nPlease confirm availability and preparation time. Thank you!`;
    }
    return `https://wa.me/91${RESTAURANT_INFO.phoneRaw}?text=${encodeURIComponent(message)}`;
  };

  const handleWhatsAppOrder = async () => {
    if (submitting) return;
    setOrderStatus(null);

    if (cart.length === 0) {
      trackEvent('whatsapp_click', { location: 'order_modal_empty' });
      const url = buildWhatsappUrl([], 0);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.click();
      return;
    }

    setSubmitting(true);
    const result = await submitValidatedOrder({
      clientOrderId: orderKeyRef.current,
      customerName: 'Website Guest',
      phone: 'WhatsApp Direct',
      items: cart,
    });
    setSubmitting(false);

    if (!result.success) {
      setOrderStatus({
        type: 'error',
        text:
          result.error ||
          'Could not verify your order right now. Please call the kitchen directly.',
      });
      return;
    }

    const verifiedItems = (result.items || []).map((i) => ({
      name: i.name,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    }));
    const verifiedTotal = result.totalAmount ?? totalAmount;

    setOrderStatus({
      type: 'success',
      text: 'Prices verified. Opening WhatsApp with your order summary.',
      orderRef: result.orderRef,
    });

    trackEvent('whatsapp_click', { location: 'order_modal_cart', items: verifiedItems.length });
    const url = buildWhatsappUrl(verifiedItems, verifiedTotal, result.orderRef);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#633C38]/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#FFFDFC] rounded-3xl overflow-hidden border border-[#E8C5BE] shadow-2xl flex flex-col max-h-[90vh] text-[#633C38]"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-[#F8F0E9] text-[#633C38] flex items-center justify-between border-b border-[#E8C5BE]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#C97870] text-[#FFFDFC] flex items-center justify-center font-bold shadow-md">
              <ShoppingBag className="w-5 h-5 text-[#FFFDFC]" aria-hidden="true" />
            </div>
            <div>
              <h3 id="order-modal-title" className="text-lg sm:text-xl font-bold">
                Your Dhaba Order
              </h3>
              <p className="text-xs text-[#8C5752]">Direct WhatsApp &amp; Highway Kitchen Order</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#E8C5BE]/40 text-[#8C5752] hover:text-[#633C38] transition-colors cursor-pointer"
            aria-label="Close order dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Information Notice */}
          <div className="p-4 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] flex items-start gap-3 text-xs text-[#8C5752]">
            <Info className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              All dishes are cooked fresh to order on live clay tandoors and cast-iron tawas. Prices
              are verified before preparing your WhatsApp summary. Payment is accepted in person
              (Cash Only at counter).
            </span>
          </div>

          {/* Selected Dishes Tray */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-base font-bold text-[#633C38]">
                Selected Items ({cart.reduce((a, b) => a + b.quantity, 0)})
              </h4>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs text-[#C97870] hover:underline font-bold cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-8 px-4 bg-[#F8F0E9] rounded-2xl border border-dashed border-[#E8C5BE]">
                <p className="text-sm text-[#633C38] font-bold">Your cart is empty</p>
                <p className="text-xs text-[#8C5752] mt-1">
                  Explore our menu and click &ldquo;+ Add&rdquo;, or order directly on WhatsApp
                  below.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] text-sm"
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <DietaryIcon
                          isVeg={
                            !item.name.toLowerCase().includes('chicken') &&
                            !item.name.toLowerCase().includes('duck') &&
                            !item.name.toLowerCase().includes('fish') &&
                            !item.name.toLowerCase().includes('mutton') &&
                            !item.name.toLowerCase().includes('egg') &&
                            !item.name.toLowerCase().includes('prawn')
                          }
                          className="w-3.5 h-3.5"
                        />
                        <p className="font-bold text-[#633C38] truncate">{item.name}</p>
                      </div>
                      <p className="text-xs text-[#C97870] font-bold mt-0.5">₹{item.price} each</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 bg-[#FFFDFC] rounded-full p-1 border border-[#E8C5BE]">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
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
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="w-6 h-6 rounded-full bg-[#E8C5BE] flex items-center justify-center text-[#633C38] hover:bg-[#C97870] hover:text-[#FFFDFC] transition-colors cursor-pointer"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1.5 text-[#8C5752] hover:text-[#C97870] transition-colors cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Subtotal */}
                <div className="flex items-center justify-between pt-3 px-2 text-base font-bold text-[#633C38]">
                  <span>Estimated Total</span>
                  <span className="text-[#C97870] text-xl font-bold">₹{totalAmount}</span>
                </div>
              </div>
            )}
          </div>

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
              <div>
                <p className="font-semibold">{orderStatus.text}</p>
                {orderStatus.orderRef && (
                  <p className="text-[11px] text-[#8C5752] mt-0.5">
                    Reference: <strong className="text-[#633C38]">{orderStatus.orderRef}</strong>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Action Order Buttons */}
          <div className="space-y-3 pt-2">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              onClick={handleWhatsAppOrder}
              className="w-full py-3.5 px-6 rounded-full bg-[#C97870] hover:bg-[#b5655d] disabled:opacity-60 text-[#FFFDFC] font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-md transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366]" aria-hidden="true" />
              <span>
                {submitting
                  ? 'Verifying Order...'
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
              className="w-full py-3.5 px-6 rounded-full bg-[#FFFDFC] hover:bg-[#F8F0E9] text-[#633C38] font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 border border-[#E8C5BE] transition-all shadow-sm"
            >
              <Phone className="w-4 h-4 text-[#C97870]" aria-hidden="true" />
              <span>Call to Order: {RESTAURANT_INFO.phone}</span>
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
