import React, { useState, useRef } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Cookie,
  RefreshCcw,
  Phone,
  MapPin,
  Clock,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  Send,
  Info,
  Home,
  UtensilsCrossed,
} from 'lucide-react';
import { RESTAURANT_INFO } from '../data/restaurantData';
import { trackEvent } from '../lib/seoConfig';

export type AppRoute =
  | '/'
  | '/privacy-policy'
  | '/terms'
  | '/cookie-policy'
  | '/refund-policy'
  | '/contact'
  | '/disclaimer'
  | '/404';

interface LegalPageLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onNavigate: (route: string) => void;
  children: React.ReactNode;
}

const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({
  badge,
  title,
  subtitle,
  icon,
  onNavigate,
  children,
}) => {
  return (
    <section className="py-12 sm:py-16 bg-[#F8F0E9] text-[#633C38] min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-[#8C5752] flex items-center gap-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-[#C97870] transition-colors font-medium"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-[#633C38] font-semibold">
            {title}
          </span>
        </nav>

        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#633C38] hover:text-[#C97870] mb-6 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="bg-[#FFFDFC] border border-[#E8C5BE] rounded-3xl p-6 sm:p-10 shadow-sm">
          <div className="pb-6 mb-8 border-b border-[#E8C5BE]">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8C5BE]/50 border border-[#E8C5BE] text-[#C97870] text-xs font-bold tracking-widest uppercase mb-4">
              {icon}
              <span>{badge}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#633C38]">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-[#8C5752] mt-2 leading-relaxed">
              {subtitle}
            </p>
            <p className="text-xs text-[#8C5752] mt-3 font-medium">
              Last updated: December 19, 2026
            </p>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-[#633C38]">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};

const PolicySection: React.FC<{ heading: string; children: React.ReactNode }> = ({
  heading,
  children,
}) => (
  <div>
    <h2 className="text-lg font-bold text-[#633C38] mb-2">{heading}</h2>
    <div className="space-y-2 text-[#8C5752]">{children}</div>
  </div>
);

const OwnerReviewNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="p-4 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] flex items-start gap-3 text-xs text-[#633C38]">
    <Info className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
    <span>{children}</span>
  </div>
);

export const PrivacyPolicyPage: React.FC<{ onNavigate: (route: string) => void }> = ({
  onNavigate,
}) => (
  <LegalPageLayout
    badge="PRIVACY"
    title="Privacy Policy"
    subtitle="How New Highway Chef Dhaba respects and protects your personal information."
    icon={<ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />}
    onNavigate={onNavigate}
  >
    <PolicySection heading="1. Who We Are">
      <p>
        This website is operated by <strong>{RESTAURANT_INFO.name}</strong>, located at{' '}
        {RESTAURANT_INFO.location}. We follow privacy-by-design principles consistent with
        applicable Indian data protection laws, including the Digital Personal Data Protection Act,
        2023.
      </p>
    </PolicySection>

    <PolicySection heading="2. Information We Collect">
      <p>
        You can browse our menu, photographs, and location details without creating an account or
        submitting personal information. We only process information you choose to send us:
      </p>
      <ul className="list-disc pl-5 space-y-1">
        <li>
          <strong>Order Preparation Details:</strong> When you prepare a takeaway or WhatsApp order,
          selected dish items and quantities are validated on our server and formatted into a
          WhatsApp message you control before sending.
        </li>
        <li>
          <strong>Contact &amp; Booking Enquiries:</strong> Name, phone number or email address,
          enquiry category, and message submitted voluntarily through the Contact Us form.
        </li>
        <li>
          <strong>Security &amp; Rate Limiting:</strong> To prevent spam and abuse, our server uses
          short-lived, one-way hashed request counters in memory without storing raw visitor IP
          addresses or building tracking profiles.
        </li>
      </ul>
    </PolicySection>

    <PolicySection heading="3. What We Do Not Collect">
      <ul className="list-disc pl-5 space-y-1">
        <li>We do not collect or store debit/credit card numbers, CVVs, or UPI PINs.</li>
        <li>We do not use advertising cookies, cross-site tracking pixels, or device fingerprinting.</li>
        <li>We do not sell or rent customer contact details to third parties.</li>
      </ul>
    </PolicySection>

    <PolicySection heading="4. Third-Party Services & Links">
      <p>
        Our website includes optional links to external services such as <strong>WhatsApp</strong>{' '}
        (for direct messaging/ordering) and <strong>Google Maps</strong> (for embedded directions).
        When you interact with those services, their respective privacy policies apply.
      </p>
    </PolicySection>

    <PolicySection heading="5. Data Security & Retention">
      <p>
        All website traffic is protected using HTTPS encryption and modern browser security
        headers. Enquiry records are retained only as long as reasonably needed to respond to your
        request or fulfill applicable record-keeping obligations.
      </p>
    </PolicySection>

    <PolicySection heading="6. Your Rights & Contact">
      <p>
        You may request access to, correction of, or deletion of personal information you submitted
        to us by calling <strong>{RESTAURANT_INFO.phone}</strong> or using our{' '}
        <button
          type="button"
          onClick={() => onNavigate('/contact')}
          className="text-[#C97870] font-semibold underline cursor-pointer"
        >
          Contact Us
        </button>{' '}
        page.
      </p>
    </PolicySection>

    <OwnerReviewNote>
      <strong>Owner Approval Note:</strong> Please review and confirm whether you wish to publish
      a dedicated business email address, legal entity/GST registration name, and designated
      Grievance Officer contact here before launching publicly.
    </OwnerReviewNote>
  </LegalPageLayout>
);

export const TermsPage: React.FC<{ onNavigate: (route: string) => void }> = ({ onNavigate }) => (
  <LegalPageLayout
    badge="TERMS"
    title="Terms & Conditions"
    subtitle="Simple, fair terms for browsing, dining, and placing orders with New Highway Chef Dhaba."
    icon={<FileText className="w-3.5 h-3.5" aria-hidden="true" />}
    onNavigate={onNavigate}
  >
    <PolicySection heading="1. General Use">
      <p>
        By accessing this website, you agree to use it lawfully for viewing our menu, restaurant
        information, photo gallery, and placing genuine food or event enquiries.
      </p>
    </PolicySection>

    <PolicySection heading="2. Menu, Pricing & Availability">
      <p>
        Menu descriptions, dishes, and prices are displayed in Indian Rupees (₹) and are subject to
        seasonal availability and updates. For orders initiated through this website, our server
        verifies item prices against our current menu list, and final confirmation is provided by
        the kitchen team when confirming your order on WhatsApp or by phone.
      </p>
    </PolicySection>

    <PolicySection heading="3. Orders & Payment">
      <p>
        This website does not currently process online card, net-banking, or UPI gateway payments.
        Orders arranged via WhatsApp or phone are confirmed directly by our staff, and payment is
        accepted at the restaurant counter (currently Cash Only as displayed on the site).
      </p>
    </PolicySection>

    <PolicySection heading="4. Table, Party & Event Enquiries">
      <p>
        Submitting an enquiry through our Contact Us form does not automatically confirm a booking.
        Reservations for birthday celebrations, family gatherings, or the conference hall are only
        confirmed after direct approval from restaurant management.
      </p>
    </PolicySection>

    <PolicySection heading="5. Intellectual Property">
      <p>
        The restaurant name, logo, original photographs, and written menu content on this website
        belong to {RESTAURANT_INFO.name} and may not be copied or republished for commercial use
        without permission.
      </p>
    </PolicySection>

    <PolicySection heading="6. Governing Law">
      <p>
        These terms are governed by the applicable laws of India. Any disputes relating to services
        provided at our Rangia premises fall under the jurisdiction of the appropriate courts in
        Assam.
      </p>
    </PolicySection>

    <OwnerReviewNote>
      <strong>Owner Approval Note:</strong> Please confirm applicable local business terms, GST
      invoicing applicability, and any event/conference hall booking terms prior to formal legal
      adoption.
    </OwnerReviewNote>
  </LegalPageLayout>
);

export const CookiePolicyPage: React.FC<{ onNavigate: (route: string) => void }> = ({
  onNavigate,
}) => (
  <LegalPageLayout
    badge="PRIVACY & COOKIES"
    title="Cookie Policy"
    subtitle="Verified details about cookies and browser storage used on this website."
    icon={<Cookie className="w-3.5 h-3.5" aria-hidden="true" />}
    onNavigate={onNavigate}
  >
    <PolicySection heading="1. Our Cookie-Free Approach">
      <p>
        Based on our technical audit, this website does <strong>not</strong> install tracking
        cookies, advertising cookies, analytics cookies, or third-party behavioural trackers. We do
        not store customer login state or personal data in browser <code>localStorage</code> or{' '}
        <code>sessionStorage</code>.
      </p>
    </PolicySection>

    <PolicySection heading="2. Why There Is No Cookie Popup">
      <p>
        Because we do not deploy non-essential cookies or behavioural tracking scripts, we do not
        interrupt your visit with an unnecessary cookie consent banner.
      </p>
    </PolicySection>

    <PolicySection heading="3. Temporary In-Memory Functionality">
      <p>
        Your selected cart items and navigation state are kept strictly in temporary page memory
        while you browse and are cleared when you close or reload the page. Administrator sessions
        (used exclusively by restaurant management) are held in memory only and expire
        automatically.
      </p>
    </PolicySection>

    <PolicySection heading="4. Third-Party Embedded Content">
      <p>
        Our Location section embeds a Google Maps frame to help you find directions to our NH-27
        Rangia location. Google may apply its own cookies or technical storage inside that map
        frame under Google&apos;s privacy policy.
      </p>
    </PolicySection>

    <PolicySection heading="5. Future Changes">
      <p>
        If optional analytics, payment gateways, or non-essential cookies are introduced in the
        future, we will update this policy and ask for appropriate visitor consent before enabling
        them.
      </p>
    </PolicySection>
  </LegalPageLayout>
);

export const RefundPolicyPage: React.FC<{ onNavigate: (route: string) => void }> = ({
  onNavigate,
}) => (
  <LegalPageLayout
    badge="CANCELLATION & REFUND"
    title="Cancellation & Refund Policy"
    subtitle="Clear guidance on cancelling orders or resolving billing concerns."
    icon={<RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />}
    onNavigate={onNavigate}
  >
    <PolicySection heading="1. Direct Ordering (No Online Prepayment)">
      <p>
        Because orders arranged through this website are finalized over WhatsApp or phone and paid
        in person at our counter (Cash Only), no online card or digital wallet payments are
        collected directly through the website.
      </p>
    </PolicySection>

    <PolicySection heading="2. Cancelling a Takeaway or Dine-In Order">
      <p>
        As dishes are cooked fresh to order on our clay tandoors and kitchen stoves, please call{' '}
        <strong>{RESTAURANT_INFO.phone}</strong> immediately if you need to change or cancel a
        confirmed order before food preparation begins.
      </p>
    </PolicySection>

    <PolicySection heading="3. Order Issues & Quality Concerns">
      <p>
        If there is an error with an item you ordered or a concern regarding food quality, please
        speak directly with the counter manager at the restaurant or call{' '}
        <strong>{RESTAURANT_INFO.phone}</strong> during opening hours so we can resolve the issue
        promptly and fairly.
      </p>
    </PolicySection>

    <PolicySection heading="4. Events & Group Bookings">
      <p>
        Any advance payment, cancellation window, or refund terms for private birthday parties,
        family banquets, or conference hall bookings are agreed directly with management at the
        time of booking.
      </p>
    </PolicySection>

    <OwnerReviewNote>
      <strong>Owner Approval Note:</strong> No specific online refund window or event deposit
      deduction rules have been invented here. Please confirm your exact cancellation cutoff time
      and event deposit policy before publishing if you begin accepting advance online payments.
    </OwnerReviewNote>
  </LegalPageLayout>
);

export const DisclaimerPage: React.FC<{ onNavigate: (route: string) => void }> = ({
  onNavigate,
}) => (
  <LegalPageLayout
    badge="DISCLAIMER"
    title="Disclaimer"
    subtitle="Important information regarding menu items, allergens, third-party links, and restaurant details."
    icon={<AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
    onNavigate={onNavigate}
  >
    <PolicySection heading="1. Menu Accuracy & Food Allergens">
      <p>
        We strive to keep menu details, vegetarian/non-vegetarian labels, and prices accurate and
        up to date. However, because our kitchen prepares both vegetarian and non-vegetarian dishes,
        guests with severe food allergies or dietary restrictions should inform our staff directly
        before ordering.
      </p>
    </PolicySection>

    <PolicySection heading="2. Photographs & Ambience">
      <p>
        Gallery photographs represent our restaurant spaces, dining halls, outdoor seating, and
        celebration setups. Actual table arrangements, lighting, and seasonal decorations may vary
        at the time of your visit.
      </p>
    </PolicySection>

    <PolicySection heading="3. External Links">
      <p>
        Links to WhatsApp and Google Maps are provided for visitor convenience. {RESTAURANT_INFO.name}{' '}
        is not responsible for the availability, content, or policies of external websites or apps.
      </p>
    </PolicySection>

    <PolicySection heading="4. Opening Hours & Availability">
      <p>
        Displayed opening hours ({RESTAURANT_INFO.closingTime}) may occasionally change due to
        local festivals, weather conditions, or highway maintenance. Please call ahead for late-night
        visits or large group seating.
      </p>
    </PolicySection>

    <OwnerReviewNote>
      <strong>Owner Approval Note:</strong> Please provide your verified FSSAI Licence Number (and
      any other applicable statutory registration numbers) if you would like them displayed in the
      website footer and legal pages.
    </OwnerReviewNote>
  </LegalPageLayout>
);

export const ContactPage: React.FC<{ onNavigate: (route: string) => void }> = ({ onNavigate }) => {
  const formLoadedAtRef = useRef<number>(Date.now());
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] = useState('General Enquiry');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot trap (hidden from real users)
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    text: string;
    refId?: string;
  } | null>(null);

  const whatsappUrl = `https://wa.me/91${RESTAURANT_INFO.phoneRaw}?text=${encodeURIComponent(
    RESTAURANT_INFO.whatsappPrefilledMessage
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setStatus(null);

    if (name.trim().length < 2) {
      setStatus({ type: 'error', text: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setStatus({
        type: 'error',
        text: 'Please provide a phone number or email address so we can reply.',
      });
      return;
    }
    if (message.trim().length < 10) {
      setStatus({
        type: 'error',
        text: 'Please enter a short message (at least 10 characters).',
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          enquiryType,
          message: message.trim(),
          website,
          formLoadedAt: formLoadedAtRef.current,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus({
          type: 'error',
          text:
            typeof data.error === 'string'
              ? data.error
              : 'Could not send your enquiry right now. Please call us directly.',
        });
      } else {
        trackEvent('enquiry_submit', { enquiry_type: enquiryType });
        setStatus({
          type: 'success',
          text: data.message || 'Thank you! Your enquiry has been received.',
          refId: data.referenceId,
        });
        setName('');
        setPhone('');
        setEmail('');
        setMessage('');
        setWebsite('');
        formLoadedAtRef.current = Date.now();
      }
    } catch {
      setStatus({
        type: 'error',
        text: 'Network error while sending your message. Please call or message us on WhatsApp.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LegalPageLayout
      badge="CONTACT US"
      title="Get In Touch"
      subtitle="Questions about table seating, birthday decorations, conference hall bookings, or group highway meals? Send us a message."
      icon={<Phone className="w-3.5 h-3.5" aria-hidden="true" />}
      onNavigate={onNavigate}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Verified Contact Info */}
        <div className="md:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold text-[#633C38] uppercase tracking-wider text-[10px]">
                  Address
                </p>
                <p className="text-[#633C38] font-semibold mt-0.5">{RESTAURANT_INFO.location}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold text-[#633C38] uppercase tracking-wider text-[10px]">
                  Phone
                </p>
                <a
                  href={`tel:${RESTAURANT_INFO.phoneRaw}`}
                  onClick={() => trackEvent('phone_call_click', { location: 'contact_page' })}
                  className="text-[#633C38] font-bold hover:text-[#C97870] transition-colors mt-0.5 block"
                >
                  {RESTAURANT_INFO.phone}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold text-[#633C38] uppercase tracking-wider text-[10px]">
                  Opening Hours
                </p>
                <p className="text-[#633C38] font-semibold mt-0.5">
                  {RESTAURANT_INFO.closingTime}
                </p>
              </div>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('whatsapp_click', { location: 'contact_page' })}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#C97870] hover:bg-[#b5655d] text-[#FFFDFC] text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Message on WhatsApp</span>
          </a>

          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            <a
              href="/#menu"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/#menu');
              }}
              className="text-[#C97870] hover:underline"
            >
              Browse Full Menu →
            </a>
            <a
              href="/#gallery"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/#gallery');
              }}
              className="text-[#C97870] hover:underline"
            >
              Explore Photo Gallery →
            </a>
          </div>

          <p className="text-[11px] text-[#8C5752] leading-relaxed">
            No login required. Please do not include sensitive financial details such as card
            numbers, CVVs, or UPI PINs in your message.
          </p>
        </div>

        {/* Protected Enquiry Form */}
        <form onSubmit={handleSubmit} noValidate className="md:col-span-7 space-y-4">
          {/* Honeypot field hidden from human visitors */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Leave this field empty</label>
            <input
              id="contact-website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-bold text-[#633C38] uppercase mb-1"
              >
                Full Name *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                maxLength={80}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="contact-phone"
                className="block text-xs font-bold text-[#633C38] uppercase mb-1"
              >
                Phone Number
              </label>
              <input
                id="contact-phone"
                type="tel"
                maxLength={15}
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-bold text-[#633C38] uppercase mb-1"
              >
                Email Address (Optional)
              </label>
              <input
                id="contact-email"
                type="email"
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="contact-type"
                className="block text-xs font-bold text-[#633C38] uppercase mb-1"
              >
                Enquiry Type
              </label>
              <select
                id="contact-type"
                value={enquiryType}
                onChange={(e) => setEnquiryType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm"
              >
                <option value="General Enquiry">General Enquiry</option>
                <option value="Table Booking">Table Booking</option>
                <option value="Birthday / Event Booking">Birthday / Event Booking</option>
                <option value="Conference Hall Booking">Conference Hall Booking</option>
                <option value="Feedback">Feedback</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-bold text-[#633C38] uppercase mb-1"
            >
              Message *
            </label>
            <textarea
              id="contact-message"
              required
              rows={4}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share date, guest count, or your question..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm"
            />
          </div>

          {status && (
            <div
              role="status"
              aria-live="polite"
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-start gap-2.5 ${
                status.type === 'success'
                  ? 'bg-[#F8F0E9] border-[#C97870] text-[#633C38]'
                  : 'bg-[#E8C5BE]/35 border-[#C97870] text-[#633C38]'
              }`}
            >
              {status.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#25D366] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#C97870] shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <p>{status.text}</p>
                {status.refId && (
                  <p className="text-[11px] text-[#8C5752] mt-0.5">
                    Reference ID: <strong className="text-[#633C38]">{status.refId}</strong>
                  </p>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#C97870] hover:bg-[#b5655d] disabled:opacity-60 text-[#FFFDFC] text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{submitting ? 'Sending...' : 'Send Enquiry'}</span>
          </button>
        </form>
      </div>
    </LegalPageLayout>
  );
};

export const NotFoundPage: React.FC<{ onNavigate: (route: string) => void }> = ({ onNavigate }) => (
  <section className="min-h-[70vh] bg-[#F8F0E9] text-[#633C38] flex items-center justify-center px-4 py-20">
    <div className="max-w-md w-full bg-[#FFFDFC] border border-[#E8C5BE] rounded-3xl p-8 sm:p-10 text-center shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C97870] mb-2">
        Error 404
      </p>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-[#633C38] mb-3">
        Page Not Found
      </h1>
      <p className="text-sm text-[#8C5752] leading-relaxed mb-7">
        The page you are looking for may have moved or does not exist. Head back to explore our
        menu or reach out to us directly.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#C97870] hover:bg-[#b5655d] text-[#FFFDFC] text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Back Home</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/#menu')}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#F8F0E9] hover:bg-[#E8C5BE]/50 text-[#633C38] border border-[#E8C5BE] text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
        >
          <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
          <span>View Menu</span>
        </button>
      </div>
    </div>
  </section>
);
