import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { PokemonCard } from '../components/PokemonCard';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { TypeBadge } from '../components/TypeBadge';
import { useActiveUser } from '../hooks/useActiveUser';
import type { PokemonDetail, PokemonSummary } from '../models/pokemon.types';
import { recordSearch } from '../services/historyApi';
import {
  ApiError,
  formatName,
  getPokemonByName,
  getPokemonByType,
  getPokemonList,
  getPokemonTypes,
} from '../services/pokeApi';

const PAGE_SIZE = 12;

export function HomePage() {
  const { activeUser, setDataMode } = useActiveUser();

  const [types, setTypes] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearchName, setActiveSearchName] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<PokemonSummary[]>([]);
  const [exactMatch, setExactMatch] = useState<PokemonDetail | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getPokemonTypes(controller.signal)
      .then(setTypes)
      .catch(() => {
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (activeSearchName) return;

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setExactMatch(null);

    const task = selectedType
      ? getPokemonByType(selectedType, page, PAGE_SIZE, controller.signal)
      : getPokemonList(page, PAGE_SIZE, controller.signal);

    task
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setItems([]);
        setTotal(0);
        setError((err as Error).message || 'Error al cargar los Pokémon.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [selectedType, page, activeSearchName]);

  async function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const term = searchInput.trim().toLowerCase();

    if (!term) {
      setActiveSearchName('');
      setExactMatch(null);
      setError(null);
      setPage(1);
      return;
    }

    setSelectedType('');
    setActiveSearchName(term);
    setLoading(true);
    setError(null);
    setExactMatch(null);
    setItems([]);

    try {
      const detail = await getPokemonByName(term);
      setExactMatch(detail);
      setItems([detail]);
      setTotal(1);

      if (activeUser) {
        const saved = await recordSearch({
          userId: activeUser.id,
          searchTerm: term,
          searchType: 'pokemon_name',
          found: true,
        });
        setDataMode(saved.mode);
      }
    } catch (err) {
      const message =
        err instanceof ApiError && err.status === 404
          ? `No existe un Pokémon con el nombre exacto "${term}".`
          : (err as Error).message || 'No se pudo realizar la búsqueda.';
      setError(message);

      if (activeUser) {
        const saved = await recordSearch({
          userId: activeUser.id,
          searchTerm: term,
          searchType: 'pokemon_name',
          found: false,
        });
        setDataMode(saved.mode);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleTypeChange(nextType: string) {
    setSearchInput('');
    setActiveSearchName('');
    setExactMatch(null);
    setSelectedType(nextType);
    setPage(1);

    if (nextType && activeUser) {
      const saved = await recordSearch({
        userId: activeUser.id,
        searchTerm: nextType,
        searchType: 'pokemon_type',
        found: true,
      });
      setDataMode(saved.mode);
    }
  }

  function handleClear() {
    setSearchInput('');
    setActiveSearchName('');
    setSelectedType('');
    setExactMatch(null);
    setError(null);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Explorador Pokédex</h1>
          <p className="muted">
            Consulta por nombre exacto, filtra por tipo y revisa estadísticas y habilidades en tiempo real.
          </p>
        </div>
      </div>

      <SearchFilterBar
        searchValue={searchInput}
        onSearchValueChange={setSearchInput}
        selectedType={selectedType}
        types={types}
        onTypeChange={handleTypeChange}
        onSearchSubmit={handleSearchSubmit}
        onClear={handleClear}
        loading={loading}
      />

      {loading && <LoadingState message="Consultando PokéAPI..." />}

      {!loading && error && (
        <ErrorState
          title="Búsqueda sin resultados"
          message={error}
          action={
            <button type="button" className="btn btn-primary" onClick={handleClear}>
              Volver al listado
            </button>
          }
        />
      )}

      {!loading && !error && exactMatch && (
        <section className="quick-detail card">
          <div className="quick-detail-media">
            {exactMatch.sprite && <img src={exactMatch.sprite} alt={exactMatch.displayName} />}
          </div>
          <div className="quick-detail-body">
            <span className="pokemon-id">#{String(exactMatch.id).padStart(3, '0')}</span>
            <h2>{exactMatch.displayName}</h2>
            <div className="type-list">
              {exactMatch.types.map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
            </div>
            <div className="quick-stats">
              {exactMatch.stats.slice(0, 4).map((stat) => (
                <div key={stat.name} className="quick-stat-item">
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                </div>
              ))}
            </div>
            <div className="chip-row">
              {exactMatch.abilities.map((ab) => (
                <Link key={ab.id} to={`/habilidades/${ab.id}`} className="chip-link">
                  {ab.displayName} {ab.isHidden ? '(Oculta)' : ''}
                </Link>
              ))}
            </div>
            <Link to={`/pokemon/${exactMatch.name}`} className="btn btn-primary">
              Ver detalle completo
            </Link>
          </div>
        </section>
      )}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          message="No se encontraron Pokémon para los filtros actuales."
          action={
            <button type="button" className="btn btn-secondary" onClick={handleClear}>
              Mostrar todos
            </button>
          }
        />
      )}

      {!loading && !error && !exactMatch && items.length > 0 && (
        <>
          <div className="section-meta">
            <span>
              {selectedType
                ? `Tipo seleccionado: ${formatName(selectedType)}`
                : 'Listado general de Pokémon'}
            </span>
            <span className="muted">{total} disponibles</span>
          </div>

          <div className="pokemon-grid">
            {items.map((pokemon) => (
              <PokemonCard key={pokemon.id} pokemon={pokemon} />
            ))}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            itemLabel="Pokémon"
            onPageChange={setPage}
            disabled={loading}
          />
        </>
      )}
    </div>
  );
}
