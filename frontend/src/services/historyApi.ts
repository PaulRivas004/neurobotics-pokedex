import type {
  DataMode,
  HistoryResponse,
  HistoryUser,
  SearchHistoryItem,
  SearchType,
} from '../models/history.types';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const DEMO_USERS_KEY = 'pokedex_demo_users_v1';
const DEMO_HISTORY_KEY = 'pokedex_demo_history_v1';

const SEED_USERS: HistoryUser[] = [
  { id: 1, username: 'ash_ketchum', email: 'ash@pueblo-paleta.test', full_name: 'Ash Ketchum' },
  { id: 2, username: 'misty_water', email: 'misty@celeste.test', full_name: 'Misty Waterflower' },
  { id: 3, username: 'brock_rock', email: 'brock@plateada.test', full_name: 'Brock Harrison' },
  { id: 4, username: 'cynthia_sinnoh', email: 'cynthia@sinnoh.test', full_name: 'Cynthia Shirona' },
];

function buildSeedHistory(): SearchHistoryItem[] {
  const now = Date.now();
  const h = (hoursAgo: number) => new Date(now - hoursAgo * 3600_000).toISOString();
  return [
    { id: 9, search_term: '65', search_type: 'ability_id', found: true, searched_at: h(1), user: SEED_USERS[3] },
    { id: 8, search_term: 'garchomp', search_type: 'pokemon_name', found: true, searched_at: h(3), user: SEED_USERS[3] },
    { id: 7, search_term: '99999', search_type: 'ability_id', found: false, searched_at: h(5), user: SEED_USERS[2] },
    { id: 6, search_term: 'onix', search_type: 'pokemon_name', found: true, searched_at: h(7), user: SEED_USERS[2] },
    { id: 5, search_term: 'starmie', search_type: 'pokemon_name', found: true, searched_at: h(9), user: SEED_USERS[1] },
    { id: 4, search_term: 'electric', search_type: 'pokemon_type', found: true, searched_at: h(12), user: SEED_USERS[0] },
    { id: 3, search_term: 'water', search_type: 'pokemon_type', found: true, searched_at: h(18), user: SEED_USERS[1] },
    { id: 2, search_term: 'charizard', search_type: 'pokemon_name', found: true, searched_at: h(24), user: SEED_USERS[0] },
    { id: 1, search_term: 'pikachu', search_type: 'pokemon_name', found: true, searched_at: h(48), user: SEED_USERS[0] },
  ];
}

function loadDemoUsers(): HistoryUser[] {
  try {
    const raw = localStorage.getItem(DEMO_USERS_KEY);
    if (raw) return JSON.parse(raw) as HistoryUser[];
  } catch {
  }
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(SEED_USERS));
  return SEED_USERS;
}

function loadDemoHistory(): SearchHistoryItem[] {
  try {
    const raw = localStorage.getItem(DEMO_HISTORY_KEY);
    if (raw) return JSON.parse(raw) as SearchHistoryItem[];
  } catch {
  }
  const seeded = buildSeedHistory();
  localStorage.setItem(DEMO_HISTORY_KEY, JSON.stringify(seeded));
  return seeded;
}

function paginateDemo(items: SearchHistoryItem[], page: number, limit: number): HistoryResponse {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    data: items.slice(start, start + limit),
    pagination: { page, limit, total, totalPages },
  };
}

class HttpClientError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new HttpClientError(
      response.status,
      (payload as { error?: string }).error ?? `Error HTTP ${response.status}`
    );
  }
  return payload as T;
}

function shouldFallbackToDemo(err: unknown): boolean {
  return !(err instanceof HttpClientError);
}

export async function getUsers(): Promise<{ users: HistoryUser[]; mode: DataMode }> {
  if (!API_BASE_URL) {
    return { users: loadDemoUsers(), mode: 'demo' };
  }
  try {
    const res = await apiRequest<{ data: HistoryUser[] }>('/users');
    return { users: res.data, mode: 'api' };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return { users: loadDemoUsers(), mode: 'demo' };
    }
    throw err;
  }
}

export async function createUser(payload: {
  username: string;
  email: string;
  full_name: string;
}): Promise<{ user: HistoryUser; mode: DataMode }> {
  if (API_BASE_URL) {
    try {
      const res = await apiRequest<{ data: HistoryUser }>('/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { user: res.data, mode: 'api' };
    } catch (err) {
      if (!shouldFallbackToDemo(err)) throw err;
    }
  }

  const users = loadDemoUsers();
  const normalizedUsername = payload.username.trim().toLowerCase();
  const normalizedEmail = payload.email.trim().toLowerCase();
  if (users.some((u) => u.username === normalizedUsername || u.email === normalizedEmail)) {
    throw new Error('Ya existe un usuario con ese username o correo.');
  }

  const nextUser: HistoryUser = {
    id: users.reduce((max, u) => Math.max(max, u.id), 0) + 1,
    username: normalizedUsername,
    email: normalizedEmail,
    full_name: payload.full_name.trim(),
    created_at: new Date().toISOString(),
  };
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify([...users, nextUser]));
  return { user: nextUser, mode: 'demo' };
}

export async function recordSearch(payload: {
  userId: number;
  searchTerm: string;
  searchType: SearchType;
  found: boolean;
}): Promise<{ mode: DataMode }> {
  if (API_BASE_URL) {
    try {
      await apiRequest('/history', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { mode: 'api' };
    } catch (err) {
      if (!shouldFallbackToDemo(err)) return { mode: 'api' };
    }
  }

  const users = loadDemoUsers();
  const user = users.find((u) => u.id === payload.userId) ?? users[0];
  const history = loadDemoHistory();
  const nextItem: SearchHistoryItem = {
    id: history.reduce((max, h) => Math.max(max, h.id), 0) + 1,
    search_term: payload.searchTerm.trim().toLowerCase(),
    search_type: payload.searchType,
    found: payload.found,
    searched_at: new Date().toISOString(),
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
    },
  };
  localStorage.setItem(DEMO_HISTORY_KEY, JSON.stringify([nextItem, ...history]));
  return { mode: 'demo' };
}

export async function getGlobalHistory(
  page: number,
  limit: number,
  term = ''
): Promise<{ response: HistoryResponse; mode: DataMode }> {
  if (API_BASE_URL) {
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (term.trim()) qs.set('term', term.trim());
      const res = await apiRequest<HistoryResponse>(`/history?${qs.toString()}`);
      return { response: res, mode: 'api' };
    } catch (err) {
      if (!shouldFallbackToDemo(err)) throw err;
    }
  }

  const all = loadDemoHistory();
  const cleanTerm = term.trim().toLowerCase();
  const filtered = cleanTerm
    ? all.filter((item) => item.search_term.toLowerCase().includes(cleanTerm))
    : all;
  return { response: paginateDemo(filtered, page, limit), mode: 'demo' };
}

export async function getHistoryByUser(
  identifier: string,
  page: number,
  limit: number
): Promise<{ response: HistoryResponse; mode: DataMode }> {
  const clean = identifier.trim();
  if (API_BASE_URL) {
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
      const res = await apiRequest<HistoryResponse>(
        `/history/user/${encodeURIComponent(clean)}?${qs.toString()}`
      );
      return { response: res, mode: 'api' };
    } catch (err) {
      if (!shouldFallbackToDemo(err)) throw err;
    }
  }

  const users = loadDemoUsers();
  const matched = /^\d+$/.test(clean)
    ? users.find((u) => u.id === Number(clean))
    : users.find(
        (u) =>
          u.username.toLowerCase() === clean.toLowerCase() ||
          u.email.toLowerCase() === clean.toLowerCase()
      );

  if (!matched) {
    throw new Error(`No se encontró ningún usuario para "${clean}".`);
  }

  const items = loadDemoHistory().filter((item) => item.user.id === matched.id);
  return {
    response: { ...paginateDemo(items, page, limit), user: matched },
    mode: 'demo',
  };
}
