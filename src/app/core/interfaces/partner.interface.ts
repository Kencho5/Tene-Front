import { Order } from '@core/interfaces/products.interface';

export interface PartnerBalance {
  order_count: number;
  earned: number;
  pending: number;
  paid: number;
  balance: number;
}

export interface PartnerOverview extends PartnerBalance {
  user_id: number;
  company_name: string;
  website: string | null;
  phone_number: string | null;
  iban: string | null;
  discount_percent: string;
  is_active: boolean;
  note: string | null;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface PartnerRequest {
  user_id?: number;
  company_name: string;
  website: string | null;
  phone_number: string | null;
  iban: string | null;
  discount_percent: number;
  is_active: boolean;
  note: string | null;
}

export interface PartnerListParams {
  search?: string;
  is_active?: boolean;
  limit?: number;
  offset?: number;
}

export interface PartnerSearchResponse {
  partners: PartnerOverview[];
  total: number;
  limit: number;
  offset: number;
}

export interface PartnerPayout {
  id: number;
  partner_id: number;
  amount: number;
  note: string | null;
  created_by_user_id: number | null;
  created_by_name: string | null;
  created_at: string;
}

export interface PartnerPayoutRequest {
  amount?: number;
  note?: string;
}

export interface PartnerPriceOverride {
  discount_percent: string | null;
  discounted_price: string | null;
}

export interface PartnerProductDiscount extends PartnerPriceOverride {
  product_id: string;
  product_name: string;
  sku: string;
  cable_type_id: number | null;
  image_uuid: string | null;
  image_extension: string | null;
  retail_price: string;
  updated_at: string;
}

export type PartnerProductDiscountRequest = { discount_percent: number } | { discounted_price: number };

export interface PartnerOrderItemRequest {
  product_id: string;
  color?: string | null;
  quantity: number;
  sale_price?: number | null;
}

export interface PartnerDeliveryRequest {
  delivery_type: 'delivery';
  delivery_time: string;
  city: string | null;
  region: string | null;
}

export interface PartnerQuoteRequest extends PartnerDeliveryRequest {
  items: PartnerOrderItemRequest[];
}

export type PartnerOrderCustomer =
  | { customer_type: 'individual'; name: string; surname: string }
  | {
      customer_type: 'company';
      organization_type: string;
      organization_name: string;
      organization_code: string;
    };

export type PartnerOrderRequest = PartnerOrderCustomer &
  PartnerDeliveryRequest & {
    email: string | null;
    phone_number: string;
    secondary_phone_number: string | null;
    address: string;
    details: string | null;
    comment: string | null;
    external_order_id: string | null;
    items: PartnerOrderItemRequest[];
  };

export interface PartnerQuoteLine {
  product_id: string;
  product_name: string;
  color: string | null;
  quantity: number;
  image: { image_uuid: string; extension: string } | null;
  retail_price: string;
  partner_price: string;
  sale_price: string;
  commission: string;
}

export interface PartnerQuoteResponse {
  lines: PartnerQuoteLine[];
  subtotal: string;
  partner_subtotal: string;
  delivery_price: string;
  cash_on_delivery_fee: string;
  total: string;
  commission: string;
}

export interface PartnerCreateOrderResponse {
  order_id: string;
  commission: string;
  total: string;
}

export interface PartnerApiKey {
  id: number;
  partner_id: number;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface PartnerApiKeyCreated extends PartnerApiKey {
  secret: string;
}

export interface PartnerOrderParams {
  search?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export interface PartnerOrderSearchResponse {
  orders: Order[];
  total: number;
  limit: number;
  offset: number;
}

export interface PartnerDraftLine {
  product_id: string;
  product_name: string;
  sku: string;
  image_uuid: string | null;
  image_extension: string | null;
  color: string | null;
  colors: string[];
  quantity: number;
  sale_price: string;
}
