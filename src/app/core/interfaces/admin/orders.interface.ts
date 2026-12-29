export interface CreateOrderItem {
  product_id: string;
  color?: string;
  quantity: number;
  price: number;
  product_name: string;
  cable_config?: { watts: number; length_cm: number } | null;
}

export type PaymentMethod =
  | 'card'
  | 'pos'
  | 'pos_bog'
  | 'pos_tbc'
  | 'pos_liberty'
  | 'installment_tbc'
  | 'installment_bog'
  | 'installment_credo'
  | 'part_by_part_bog'
  | 'cash'
  | 'transfer'
  | 'transfer_bog'
  | 'transfer_tbc'
  | 'transfer_extra'
  | 'cash_on_delivery'
  | 'consignment'
  | 'gift'
  | 'no';

export type FulfillmentMethod = 'store_pickup' | 'courier';

export interface CreateOrderRequest {
  status?: string;
  payment_method?: PaymentMethod;
  fulfillment_method?: FulfillmentMethod;
  personal_number?: string;
  source_comment?: string;
  is_installment_sale?: boolean;
  is_product_exchange?: boolean;
  amount?: number;
  customer_type?: string;
  customer_name?: string;
  customer_surname?: string;
  organization_type?: string;
  organization_name?: string;
  organization_code?: string;
  email?: string;
  phone_number?: string;
  secondary_phone_number?: string;
  address?: string;
  city?: string;
  region?: string;
  details?: string;
  delivery_type?: string;
  delivery_time?: string;
  delivery_price?: number;
  comment?: string;
  user_id?: number;
  created_at?: string;
  items?: CreateOrderItem[];
}

export interface UpdateOrderRequest extends CreateOrderRequest {
  is_fina_cleared?: boolean;
  is_payment_received?: boolean;
}

export interface OrderItemFields {
  product_id: string;
  product_name: string;
  color: string;
  quantity: number;
  price: number;
  image_url: string | null;
}

export interface OrderFormFields {
  status: string;
  customer_type: string;
  customer_name: string;
  customer_surname: string;
  organization_type: string;
  organization_name: string;
  organization_code: string;
  email: string;
  phone_number: string;
  secondary_phone_number: string;
  city: string;
  region: string;
  address: string;
  details: string;
  delivery_type: string;
  delivery_time: string;
  delivery_price: string;
  comment: string;
  amount: string;
  payment_method: PaymentMethod | '';
  fulfillment_method: FulfillmentMethod;
  personal_number: string;
  source_comment: string;
  is_installment_sale: boolean;
  is_product_exchange: boolean;
  created_at: string;
}
