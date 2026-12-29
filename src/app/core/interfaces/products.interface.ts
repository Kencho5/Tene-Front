import { FulfillmentMethod, PaymentMethod } from '@core/interfaces/admin/orders.interface';

export interface ProductCategory {
  id: number;
  name: string;
  slug: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ProductSeo {
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string[] | null;
  slug: string | null;
  search_terms: string[] | null;
  faqs: ProductFaq[] | null;
  og_image_uuid: string | null;
  no_index: boolean | null;
}

export interface ProductVideo {
  platform: 'youtube' | 'facebook';
  url: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  price: number;
  discount: number;
  discounted_price: string | null;
  quantity: number;
  specifications: Record<string, Array<{ name: string; value: string }>>;
  warranty: string;
  brand_id: number;
  brand_name: string;
  cable_type_id: number | null;
  enabled: boolean;
  categories: ProductCategory[];
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  product_id: string;
  image_uuid: string;
  color: string;
  is_primary: boolean;
  extension: string;
  quantity: number;
}

export interface ProductResponse {
  data: Product;
  images: ProductImage[];
  videos: ProductVideo[];
  categories: ProductCategory[];
  seo?: ProductSeo | null;
}

export interface ProductSearchResponse {
  products: ProductResponse[];
  total: number;
  limit: number;
  offset: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor: string;
  selectedImageId: string;
  selectedImageExtension: string;
  selectedImageQuantity: number;
  cableConfig?: {
    variantId: number;
    cableTypeId: number;
    watts: number;
    lengthCm: number;
    price: number;
    warranty: string;
  };
  combo?: CartItemCombo;
}

export interface CartItemCombo {
  offerId: number;
  group: string;
  title: string;
  pricingType: 'addon_price' | 'bundle_price';
  isMain: boolean;
  unitPrice: number;
  regularPrice: number;
}

export interface CheckoutFields {
  customer_type: string;
  individual: {
    name: string;
    surname: string;
  };
  company: {
    organization_type: string;
    organization_name: string;
    organization_code: string;
  };
  email: string;
  phone_number: string;
  address: string;
  guest_city: string;
  guest_region: string;
  guest_address: string;
  guest_details: string;
  delivery_type: string;
  delivery_time: string;
  payment_method: CheckoutPaymentMethod | '';
  comment: string;
}

export type CheckoutPaymentMethod = 'card' | 'cash_on_delivery';

export interface ProductCategoryCard {
  text: string;
  image: string;
  route: string;
  categoryId?: number;
  color?: string;
}

export interface CheckoutRequest {
  customer_type: string;
  name?: string;
  surname?: string;
  organization_type?: string;
  organization_name?: string;
  organization_code?: string;
  email: string;
  phone_number: string;
  phone_verification_token?: string;
  address: string;
  city: string;
  region?: string;
  details: string;
  delivery_type: string;
  delivery_time: string;
  payment_method: CheckoutPaymentMethod;
  comment?: string;
  comment_image_uuids?: string[];
  referral_code?: string;
  items: {
    product_id: string;
    quantity: number;
    color: string;
    cable_config?: { watts: number; length_cm: number };
    combo?: { offer_id: number; group: string };
  }[];
}

export interface CheckoutResponse {
  order_id: string;
  checkout_url: string | null;
}

export interface CommentImageUploadItem {
  content_type: string;
}

export interface CommentImagePresignedResponse {
  images: Array<{
    image_uuid: string;
    upload_url: string;
    public_url: string;
  }>;
}

export type OrderStatus =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'expired'
  | 'processing'
  | 'prepared'
  | 'holiday_delay'
  | 'shipped'
  | 'shipped_location'
  | 'shipped_location_same_day'
  | 'shipped_location_next_day'
  | 'shipped_location_rustavi_ponichala'
  | 'shipped_onway'
  | 'shipped_same_day'
  | 'shipped_one_hour'
  | 'delivered'
  | 'sold_on_site'
  | 'finance_cleared'
  | 'refunded'
  | 'partially_refunded'
  | 'taken_out';

export interface Order {
  id: number;
  user_id: number;
  order_id: string;
  status: OrderStatus;
  payment_id: number | null;
  amount: number;
  currency: string;
  customer_type: string;
  customer_name: string | null;
  customer_surname: string | null;
  organization_type: string | null;
  organization_name: string | null;
  organization_code: string | null;
  email: string;
  phone_number: number;
  secondary_phone_number: string | null;
  address: string;
  city: string;
  region: string | null;
  details: string;
  comment: string | null;
  comment_images?: OrderCommentImage[];
  delivery_type: string;
  delivery_time: string;
  delivery_price: number | null;
  checkout_url: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  source: OrderSource;
  created_by_user_id: number | null;
  payment_method: PaymentMethod | null;
  fulfillment_method: FulfillmentMethod | null;
  personal_number: string | null;
  source_comment: string | null;
  is_installment_sale: boolean;
  is_product_exchange: boolean;
  is_fina_cleared: boolean;
  is_payment_received: boolean;
  partner_id: number | null;
  partner_commission: number | null;
  external_order_id: string | null;
  referral_code: string | null;
  referral_discount: number | null;
  created_by?: OrderCreator;
  partner?: OrderPartner;
  referrer?: OrderReferrer;
}

export interface OrderReferrer {
  id: number;
  name: string;
  email: string;
  reward: number;
}

export interface OrderPartner {
  id: number;
  company_name: string;
  name: string;
  email: string;
  phone_number: string | null;
}

export type OrderSource = 'web' | 'admin';

export interface OrderCreator {
  id: number;
  name: string;
  email: string;
}

export interface OrderCommentImage {
  image_uuid: string;
  url: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: string;
  product_sku: string;
  color: string | null;
  quantity: number;
  price_at_purchase: number;
  product_name: string;
  product_image: ProductImage | null;
  created_at: string;
  cable_config?: { watts: number; length_cm: number } | null;
  combo_offer_id?: number | null;
  combo_title?: string | null;
  combo_group?: string | null;
  regular_price?: number | string | null;
  partner_price?: string | null;
}

export interface OrderSearchResponse {
  orders: Order[];
  total: number;
  total_amount: number;
  web_amount: number;
  admin_amount: number;
  web_count: number;
  admin_count: number;
  limit: number;
  offset: number;
}

export interface ProductBrandCard {
  brand: string;
  brandId: number;
  title: string;
  color: string;
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface BrandFacet {
  id: number;
  name: string;
  count: number;
}

export interface CategoryFacet {
  id: number;
  parent_id: number | null;
  name: string;
  count: number;
}

export interface ProductFacets {
  brands: BrandFacet[];
  colors: FacetValue[];
  categories: CategoryFacet[];
}
