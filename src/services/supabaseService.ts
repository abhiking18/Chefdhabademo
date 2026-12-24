import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { GalleryItem, MenuItem, GALLERY_ITEMS, INITIAL_MENU_ITEMS } from '../data/restaurantData';

export interface SupabaseHealth {
  connected: boolean;
  configured: boolean;
  galleryTableExists: boolean;
  menuTableExists: boolean;
  ordersTableExists: boolean;
  galleryCount: number;
  menuCount: number;
  ordersCount: number;
  error?: string;
}

export const checkSupabaseHealth = async (): Promise<SupabaseHealth> => {
  const health: SupabaseHealth = {
    connected: false,
    configured: isSupabaseConfigured,
    galleryTableExists: false,
    menuTableExists: false,
    ordersTableExists: false,
    galleryCount: 0,
    menuCount: 0,
    ordersCount: 0,
  };

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return health;
  }

  try {
    const { error: gError, count: gCount } = await supabase
      .from('gallery')
      .select('id', { count: 'exact', head: true });

    if (!gError) {
      health.connected = true;
      health.galleryTableExists = true;
      health.galleryCount = gCount ?? 0;
    }

    const { error: mError, count: mCount } = await supabase
      .from('menu_items')
      .select('id', { count: 'exact', head: true });

    if (!mError) {
      health.connected = true;
      health.menuTableExists = true;
      health.menuCount = mCount ?? 0;
    }

    // Orders table is intentionally restricted from public anon access.
    health.ordersTableExists = false;
    health.ordersCount = 0;

    if (!health.galleryTableExists && gError) {
      health.error = 'Gallery table unavailable or restricted.';
    }
  } catch {
    health.error = 'Database connection unavailable.';
  }

  return health;
};

// Public read-only fetch for gallery photos (falls back to curated local WebP photos)
export const fetchGalleryPhotos = async (): Promise<{ items: GalleryItem[]; isLive: boolean }> => {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { items: GALLERY_ITEMS, isLive: false };
  }

  try {
    const { data, error } = await supabase
      .from('gallery')
      .select('id, title, category, image, caption, aspect, is_real_photo')
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      const mapped: GalleryItem[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id || ''),
        title: String(row.title || ''),
        category: row.category as GalleryItem['category'],
        image: String(row.image || ''),
        caption: String(row.caption || ''),
        aspect: (row.aspect as GalleryItem['aspect']) || 'wide',
        isRealPhoto: Boolean(row.is_real_photo),
      }));
      return { items: mapped, isLive: true };
    }
  } catch {
    // Graceful fallback without exposing internals in browser console
  }

  return { items: GALLERY_ITEMS, isLive: false };
};

// Public read-only fetch for menu items (falls back to canonical local menu)
export const fetchMenuItems = async (): Promise<{ items: MenuItem[]; isLive: boolean }> => {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { items: INITIAL_MENU_ITEMS, isLive: false };
  }

  try {
    const { data, error } = await supabase
      .from('menu_items')
      .select('id, name, category, description, price, half_price, is_veg, is_signature, image, tag')
      .order('price', { ascending: true });

    if (!error && data && data.length > 0) {
      const mapped: MenuItem[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id || ''),
        name: String(row.name || ''),
        category: row.category as MenuItem['category'],
        description: String(row.description || ''),
        price: Number(row.price),
        halfPrice: row.half_price ? Number(row.half_price) : undefined,
        isVeg: Boolean(row.is_veg),
        isSignature: Boolean(row.is_signature),
        image: row.image ? String(row.image) : undefined,
        tag: row.tag ? String(row.tag) : undefined,
      }));
      return { items: mapped, isLive: true };
    }
  } catch {
    // Graceful fallback without exposing internals
  }

  return { items: INITIAL_MENU_ITEMS, isLive: false };
};

// Validate and record customer order through the server API with timeout & graceful fallback metadata
export const submitValidatedOrder = async (order: {
  clientOrderId: string;
  customerName?: string;
  phone?: string;
  items: Array<{ id: string; name: string; price: number; quantity: number }>;
  notes?: string;
}): Promise<{
  success: boolean;
  orderRef?: string;
  totalAmount?: number;
  items?: Array<{ id: string; name: string; unitPrice: number; quantity: number; lineTotal: number }>;
  error?: string;
  rejectedInput?: boolean;
}> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        success: false,
        rejectedInput: response.status === 400 && typeof data.error === 'string',
        error: typeof data.error === 'string' ? data.error : 'Order validation service unavailable.',
      };
    }

    return {
      success: true,
      orderRef: data.orderRef,
      totalAmount: data.totalAmount,
      items: data.items,
    };
  } catch {
    return {
      success: false,
      error: 'Could not reach server validation.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

// Protected admin API calls require server-issued Bearer token held strictly in memory
export const insertGalleryPhotoAdmin = async (
  token: string,
  photo: Omit<GalleryItem, 'id'>
): Promise<{ success: boolean; error?: string }> => {
  try {
    const res = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(photo),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { success: false, error: data.error || 'Could not save photo.' };
    return { success: true };
  } catch {
    return { success: false, error: 'Network error while saving photo.' };
  }
};

export const deleteGalleryPhotoAdmin = async (
  token: string,
  id: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { success: false, error: data.error || 'Could not delete photo.' };
    return { success: true };
  } catch {
    return { success: false, error: 'Network error while deleting photo.' };
  }
};

export const insertMenuItemAdmin = async (
  token: string,
  item: Omit<MenuItem, 'id'>
): Promise<{ success: boolean; error?: string }> => {
  try {
    const res = await fetch('/api/admin/menu', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(item),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { success: false, error: data.error || 'Could not add dish.' };
    return { success: true };
  } catch {
    return { success: false, error: 'Network error while adding dish.' };
  }
};

export const updateMenuItemPriceAdmin = async (
  token: string,
  id: string,
  price: number,
  halfPrice?: number
): Promise<{ success: boolean; error?: string }> => {
  try {
    const res = await fetch(`/api/admin/menu/${encodeURIComponent(id)}/price`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ price, halfPrice: halfPrice ?? null }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { success: false, error: data.error || 'Could not update price.' };
    return { success: true };
  } catch {
    return { success: false, error: 'Network error while updating price.' };
  }
};
