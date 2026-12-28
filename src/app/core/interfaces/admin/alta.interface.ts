export type AltaPricingMode = 'fixed' | 'margin';

export interface AltaSettings {
  is_enabled: boolean;
  start_hour: number;
  end_hour: number;
  interval_hours: number;
}

export interface AltaSyncRun {
  id: number;
  is_manual: boolean;
  status: 'running' | 'success' | 'failed';
  created_count: number;
  updated_count: number;
  delisted_count: number;
  errors: string[];
  started_at: string;
  finished_at: string | null;
}

export interface AltaStatus {
  is_configured: boolean;
  is_running: boolean;
  next_sync_at: string | null;
  settings: AltaSettings;
  runs: AltaSyncRun[];
}

export interface AltaProduct {
  product_id: string;
  alta_item: number;
  sku: string;
  mpn: string | null;
  name: string;
  brand_name: string | null;
  alta_price: string;
  price: string;
  quantity: number;
  enabled: boolean;
  is_listed: boolean;
  pricing_mode: AltaPricingMode | null;
  pricing_value: string | null;
  image_uuid: string | null;
  image_extension: string | null;
}

export interface AltaPricingRequest {
  pricing_mode: AltaPricingMode;
  pricing_value: number;
  enabled: boolean;
}
