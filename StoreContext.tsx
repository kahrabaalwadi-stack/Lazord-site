import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import supabase from '../lib/supabase';
import type { CartItem, Category, Product, StoreSettings } from '../types/jewelry';

const FALLBACK_SETTINGS: StoreSettings = {
  id: 1,
  store_name: 'دار الذهب الملكي للمجوهرات',
  store_tagline: 'صياغة استثنائية وبريق يخلّد أجمل لحظاتك',
  logo_url: '',
  hero_badge: 'تشكيلة القصر الملكي • ذهب خالص مضمون العيار',
  hero_title: 'حيث يلتقي نقاء الذهب الخالص بفخامة التصميم العربي الأصيل',
  hero_subtitle:
    'نقدّم لكِ نخبة مختارة من الخواتم والعقود والسلاسل والأساور المصاغة بأعلى معايير الدقة، مع توثيق رسمي للوزن بالجرام والعيار مع كل قطعة.',
  hero_image_url: '/images/hero-jewelry.jpg',
  hero_cta_text: 'استكشفي التشكيلة الفاخرة',
  show_prices: true,
  currency: 'ر.س',
  price_placeholder: 'السعر عند الطلب',
  phone_primary: '+966 50 842 9910',
  phone_secondary: '+966 11 488 2200',
  whatsapp_number: '966508429910',
  address: 'طريق الملك فهد، حي العليا، الرياض — المملكة العربية السعودية',
  working_hours: 'يومياً من ٤:٠٠ عصراً حتى ١١:٣٠ مساءً',
  about_title: 'إرث من الثقة والفخامة في عالم الذهب والمجوهرات',
  about_text:
    'في دار الذهب الملكي نؤمن بأن كل قطعة مجوهرات تحمل قصة فريدة. ننتقي أنقى سبائك الذهب عيار ٢١ و١٨ وأجود الأحجار الكريمة لنصوغ تحفاً فنية تجمع بين الأصالة الشرقية والرقي المعاصر.',
  announcement_text: 'شهادة ضمان رسمية للوزن والعيار مع كل قطعة • توصيل خاص ومؤمّن لكافة المناطق',
  footer_note: 'جميع الحقوق محفوظة © ٢٠٢٦ دار الذهب الملكي للمجوهرات الفاخرة',
};

interface StoreContextValue {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotalWeight: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  activeCategorySlug: string;
  setActiveCategorySlug: (slug: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'royal_gold_cart_v1';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(FALLBACK_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>('all');

  const fetchSettings = useCallback(async () => {
    const res = await fetch('/api/settings');
    if (!res.ok) throw new Error('تعذر تحميل إعدادات المتجر');
    const data = await res.json();
    if (data && data.store_name) {
      setSettings(data);
      document.title = `${data.store_name} | مجوهرات فاخرة`;
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    const res = await fetch('/api/categories');
    if (!res.ok) throw new Error('تعذر تحميل التصنيفات');
    const data = await res.json();
    if (Array.isArray(data)) setCategories(data);
  }, []);

  const fetchProducts = useCallback(async () => {
    const res = await fetch('/api/products');
    if (!res.ok) throw new Error('تعذر تحميل المنتجات');
    const data = await res.json();
    if (Array.isArray(data)) {
      const normalized = data.map((p: Product) => ({
        ...p,
        images: Array.isArray(p.images) && p.images.length > 0 ? p.images : ['/images/ring-royal-1.jpg'],
        weight_grams: Number(p.weight_grams) || 0,
        price: p.price !== null && p.price !== undefined ? Number(p.price) : null,
      }));
      setProducts(normalized);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      setError(null);
      await Promise.all([fetchSettings(), fetchCategories(), fetchProducts()]);
    } catch (err) {
      console.error('Store fetch error:', err);
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  }, [fetchSettings, fetchCategories, fetchProducts]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Real-time cloud synchronization for settings, categories, and products
  useEffect(() => {
    const channel = supabase
      .channel('storefront-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'store_settings' },
        () => {
          fetchSettings().catch(console.error);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        () => {
          fetchCategories().catch(console.error);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          fetchProducts().catch(console.error);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSettings, fetchCategories, fetchProducts]);

  // Keep cart items synchronized with fresh product details & prices
  useEffect(() => {
    if (products.length === 0) return;
    setCart((prev) =>
      prev
        .map((item) => {
          const fresh = products.find((p) => p.id === item.product.id);
          if (!fresh) return null;
          return { ...item, product: fresh };
        })
        .filter((x): x is CartItem => x !== null)
    );
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const addToCart = (product: Product, quantity = 1, openDrawer = true) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { product, quantity }];
    });
    if (openDrawer) setIsCartOpen(true);
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotalWeight = cart.reduce(
    (sum, item) => sum + Number(item.product.weight_grams || 0) * item.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        products,
        loading,
        error,
        refreshAll,
        cart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotalWeight,
        isCartOpen,
        setIsCartOpen,
        selectedProduct,
        setSelectedProduct,
        activeCategorySlug,
        setActiveCategorySlug,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
