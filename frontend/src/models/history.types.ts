export type SearchType = 'pokemon_name' | 'pokemon_type' | 'ability_id';

export type DataMode = 'api' | 'demo';

export interface HistoryUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  created_at?: string;
}

export interface SearchHistoryItem {
  id: number;
  search_term: string;
  search_type: SearchType;
  found: boolean;
  searched_at: string;
  user: Pick<HistoryUser, 'id' | 'username' | 'email' | 'full_name'>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface HistoryResponse {
  data: SearchHistoryItem[];
  pagination: PaginationMeta;
  user?: HistoryUser;
}
