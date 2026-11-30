export interface StoreLocation {
  id: number;
  title: string;
  address: string | null;
  working_hours: string | null;
  assortment: string | null;
  latitude: number;
  longitude: number;
  distance_km: number | null;
}

export interface Coordinates {
  lat: number;
  lng: number;
}
