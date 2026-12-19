import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Database,
  Plus,
  Trash2,
  Copy,
  Check,
  Upload,
  Image as ImageIcon,
  UtensilsCrossed,
  Layers,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  LogOut,
  FolderOpen,
  CheckCircle2,
  ShieldCheck,
  Activity,
  Mail,
} from 'lucide-react';
import { SUPABASE_SQL_SETUP_SCRIPT } from '../lib/supabaseSql';
import {
  insertGalleryPhotoAdmin,
  deleteGalleryPhotoAdmin,
  insertMenuItemAdmin,
  updateMenuItemPriceAdmin,
} from '../services/supabaseService';
import { GalleryItem, MenuItem, RESTAURANT_INFO } from '../data/restaurantData';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  galleryItems: GalleryItem[];
  menuItems: MenuItem[];
  onRefreshData: () => Promise<void>;
}

interface AdminStatus {
  configured: boolean;
  needsSetup: boolean;
  totpEnabled: boolean;
}

interface ActivityLog {
  id: string;
  timestamp: string;
  action: string;
  outcome: 'success' | 'blocked' | 'error';
  actorRole: string;
  summary: string;
}

interface EnquiryRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  enquiryType: string;
  message: string;
  createdAt: string;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  galleryItems,
  menuItems,
  onRefreshData,
}) => {
  // Session token is kept strictly in React memory (never localStorage, sessionStorage, or cookies).
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  // Auth form state
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Tabs
  const [activeTab, setActiveTab] = useState<
    'add-photo' | 'manage-photos' | 'menu' | 'enquiries' | 'activity' | 'setup'
  >('add-photo');
  const [copiedSql, setCopiedSql] = useState(false);

  // Activity, enquiries & authenticated DB status
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [supabaseConfigured, setSupabaseConfigured] = useState<boolean>(false);

  // Photo Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState<GalleryItem['category']>('Family Dining');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoAspect, setPhotoAspect] = useState<GalleryItem['aspect']>('wide');
  const [photoIsReal, setPhotoIsReal] = useState(true);
  const [submittingPhoto, setSubmittingPhoto] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Menu Form State
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState<MenuItem['category']>('Thali');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState<number>(150);
  const [dishHalfPrice, setDishHalfPrice] = useState<number | undefined>(undefined);
  const [dishIsVeg, setDishIsVeg] = useState(true);
  const [submittingDish, setSubmittingDish] = useState(false);
  const [dishStatus, setDishStatus] = useState<string | null>(null);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceVal, setEditingPriceVal] = useState<string>('');

  const isAuthenticated = Boolean(authToken);

  const loadAdminStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = (await res.json()) as AdminStatus;
        setAdminStatus(data);
      }
    } catch {
      setLoginError('Unable to reach server security endpoint.');
    } finally {
      setLoadingStatus(false);
    }
  };

  const loadProtectedData = async (token: string) => {
    try {
      const [meRes, actRes, enqRes] = await Promise.all([
        fetch('/api/admin/me', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/admin/activity', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/admin/enquiries', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (meRes.status === 401 || actRes.status === 401 || enqRes.status === 401) {
        setAuthToken(null);
        setSessionExpiresAt(null);
        setSupabaseConfigured(false);
        setLoginError('Your session expired. Please sign in again.');
        return;
      }

      if (meRes.ok) {
        const me = await meRes.json();
        setSupabaseConfigured(Boolean(me.supabaseConfigured));
      }
      if (actRes.ok) {
        const data = await actRes.json();
        setActivityLogs(Array.isArray(data.logs) ? data.logs : []);
      }
      if (enqRes.ok) {
        const data = await enqRes.json();
        setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
      }
    } catch {
      // Quiet fallback without leaking technical errors
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadAdminStatus();
    if (authToken) {
      loadProtectedData(authToken);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, authToken, onClose]);

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (adminPassword !== confirmPassword) {
      setLoginError('Passwords do not match.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || 'Could not initialize owner password.');
        return;
      }
      setAuthToken(data.token);
      setSessionExpiresAt(data.expiresAt || null);
      setAdminPassword('');
      setConfirmPassword('');
      await loadAdminStatus();
      await loadProtectedData(data.token);
    } catch {
      setLoginError('Network error while initializing owner access.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: adminPassword,
          totpCode: adminStatus?.totpEnabled ? totpCode : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || 'Invalid administrator credentials.');
        return;
      }
      setAuthToken(data.token);
      setSessionExpiresAt(data.expiresAt || null);
      setAdminPassword('');
      setTotpCode('');
      await loadProtectedData(data.token);
    } catch {
      setLoginError('Network error during sign-in. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    const token = authToken;
    setAuthToken(null);
    setSessionExpiresAt(null);
    setActivityLogs([]);
    setEnquiries([]);
    setSupabaseConfigured(false);
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SETUP_SCRIPT).catch(() => {});
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const processFile = (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setPhotoStatus('Only PNG, JPEG, or WebP images are permitted.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setPhotoStatus('Please choose an image smaller than 3 MB.');
      return;
    }

    setSelectedFileName(file.name);
    if (!photoTitle) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setPhotoTitle(cleanName);
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFileBase64(reader.result as string);
      setPhotoStatus(null);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleCreatePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    if (!fileBase64) {
      setPhotoStatus('Please select a photo from your files first.');
      return;
    }
    if (!photoTitle.trim()) {
      setPhotoStatus('Please enter a title for the photo.');
      return;
    }

    setSubmittingPhoto(true);
    setPhotoStatus(null);

    const res = await insertGalleryPhotoAdmin(authToken, {
      title: photoTitle.trim(),
      category: photoCategory,
      image: fileBase64,
      caption: photoCaption.trim() || `${photoTitle.trim()} at New Highway Chef Dhaba, Rangia`,
      aspect: photoAspect,
      isRealPhoto: photoIsReal,
    });

    setSubmittingPhoto(false);

    if (res.success) {
      setPhotoStatus('Photo saved securely.');
      setSelectedFileName(null);
      setFileBase64(null);
      setPhotoTitle('');
      setPhotoCaption('');
      await onRefreshData();
      await loadProtectedData(authToken);
    } else {
      setPhotoStatus(res.error || 'Could not save photo.');
    }
  };

  const handleConfirmDeletePhoto = async (id: string) => {
    if (!authToken) return;
    const res = await deleteGalleryPhotoAdmin(authToken, id);
    setPendingDeleteId(null);
    if (res.success) {
      await onRefreshData();
      await loadProtectedData(authToken);
    } else {
      setPhotoStatus(res.error || 'Could not delete photo.');
    }
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    if (!dishName.trim() || dishPrice <= 0) {
      setDishStatus('Please provide a valid dish name and price.');
      return;
    }

    setSubmittingDish(true);
    setDishStatus(null);

    const res = await insertMenuItemAdmin(authToken, {
      name: dishName.trim(),
      category: dishCategory,
      description: dishDesc.trim(),
      price: dishPrice,
      halfPrice: dishHalfPrice || undefined,
      isVeg: dishIsVeg,
      isSignature: false,
    });

    setSubmittingDish(false);

    if (res.success) {
      setDishStatus('Dish added successfully.');
      setDishName('');
      setDishDesc('');
      setDishPrice(150);
      setDishHalfPrice(undefined);
      await onRefreshData();
      await loadProtectedData(authToken);
    } else {
      setDishStatus(res.error || 'Could not save dish.');
    }
  };

  const handleSaveEditedPrice = async (dish: MenuItem) => {
    if (!authToken) return;
    const numericPrice = Number(editingPriceVal);
    if (!Number.isFinite(numericPrice) || numericPrice < 1 || numericPrice > 50_000) {
      setDishStatus('Please enter a valid price between ₹1 and ₹50,000.');
      return;
    }

    const res = await updateMenuItemPriceAdmin(authToken, dish.id, numericPrice, dish.halfPrice);
    setEditingPriceId(null);
    if (res.success) {
      setDishStatus(`Updated price for ${dish.name} to ₹${numericPrice}.`);
      await onRefreshData();
      await loadProtectedData(authToken);
    } else {
      setDishStatus(res.error || 'Could not update price.');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#633C38]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#FFFDFC] rounded-3xl overflow-hidden border border-[#E8C5BE] shadow-2xl flex flex-col max-h-[92vh] text-[#633C38]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#F8F0E9] text-[#633C38] flex items-center justify-between border-b border-[#E8C5BE]">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={RESTAURANT_INFO.owner.image}
                alt="Restaurant Proprietor"
                className="w-10 h-10 rounded-full object-cover border border-[#E8C5BE] shadow-sm"
              />
              <span
                aria-hidden="true"
                className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#F8F0E9] ${
                  isAuthenticated ? 'bg-[#25D366]' : 'bg-[#C97870]'
                }`}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="admin-panel-title" className="text-base sm:text-lg font-bold text-[#633C38]">
                  Owner &amp; Management Studio
                </h3>
                {isAuthenticated && (
                  <span className="text-[10px] bg-[#C97870] text-[#FFFDFC] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5 text-[#FFFDFC]" aria-hidden="true" />
                    <span>Owner Session</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#8C5752]">
                NH-27 Rangia · Server-verified access
                {isAuthenticated && sessionExpiresAt
                  ? ` · Expires ${new Date(sessionExpiresAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8C5BE] hover:bg-[#d9b2aa] text-[#633C38] text-xs font-bold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-[#E8C5BE]/40 text-[#8C5752] hover:text-[#633C38] transition-colors cursor-pointer"
              aria-label="Close admin panel"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* NOT AUTHENTICATED: FIRST-RUN SETUP OR SIGN-IN */}
        {!isAuthenticated ? (
          <div className="p-6 sm:p-10 overflow-y-auto flex-1 flex flex-col items-center justify-center text-center bg-[#F8F0E9]">
            <div className="max-w-md w-full bg-[#FFFDFC] p-6 sm:p-8 rounded-3xl border border-[#E8C5BE] shadow-xl">
              <div className="w-14 h-14 rounded-2xl bg-[#E8C5BE]/60 text-[#C97870] flex items-center justify-center mx-auto mb-4 border border-[#E8C5BE]">
                {adminStatus?.needsSetup ? (
                  <ShieldCheck className="w-7 h-7 text-[#C97870]" aria-hidden="true" />
                ) : (
                  <Lock className="w-7 h-7 text-[#C97870]" aria-hidden="true" />
                )}
              </div>

              {loadingStatus ? (
                <p className="text-sm text-[#8C5752] py-6">Checking security configuration...</p>
              ) : adminStatus?.needsSetup ? (
                <>
                  <h4 className="text-2xl font-bold text-[#633C38]">First-Run Owner Setup</h4>
                  <p className="text-xs text-[#8C5752] mt-1 mb-6 leading-relaxed">
                    No administrator password is set yet. Claim owner access now with a strong
                    password (12+ characters with uppercase, lowercase, number, and symbol).
                  </p>

                  <form onSubmit={handleFirstRunSetup} className="space-y-4 text-left">
                    <div>
                      <label
                        htmlFor="setup-pass"
                        className="block text-xs font-bold text-[#633C38] uppercase mb-1"
                      >
                        Create Owner Password
                      </label>
                      <div className="relative">
                        <input
                          id="setup-pass"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={12}
                          autoComplete="new-password"
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm font-semibold"
                          placeholder="Minimum 12 characters"
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C5752] hover:text-[#633C38] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="setup-confirm"
                        className="block text-xs font-bold text-[#633C38] uppercase mb-1"
                      >
                        Confirm Password
                      </label>
                      <input
                        id="setup-confirm"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={12}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm font-semibold"
                        placeholder="Re-enter password"
                      />
                    </div>

                    {loginError && (
                      <p
                        role="alert"
                        className="text-xs text-[#633C38] font-bold bg-[#E8C5BE]/40 p-2.5 rounded-xl border border-[#C97870]"
                      >
                        {loginError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3 px-6 rounded-full bg-[#C97870] hover:bg-[#b5655d] disabled:opacity-60 text-[#FFFDFC] font-bold text-sm uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <KeyRound className="w-4 h-4" aria-hidden="true" />
                      <span>{authBusy ? 'Initializing...' : 'Set Owner Password'}</span>
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <h4 className="text-2xl font-bold text-[#633C38]">Owner Sign-In</h4>
                  <p className="text-xs text-[#8C5752] mt-1 mb-6">
                    Restricted to authorized {RESTAURANT_INFO.name} management. Sessions are
                    verified on the server and expire automatically.
                  </p>

                  <form onSubmit={handleLogin} className="space-y-4 text-left">
                    <div>
                      <label
                        htmlFor="login-pass"
                        className="block text-xs font-bold text-[#633C38] uppercase mb-1"
                      >
                        Owner Password
                      </label>
                      <div className="relative">
                        <input
                          id="login-pass"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm font-semibold"
                          placeholder="Enter owner password"
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C5752] hover:text-[#633C38] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {adminStatus?.totpEnabled && (
                      <div>
                        <label
                          htmlFor="login-totp"
                          className="block text-xs font-bold text-[#633C38] uppercase mb-1"
                        >
                          2FA Authenticator Code
                        </label>
                        <input
                          id="login-totp"
                          type="text"
                          inputMode="numeric"
                          pattern="\d{6}"
                          maxLength={6}
                          required
                          autoComplete="one-time-code"
                          value={totpCode}
                          onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#F8F0E9] text-[#633C38] border border-[#E8C5BE] focus:border-[#C97870] text-sm font-semibold tracking-widest"
                          placeholder="6-digit code"
                        />
                      </div>
                    )}

                    {loginError && (
                      <p
                        role="alert"
                        className="text-xs text-[#633C38] font-bold bg-[#E8C5BE]/40 p-2.5 rounded-xl border border-[#C97870]"
                      >
                        {loginError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3 px-6 rounded-full bg-[#C97870] hover:bg-[#b5655d] disabled:opacity-60 text-[#FFFDFC] font-bold text-sm uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <KeyRound className="w-4 h-4" aria-hidden="true" />
                      <span>{authBusy ? 'Verifying...' : 'Sign In Securely'}</span>
                    </button>
                  </form>
                </>
              )}

              <p className="mt-6 pt-4 border-t border-[#E8C5BE] text-[11px] text-[#8C5752]">
                For production deployments, configure <code className="font-mono">ADMIN_PASSCODE</code>{' '}
                and optional <code className="font-mono">ADMIN_TOTP_SECRET</code> in server
                environment variables.
              </p>
            </div>
          </div>
        ) : (
          /* AUTHENTICATED OWNER WORKSPACE */
          <>
            <div className="flex items-center gap-1.5 px-4 sm:px-6 pt-3 bg-[#F8F0E9] border-b border-[#E8C5BE] overflow-x-auto no-scrollbar">
              {[
                { id: 'add-photo' as const, label: 'Add Photo', icon: Plus },
                { id: 'manage-photos' as const, label: `Gallery (${galleryItems.length})`, icon: ImageIcon },
                { id: 'menu' as const, label: `Menu (${menuItems.length})`, icon: UtensilsCrossed },
                { id: 'enquiries' as const, label: `Enquiries (${enquiries.length})`, icon: Mail },
                { id: 'activity' as const, label: 'Activity Log', icon: Activity },
                { id: 'setup' as const, label: 'Database RLS', icon: Layers },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 whitespace-nowrap px-3.5 py-2.5 rounded-t-xl text-xs font-bold tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-[#FFFDFC] text-[#C97870] border-t-2 border-[#C97870]'
                        : 'text-[#8C5752] hover:text-[#633C38]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 bg-[#FFFDFC]">
              {/* ADD PHOTO */}
              {activeTab === 'add-photo' && (
                <form
                  onSubmit={handleCreatePhoto}
                  className="space-y-5 bg-[#F8F0E9] p-5 sm:p-6 rounded-2xl border border-[#E8C5BE]"
                >
                  <div>
                    <h4 className="text-xl font-bold text-[#633C38]">Upload Gallery Photo</h4>
                    <p className="text-xs text-[#8C5752] mt-0.5">
                      PNG, JPEG, or WebP up to 3 MB. Uploaded through the authenticated server API.
                    </p>
                  </div>

                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      dragActive || fileBase64
                        ? 'border-[#C97870] bg-[#E8C5BE]/30'
                        : 'border-[#E8C5BE] bg-[#FFFDFC] hover:bg-[#F8F0E9]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    {fileBase64 ? (
                      <div className="space-y-3">
                        <div className="mx-auto max-h-48 rounded-xl overflow-hidden flex items-center justify-center">
                          <img
                            src={fileBase64}
                            alt="Selected photo preview"
                            className="max-h-48 max-w-full object-contain rounded-lg"
                          />
                        </div>
                        <p className="text-xs font-bold text-[#633C38]">
                          Selected: {selectedFileName}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <FolderOpen className="w-7 h-7 text-[#C97870] mx-auto" aria-hidden="true" />
                        <p className="text-sm font-bold text-[#633C38]">
                          Click to Browse or Drag &amp; Drop Image
                        </p>
                        <p className="text-xs text-[#8C5752]">PNG, JPEG, WebP (max 3 MB)</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="photo-title"
                        className="block text-xs font-bold text-[#633C38] uppercase mb-1"
                      >
                        Photo Title *
                      </label>
                      <input
                        id="photo-title"
                        type="text"
                        required
                        maxLength={100}
                        value={photoTitle}
                        onChange={(e) => setPhotoTitle(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#FFFDFC] border border-[#E8C5BE] text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="photo-cat"
                        className="block text-xs font-bold text-[#633C38] uppercase mb-1"
                      >
                        Category *
                      </label>
                      <select
                        id="photo-cat"
                        value={photoCategory}
                        onChange={(e) =>
                          setPhotoCategory(e.target.value as GalleryItem['category'])
                        }
                        className="w-full px-4 py-2.5 rounded-xl bg-[#FFFDFC] border border-[#E8C5BE] text-sm"
                      >
                        <option value="Night View">Night View</option>
                        <option value="Family Dining">Family Dining</option>
                        <option value="Conference Hall">Conference Hall</option>
                        <option value="Birthday Celebrations">Birthday Celebrations</option>
                        <option value="Outdoor Dining">Outdoor Dining</option>
                        <option value="Events & Gatherings">Events &amp; Gatherings</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="photo-caption"
                      className="block text-xs font-bold text-[#633C38] uppercase mb-1"
                    >
                      Caption
                    </label>
                    <textarea
                      id="photo-caption"
                      rows={2}
                      maxLength={300}
                      value={photoCaption}
                      onChange={(e) => setPhotoCaption(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FFFDFC] border border-[#E8C5BE] text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={photoIsReal}
                        onChange={(e) => setPhotoIsReal(e.target.checked)}
                      />
                      <span>Verified restaurant photograph</span>
                    </label>
                    <select
                      aria-label="Photo aspect style"
                      value={photoAspect}
                      onChange={(e) => setPhotoAspect(e.target.value as GalleryItem['aspect'])}
                      className="px-3 py-2 rounded-xl bg-[#FFFDFC] border border-[#E8C5BE] text-xs font-semibold"
                    >
                      <option value="wide">Wide</option>
                      <option value="tall">Tall</option>
                      <option value="square">Square</option>
                    </select>
                  </div>

                  {photoStatus && (
                    <div
                      role="status"
                      className="p-3 rounded-xl text-xs font-bold bg-[#FFFDFC] border border-[#C97870]"
                    >
                      {photoStatus}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submittingPhoto || !fileBase64}
                    className="w-full py-3 px-6 rounded-full bg-[#C97870] hover:bg-[#b5655d] disabled:opacity-50 text-[#FFFDFC] font-bold text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{submittingPhoto ? 'Saving...' : 'Upload Photo'}</span>
                  </button>
                </form>
              )}

              {/* MANAGE PHOTOS */}
              {activeTab === 'manage-photos' && (
                <div className="space-y-4">
                  <h4 className="text-lg font-bold text-[#633C38]">
                    Gallery Photos ({galleryItems.length})
                  </h4>
                  {photoStatus && (
                    <p role="status" className="text-xs font-bold text-[#C97870]">
                      {photoStatus}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {galleryItems.map((photo) => (
                      <div
                        key={photo.id}
                        className="p-3 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] flex items-center gap-3"
                      >
                        <img
                          src={photo.image}
                          alt={photo.title}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E8C5BE]"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm truncate">{photo.title}</p>
                          <p className="text-[11px] font-bold text-[#C97870] uppercase">
                            {photo.category}
                          </p>
                        </div>
                        {pendingDeleteId === photo.id ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleConfirmDeletePhoto(photo.id)}
                              className="px-2.5 py-1 rounded-full bg-[#C97870] text-[#FFFDFC] text-[10px] font-bold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1 rounded-full bg-[#FFFDFC] border border-[#E8C5BE] text-[10px] font-bold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(photo.id)}
                            className="p-2 text-[#C97870] hover:bg-[#E8C5BE]/40 rounded-lg cursor-pointer"
                            aria-label={`Delete ${photo.title}`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MENU MANAGER */}
              {activeTab === 'menu' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateDish}
                    className="p-5 bg-[#F8F0E9] rounded-2xl border border-[#E8C5BE] space-y-4"
                  >
                    <h5 className="text-base font-bold">Add New Dish</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Dish Name"
                        value={dishName}
                        onChange={(e) => setDishName(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#FFFDFC] border border-[#E8C5BE] text-xs"
                      />
                      <select
                        value={dishCategory}
                        onChange={(e) => setDishCategory(e.target.value as MenuItem['category'])}
                        className="px-3 py-2 rounded-lg bg-[#FFFDFC] border border-[#E8C5BE] text-xs"
                      >
                        <option value="Thali">Thali</option>
                        <option value="Local Chicken & Duck">Local Chicken &amp; Duck</option>
                        <option value="Fish Specialties">Fish Specialties</option>
                        <option value="Indian Veg & Paneer">Indian Veg &amp; Paneer</option>
                        <option value="Indian Non-Veg & Mutton">Indian Non-Veg &amp; Mutton</option>
                        <option value="Tandoori Roti & Dishes">Tandoori Roti &amp; Dishes</option>
                        <option value="Biriyani & Rice">Biriyani &amp; Rice</option>
                        <option value="Chinese & Noodles">Chinese &amp; Noodles</option>
                        <option value="Snacks & Rolls">Snacks &amp; Rolls</option>
                        <option value="Breakfast & Beverages">Breakfast &amp; Beverages</option>
                      </select>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          required
                          min={1}
                          max={50000}
                          value={dishPrice}
                          onChange={(e) => setDishPrice(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg bg-[#FFFDFC] border border-[#E8C5BE] text-xs"
                          placeholder="Price"
                        />
                        <input
                          type="number"
                          min={1}
                          max={50000}
                          value={dishHalfPrice ?? ''}
                          onChange={(e) =>
                            setDishHalfPrice(e.target.value ? Number(e.target.value) : undefined)
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#FFFDFC] border border-[#E8C5BE] text-xs"
                          placeholder="Half"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dishIsVeg}
                          onChange={(e) => setDishIsVeg(e.target.checked)}
                        />
                        <span>Pure Vegetarian</span>
                      </label>
                      <button
                        type="submit"
                        disabled={submittingDish}
                        className="px-5 py-2 rounded-full bg-[#C97870] text-[#FFFDFC] text-xs font-bold uppercase cursor-pointer"
                      >
                        {submittingDish ? 'Saving...' : 'Add Dish'}
                      </button>
                    </div>
                    {dishStatus && (
                      <p role="status" className="text-xs font-bold text-[#C97870]">
                        {dishStatus}
                      </p>
                    )}
                  </form>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {menuItems.map((dish) => (
                      <div
                        key={dish.id}
                        className="p-3 rounded-xl bg-[#F8F0E9] border border-[#E8C5BE] flex items-center justify-between gap-3 text-xs font-semibold"
                      >
                        <div className="min-w-0">
                          <span className="font-bold">{dish.name}</span>
                          <span className="text-[#C97870] ml-2">({dish.category})</span>
                        </div>
                        {editingPriceId === dish.id ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <input
                              type="number"
                              min={1}
                              max={50000}
                              value={editingPriceVal}
                              onChange={(e) => setEditingPriceVal(e.target.value)}
                              className="w-20 px-2 py-1 rounded bg-[#FFFDFC] border border-[#C97870] text-xs"
                              aria-label={`New price for ${dish.name}`}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveEditedPrice(dish)}
                              className="px-2.5 py-1 rounded-full bg-[#C97870] text-[#FFFDFC] text-[10px] font-bold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPriceId(null)}
                              className="px-2 py-1 rounded-full bg-[#FFFDFC] border border-[#E8C5BE] text-[10px] font-bold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-bold tabular-nums">₹{dish.price}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPriceId(dish.id);
                                setEditingPriceVal(String(dish.price));
                              }}
                              className="text-[11px] text-[#C97870] underline cursor-pointer"
                            >
                              Edit Price
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ENQUIRIES */}
              {activeTab === 'enquiries' && (
                <div className="space-y-4">
                  <h4 className="text-lg font-bold">Recent Enquiries ({enquiries.length})</h4>
                  {enquiries.length === 0 ? (
                    <p className="text-xs text-[#8C5752] p-6 bg-[#F8F0E9] rounded-2xl border border-[#E8C5BE]">
                      No enquiries received in this session yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {enquiries.map((enq) => (
                        <div
                          key={enq.id}
                          className="p-4 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE] text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#633C38]">{enq.name}</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#C97870] text-[#FFFDFC] text-[10px] font-bold">
                              {enq.enquiryType}
                            </span>
                          </div>
                          <p className="text-[#8C5752]">
                            Phone: {enq.phone} · Email: {enq.email}
                          </p>
                          <p className="text-[#633C38]">{enq.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ACTIVITY LOG */}
              {activeTab === 'activity' && (
                <div className="space-y-4">
                  <h4 className="text-lg font-bold">Security &amp; Admin Activity Log</h4>
                  {activityLogs.length === 0 ? (
                    <p className="text-xs text-[#8C5752] p-6 bg-[#F8F0E9] rounded-2xl border border-[#E8C5BE]">
                      No activity recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                      {activityLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-3 rounded-xl bg-[#F8F0E9] border border-[#E8C5BE] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#633C38]">{log.action}</span>
                            <p className="text-[#8C5752]">{log.summary}</p>
                          </div>
                          <div className="text-left sm:text-right shrink-0">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                log.outcome === 'success'
                                  ? 'bg-[#E8C5BE] text-[#633C38]'
                                  : 'bg-[#C97870] text-[#FFFDFC]'
                              }`}
                            >
                              {log.outcome}
                            </span>
                            <p className="text-[10px] text-[#8C5752] mt-0.5">
                              {new Date(log.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* HARDENED RLS SQL */}
              {activeTab === 'setup' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-[#F8F0E9] border border-[#E8C5BE]">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div>
                        <h5 className="text-base font-bold flex items-center gap-2">
                          <Database className="w-4 h-4 text-[#C97870]" aria-hidden="true" />
                          <span>Hardened Supabase RLS Schema</span>
                        </h5>
                        <p className="text-xs text-[#8C5752]">
                          Database server writes:{' '}
                          <strong>
                            {supabaseConfigured ? 'Connected' : 'Not Configured'}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopySql}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C97870] text-[#FFFDFC] text-xs font-bold cursor-pointer"
                      >
                        {copiedSql ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy SQL</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 rounded-xl bg-[#FFFDFC] text-[#633C38] text-[11px] font-mono overflow-x-auto max-h-64 border border-[#E8C5BE]">
                      {SUPABASE_SQL_SETUP_SCRIPT}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
