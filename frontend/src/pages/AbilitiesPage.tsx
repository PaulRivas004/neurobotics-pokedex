import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import type { AbilityListItem } from '../models/pokemon.types';
import { getAbilitiesList } from '../services/pokeApi';

const PAGE_SIZE = 20;

export function AbilitiesPage() {
  const navigate = useNavigate();
  const [abilityIdInput, setAbilityIdInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const [items, setItems] = useState<AbilityListItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getAbilitiesList(page, PAGE_SIZE, controller.signal)
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setError((err as Error).message || 'No se pudo cargar el listado de habilidades.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page]);

  function handleLookupSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = abilityIdInput.trim();
    if (!clean) {
      setInputError('Ingresa un ID numérico (ej. 65 o prueba 99999).');
      return;
    }
    setInputError(null);
    navigate(`/habilidades/${encodeURIComponent(clean)}`);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Habilidades Pokémon</h1>
          <p className="muted">
            Listado general paginado desde PokéAPI y consulta directa por identificador.
          </p>
        </div>
      </div>

      <section className="toolbar">
        <form className="search-form" onSubmit={handleLookupSubmit}>
          <input
            type="text"
            className="input"
            value={abilityIdInput}
            onChange={(e) => setAbilityIdInput(e.target.value)}
            placeholder="Consultar habilidad por ID (ej. 65, 34 o 99999)"
            aria-label="Consultar habilidad por ID"
          />
          <button type="submit" className="btn btn-primary">
            Consultar ID
          </button>
        </form>
        {inputError && <span className="inline-error">{inputError}</span>}
      </section>

      {loading && <LoadingState message="Cargando habilidades..." />}

      {!loading && error && <ErrorState message={error} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState message="No se encontraron habilidades." />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="card table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Slug API</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {items.map((ability) => (
                  <tr key={ability.id}>
                    <td>
                      <span className="pokemon-id">#{ability.id}</span>
                    </td>
                    <td>
                      <strong>{ability.displayName}</strong>
                    </td>
                    <td className="muted">{ability.name}</td>
                    <td>
                      <Link to={`/habilidades/${ability.id}`} className="table-link">
                        Ver detalle →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            itemLabel="habilidades"
            onPageChange={setPage}
            disabled={loading}
          />
        </>
      )}
    </div>
  );
}
