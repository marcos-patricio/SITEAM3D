export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  image_url?: string;
  order: number;
  active: boolean;
  created_at?: string;
}

export interface Coupon {
  id?: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  active?: boolean;
  min_purchase: number;
  created_at?: string;
}

export interface ProductVariation {
  id: string;
  name: string;
  image_url?: string;
  price_override?: number;
  active: boolean;
}

export interface ProductSizeOption {
  nome: string;
  adicional: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku?: string;
  description?: string;
  full_description?: string;
  features?: string[];
  material?: string;
  dimensions?: string;
  weight?: string;
  production_deadline?: string;
  price: number;
  discount_price?: number;
  promo_price?: number | null;
  previous_price?: number | null;
  on_request?: boolean;
  image_url?: string;
  category_id?: string;
  categories?: Category;
  filters: string[];
  featured: boolean;
  active: boolean;
  main_variation_name?: string;
  variations?: ProductVariation[];
  extra_images?: string[];
  colors?: string[];
  sizes?: ProductSizeOption[];
  materials?: string[];
  accepts_customization?: boolean;
  customization_instructions?: string;
  in_stock?: boolean;
  stock_quantity?: number | null;
  made_to_order?: boolean;
  out_of_stock?: boolean;
  is_new?: boolean;
  is_promo?: boolean;
  order?: number;
  created_at?: string;
}

export interface ProductCost {
  id?: string;
  product_id: string;
  cost: number;
  updated_at?: string;
}

export interface ProductFilter {
  id: string;
  name: string;
  active: boolean;
  created_at?: string;
}

export interface Quote {
  id: string;
  reference_code: string;
  name: string;
  whatsapp: string;
  email?: string;
  category_slug?: string;
  quantity: string;
  deadline?: string;
  description: string;
  file_path?: string;
  file_name?: string;
  status: 'novo' | 'em análise' | 'concluído';
  admin_notes?: string;
  created_at: string;
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  category?: string;
  material?: string;
  image_url?: string;
  images?: string[];
  order: number;
  active: boolean;
  created_at?: string;
}

export type OrderStatus =
  | 'iniciado pelo site'
  | 'aguardando confirmação'
  | 'confirmado'
  | 'em produção'
  | 'pronto'
  | 'enviado'
  | 'entregue'
  | 'cancelado';

export interface OrderItemSnapshot {
  product_id: string;
  name: string;
  image_url?: string;
  variation_id?: string;
  variation_name?: string;
  color?: string;
  size?: string;
  material?: string;
  customization?: string;
  quantity: number;
  unit_price: number | null;
  subtotal: number | null;
  on_request: boolean;
}

export interface Order {
  id: string;
  reference_code: string;
  sale_id?: string;
  customer_name: string;
  customer_whatsapp: string;
  customer_email?: string;
  cep?: string;
  city?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount_amount: number;
  pix_discount_amount: number;
  coupon_code?: string;
  delivery_mode: 'retirada' | 'frete_fixo' | 'sob_consulta';
  shipping_cost: number | null;
  total: number | null;
  notes?: string;
  status: OrderStatus;
  created_at: string;
}

export interface StoreSettings {
  id: string;
  store_name: string;
  whatsapp?: string;
  address?: string;
  shipping_cost: number;
  free_shipping_threshold: number;
  instagram_url?: string;
  instagram_handle?: string;
  facebook_url?: string;
  contact_email?: string;
  support_message?: string;
  pix_discount_enabled: boolean;
  pix_discount_percent: number;
  welcome_coupon_enabled: boolean;
  welcome_coupon_code: string;
  welcome_coupon_discount: number;
  primary_color: string;
  banner_text: string;
  banner_image_url?: string;
  filters: string[];
  created_at?: string;
  default_kwh_cost?: number;
  default_profit_margin?: number;
  default_production_deadline_days?: number;
  pix_key?: string;
  pix_receiver_name?: string;
  pix_receiver_city?: string;
  // Mobile visual customization
  mobile_hero_subtitle?: string;
  mobile_hero_image_url?: string;
  mobile_banner_title?: string;
  mobile_banner_highlight?: string;
  mobile_banner_description?: string;
  mobile_banner_image_url?: string;
  mobile_primary_color?: string;
  mobile_bg_color?: string;
  mobile_card_color?: string;
  // Desktop visual customization
  desktop_badge_text?: string;
  desktop_hero_headline?: string;
  desktop_hero_highlight?: string;
  desktop_hero_subheadline?: string;
  desktop_hero_image_url?: string;
  // Shipping & pickup
  pickup_enabled?: boolean;
  pickup_address?: string;
  fixed_shipping_enabled?: boolean;
  shipping_on_request_enabled?: boolean;
  origin_zip?: string;
  extra_shipping_days?: number;
}

export interface Sale {
  id: string;
  sale_number: string;
  customer_id: string;
  product_id?: string;
  customers?: {
    full_name?: string;
    name?: string;
    whatsapp: string;
    cpf?: string;
  };
  product_name_snapshot: string;
  product_description_snapshot?: string;
  sale_status: string;
  final_sale_price: number;
  estimated_profit_amount?: number;
  estimated_profit_margin?: number;
  coupon_code?: string;
  discount_amount?: number;
  created_at: string;
}

export interface CartItem extends Product {
  cartItemKey?: string;
  quantity: number;
  selectedVariation?: ProductVariation;
  selectedColor?: string;
  selectedSize?: string;
  selectedMaterial?: string;
  customizationText?: string;
}
