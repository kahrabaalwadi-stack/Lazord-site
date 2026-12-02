import type { OrderStatus, Product, StoreSettings } from '../types/jewelry';

export function shouldDisplayProductPrice(product: Product, settings: StoreSettings): boolean {
  return (
    Boolean(settings.show_prices) &&
    Boolean(product.show_product_price) &&
    product.price !== null &&
    product.price !== undefined &&
    Number(product.price) > 0
  );
}

export function formatPrice(amount: number | null | undefined, currency = 'ر.س'): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '';
  const formatted = new Intl.NumberFormat('ar-SA', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount));
  return `${formatted} ${currency}`;
}

export function formatWeight(grams: number | string | null | undefined): string {
  const num = Number(grams || 0);
  return `${num.toFixed(2)} جم`;
}

export function formatArabicDate(iso: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: 'جديد • قيد المراجعة',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  confirmed: {
    label: 'تم تأكيد الطلب',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  shipped: {
    label: 'جاري الشحن والتوصيل',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  },
  completed: {
    label: 'مكتمل وتم التسليم',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  cancelled: {
    label: 'ملغي',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  },
};

export function uploadFileToCloud(
  file: File,
  token: string,
  folder = 'products'
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 6 * 1024 * 1024) {
      reject(new Error('حجم الصورة يتجاوز الحد المسموح (٦ ميجابايت)'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = async () => {
      try {
        const resultStr = String(reader.result || '');
        const base64 = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            fileName: file.name,
            fileBase64: base64,
            contentType: file.type || 'image/jpeg',
            folder,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'فشل رفع الصورة');
        resolve(data.url);
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsDataURL(file);
  });
}
