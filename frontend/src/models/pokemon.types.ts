export interface NamedAPIResource {
  name: string;
  url: string;
}

export interface PokemonSummary {
  id: number;
  name: string;
  displayName: string;
  sprite: string | null;
  types: string[];
}

export interface PokemonStat {
  name: string;
  label: string;
  value: number;
}

export interface PokemonAbilitySlot {
  id: number;
  name: string;
  displayName: string;
  isHidden: boolean;
  slot: number;
}

export interface PokemonDetail extends PokemonSummary {
  heightMeters: number;
  weightKg: number;
  stats: PokemonStat[];
  abilities: PokemonAbilitySlot[];
}

export interface AbilityListItem {
  id: number;
  name: string;
  displayName: string;
}

export interface AbilityPokemonRef {
  name: string;
  displayName: string;
  isHidden: boolean;
}

export interface AbilityDetail {
  id: number;
  name: string;
  displayName: string;
  language: 'es' | 'en';
  shortEffect: string;
  effect: string;
  flavorText: string;
  generation: string;
  pokemon: AbilityPokemonRef[];
}
