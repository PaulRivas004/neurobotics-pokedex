import type {
  AbilityDetail,
  AbilityListItem,
  NamedAPIResource,
  PokemonDetail,
  PokemonSummary,
} from '../models/pokemon.types';

const BASE_URL = 'https://pokeapi.co/api/v2';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const STAT_LABELS: Record<string, string> = {
  hp: 'HP',
  attack: 'Ataque',
  defense: 'Defensa',
  'special-attack': 'At. Esp.',
  'special-defense': 'Def. Esp.',
  speed: 'Velocidad',
};

const typeListCache = new Map<string, NamedAPIResource[]>();

export function extractIdFromUrl(url: string): number {
  const segments = url.split('/').filter(Boolean);
  return Number(segments[segments.length - 1]);
}

export function formatName(raw: string): string {
  return raw
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

interface RawPokemonResponse {
  id: number;
  name: string;
  height: number;
  weight: number;
  sprites: {
    front_default: string | null;
    other?: {
      'official-artwork'?: {
        front_default: string | null;
      };
    };
  };
  types: { slot: number; type: NamedAPIResource }[];
  stats: { base_stat: number; stat: NamedAPIResource }[];
  abilities: { ability: NamedAPIResource; is_hidden: boolean; slot: number }[];
}

interface RawAbilityResponse {
  id: number;
  name: string;
  generation: NamedAPIResource;
  names: { name: string; language: NamedAPIResource }[];
  effect_entries: {
    effect: string;
    short_effect: string;
    language: NamedAPIResource;
  }[];
  flavor_text_entries: {
    flavor_text: string;
    language: NamedAPIResource;
  }[];
  pokemon: { is_hidden: boolean; pokemon: NamedAPIResource }[];
}

function getSprite(raw: RawPokemonResponse): string | null {
  return raw.sprites.other?.['official-artwork']?.front_default ?? raw.sprites.front_default ?? null;
}

function mapPokemonSummary(raw: RawPokemonResponse): PokemonSummary {
  return {
    id: raw.id,
    name: raw.name,
    displayName: formatName(raw.name),
    sprite: getSprite(raw),
    types: raw.types
      .slice()
      .sort((a, b) => a.slot - b.slot)
      .map((entry) => entry.type.name),
  };
}

function mapPokemonDetail(raw: RawPokemonResponse): PokemonDetail {
  return {
    ...mapPokemonSummary(raw),
    heightMeters: raw.height / 10,
    weightKg: raw.weight / 10,
    stats: raw.stats.map((s) => ({
      name: s.stat.name,
      label: STAT_LABELS[s.stat.name] ?? formatName(s.stat.name),
      value: s.base_stat,
    })),
    abilities: raw.abilities
      .slice()
      .sort((a, b) => a.slot - b.slot)
      .map((entry) => ({
        id: extractIdFromUrl(entry.ability.url),
        name: entry.ability.name,
        displayName: formatName(entry.ability.name),
        isHidden: entry.is_hidden,
        slot: entry.slot,
      })),
  };
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError(0, 'No se pudo conectar con PokéAPI. Verifica tu conexión a internet.');
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new ApiError(404, 'Recurso no encontrado en PokéAPI.');
    }
    throw new ApiError(response.status, `Error de PokéAPI (HTTP ${response.status}).`);
  }

  return response.json() as Promise<T>;
}

async function fetchSummariesForResources(
  resources: NamedAPIResource[],
  signal?: AbortSignal
): Promise<PokemonSummary[]> {
  const settled = await Promise.allSettled(
    resources.map((item) =>
      fetchJson<RawPokemonResponse>(`${BASE_URL}/pokemon/${encodeURIComponent(item.name)}`, signal)
    )
  );

  if (signal?.aborted) {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    throw abortErr;
  }

  return settled
    .filter((res): res is PromiseFulfilledResult<RawPokemonResponse> => res.status === 'fulfilled')
    .map((res) => mapPokemonSummary(res.value));
}

export async function getPokemonList(
  page: number,
  pageSize: number,
  signal?: AbortSignal
): Promise<{ items: PokemonSummary[]; total: number }> {
  const offset = (page - 1) * pageSize;
  const list = await fetchJson<{ count: number; results: NamedAPIResource[] }>(
    `${BASE_URL}/pokemon?limit=${pageSize}&offset=${offset}`,
    signal
  );

  const items = await fetchSummariesForResources(list.results, signal);
  return { items, total: list.count };
}

export async function getPokemonTypes(signal?: AbortSignal): Promise<string[]> {
  const data = await fetchJson<{ results: NamedAPIResource[] }>(`${BASE_URL}/type?limit=40`, signal);
  return data.results
    .map((item) => item.name)
    .filter((name) => name !== 'unknown' && name !== 'shadow' && name !== 'stellar')
    .sort();
}

export async function getPokemonByType(
  type: string,
  page: number,
  pageSize: number,
  signal?: AbortSignal
): Promise<{ items: PokemonSummary[]; total: number }> {
  const normalizedType = type.trim().toLowerCase();
  let members = typeListCache.get(normalizedType);

  if (!members) {
    const data = await fetchJson<{ pokemon: { pokemon: NamedAPIResource }[] }>(
      `${BASE_URL}/type/${encodeURIComponent(normalizedType)}`,
      signal
    );
    members = data.pokemon.map((entry) => entry.pokemon);
    typeListCache.set(normalizedType, members);
  }

  const offset = (page - 1) * pageSize;
  const pageSlice = members.slice(offset, offset + pageSize);
  const items = await fetchSummariesForResources(pageSlice, signal);

  return { items, total: members.length };
}

export async function getPokemonByName(name: string, signal?: AbortSignal): Promise<PokemonDetail> {
  const normalized = name.trim().toLowerCase();
  if (!normalized) {
    throw new ApiError(400, 'Ingresa el nombre exacto de un Pokémon.');
  }
  const raw = await fetchJson<RawPokemonResponse>(
    `${BASE_URL}/pokemon/${encodeURIComponent(normalized)}`,
    signal
  );
  return mapPokemonDetail(raw);
}

export async function getAbilitiesList(
  page: number,
  pageSize: number,
  signal?: AbortSignal
): Promise<{ items: AbilityListItem[]; total: number }> {
  const offset = (page - 1) * pageSize;
  const data = await fetchJson<{ count: number; results: NamedAPIResource[] }>(
    `${BASE_URL}/ability?limit=${pageSize}&offset=${offset}`,
    signal
  );

  const items: AbilityListItem[] = data.results.map((item) => ({
    id: extractIdFromUrl(item.url),
    name: item.name,
    displayName: formatName(item.name),
  }));

  return { items, total: data.count };
}

export async function getAbilityById(
  idOrName: string,
  signal?: AbortSignal
): Promise<AbilityDetail> {
  const clean = idOrName.trim().toLowerCase();
  if (!clean) {
    throw new ApiError(400, 'Ingresa un identificador de habilidad válido.');
  }

  const raw = await fetchJson<RawAbilityResponse>(
    `${BASE_URL}/ability/${encodeURIComponent(clean)}`,
    signal
  );

  const esName = raw.names.find((n) => n.language.name === 'es')?.name;
  const enName = raw.names.find((n) => n.language.name === 'en')?.name;

  const esEffect = raw.effect_entries.find((e) => e.language.name === 'es');
  const enEffect = raw.effect_entries.find((e) => e.language.name === 'en');
  const chosenEffect = esEffect ?? enEffect;

  const esFlavor = raw.flavor_text_entries.find((f) => f.language.name === 'es')?.flavor_text;
  const enFlavor = raw.flavor_text_entries.find((f) => f.language.name === 'en')?.flavor_text;

  return {
    id: raw.id,
    name: raw.name,
    displayName: esName ?? enName ?? formatName(raw.name),
    language: esEffect ? 'es' : 'en',
    shortEffect: chosenEffect?.short_effect ?? 'Sin descripción corta disponible.',
    effect: chosenEffect?.effect ?? 'Sin descripción detallada disponible.',
    flavorText: (esFlavor ?? enFlavor ?? '').replace(/\s+/g, ' ').trim(),
    generation: formatName(raw.generation.name),
    pokemon: raw.pokemon.slice(0, 24).map((entry) => ({
      name: entry.pokemon.name,
      displayName: formatName(entry.pokemon.name),
      isHidden: entry.is_hidden,
    })),
  };
}
