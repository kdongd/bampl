import { request } from './client';

export type VenueCategory = 'BAR' | 'LOUNGE_BAR' | 'CLUB' | 'SOLO_BAR';
export type PriceType = 'FIXED' | 'RANGE' | 'VARIABLE' | 'FREE';

export type Price = {
  item: string;
  unit: string;
  type: PriceType;
  minWon: number | null;
  maxWon: number | null;
};

export type VenueSummary = {
  id: number;
  name: string;
  category: VenueCategory;
  categoryLabel: string;
  region: string;
  latitude: number | null;
  longitude: number | null;
  moods: string[];
  prices: Price[];
};

export type VenueList = {
  venues: VenueSummary[];
  nextCursor: number | null;
};

export type VenueQuery = {
  category?: VenueCategory;
  keyword?: string;
  cursor?: number;
  size?: number;
};

export function getVenues(query: VenueQuery = {}) {
  return request<VenueList>('/api/venues', { query });
}
