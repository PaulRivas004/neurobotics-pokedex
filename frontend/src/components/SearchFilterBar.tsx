import type { FormEvent } from 'react';
import { formatName } from '../services/pokeApi';

interface SearchFilterBarProps {
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  selectedType: string;
  types: string[];
  onTypeChange: (value: string) => void;
  onSearchSubmit: (e: FormEvent) => void;
  onClear: () => void;
  loading?: boolean;
}

export function SearchFilterBar({
  searchValue,
  onSearchValueChange,
  selectedType,
  types,
  onTypeChange,
  onSearchSubmit,
  onClear,
  loading = false,
}: SearchFilterBarProps) {
  return (
    <section className="toolbar" aria-label="Buscar y filtrar Pokémon">
      <form className="search-form" onSubmit={onSearchSubmit}>
        <input
          type="text"
          className="input"
          value={searchValue}
          onChange={(e) => onSearchValueChange(e.target.value)}
          placeholder="Buscar Pokémon por nombre exacto (ej. pikachu)"
          aria-label="Buscar Pokémon por nombre exacto"
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          Buscar
        </button>
      </form>

      <div className="filter-group">
        <select
          className="input select"
          value={selectedType}
          onChange={(e) => onTypeChange(e.target.value)}
          aria-label="Filtrar por tipo"
          disabled={loading}
        >
          <option value="">Todos los tipos</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {formatName(type)}
            </option>
          ))}
        </select>

        {(searchValue || selectedType) && (
          <button type="button" className="btn btn-secondary" onClick={onClear} disabled={loading}>
            Limpiar
          </button>
        )}
      </div>
    </section>
  );
}
