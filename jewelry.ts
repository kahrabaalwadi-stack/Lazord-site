export interface StoreSettings {
  id: number;
  store_name: string;
  store_tagline: string;
  logo_url: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string;
  hero_cta_text: string;
  show_prices: boolean;
  currency: string;
  price_placeholder: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp_number: string;
  address: string;
  working_hours: string;
  about_title: string;
  about_text: string;
  announcement_text: string;
  footer_note: string;
  updated_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface Product {
  id: number;
  category_id: number | null;
  categories?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  name: string;
  description: string;
  weight_grams: number;
  karat: string;
  price: number | null;
  show_product_price: boolean;
  images: string[];
  is_best_seller: boolean;
  in_stock: boolean;
  sku: string;
  created_at?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'completed' | 'cancelled';

export interface OrderItem {
  product_id: number;
  name: string;
  sku: string;
  karat: string;
  weight_grams: number;
  price: number | null;
  show_price: boolean;
  quantity: number;
  image: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_notes: string;
  items: OrderItem[];
  total_weight_grams: number;
  total_price: number | null;
  prices_shown_at_order: boolean;
  currency: string;
  status: OrderStatus;
  admin_notes: string;
  created_at: string;
}

export type AdminRoleType = 'super_admin' | 'admin';

export type AdminRequestStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

export interface AdminAccessRequest {
  id: number;
  user_id: string | null;
  email: string;
  applicant_name: string;
  status: AdminRequestStatus;
  requested_at: string;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
}

export interface AdminRoleRecord {
  id: number;
  user_id: string;
  email: string;
  role: AdminRoleType;
  is_active: boolean;
  granted_by?: string | null;
  created_at: string;
  updated_at?: string | null;
}
