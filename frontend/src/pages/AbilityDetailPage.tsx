import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { useActiveUser } from '../hooks/useActiveUser';
import type { AbilityDetail } from '../models/pokemon.types';
import { recordSearch } from '../services/historyApi';
import { ApiError, getAbilityById } from '../services/pokeApi';

export function AbilityDetailPage() {
  const { id = '' } = useParams();
  const { activeUser, setDataMode } = useActiveUser();

  const [ability, setAbility] = useState<AbilityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loggedKeyRef = useRef<string | null>(null);
  const lastOutcomeRef = useRef<{ id: string; found: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setAbility(null);
    lastOutcomeRef.current = null;

    getAbilityById(id, controller.signal)
      .then((data) => {
        setAbility(data);
        lastOutcomeRef.current = { id, found: true };
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        const msg =
          err instanceof ApiError && err.status === 404
            ? `No existe ninguna habilidad con el identificador "${id}".`
            : (err as Error).message || 'No se pudo consultar la habilidad.';
        setError(msg);
        lastOutcomeRef.current = { id, found: false };
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (loading || !activeUser || !lastOutcomeRef.current) return;
    if (lastOutcomeRef.current.id !== id) return;

    const key = `${activeUser.id}:${id}`;
    if (loggedKeyRef.current === key) return;
    loggedKeyRef.current = key;

    void recordSearch({
      userId: activeUser.id,
      searchTerm: id,
      searchType: 'ability_id',
      found: lastOutcomeRef.current.found,
    }).then((res) => setDataMode(res.mode));
  }, [loading, id, activeUser, setDataMode]);

  if (loading) return <LoadingState message={`Consultando habilidad #${id}...`} />;

  if (error || !ability) {
    return (
      <div className="stack-lg">
        <Link to="/habilidades" className="btn btn-secondary fit-content">
          ← Volver a habilidades
        </Link>
        <ErrorState
          title="ID de habilidad no encontrado"
          message={error ?? 'El identificador solicitado no existe en PokéAPI.'}
          action={
            <Link to="/habilidades" className="btn btn-primary">
              Probar otro ID
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="breadcrumb-row">
        <Link to="/habilidades" className="btn btn-secondary">
          ← Volver a habilidades
        </Link>
      </div>

      <section className="card ability-detail-card">
        <div className="ability-header">
          <div>
            <span className="pokemon-id large">Habilidad #{ability.id}</span>
            <h1>{ability.displayName}</h1>
            <p className="muted">
              Slug: <code>{ability.name}</code> · {ability.generation}
            </p>
          </div>
          <span className="tag">
            {ability.language === 'es' ? 'Descripción en ES' : 'Texto en EN (fallback PokéAPI)'}
          </span>
        </div>

        <div className="detail-block">
          <h3>Resumen</h3>
          <p>{ability.shortEffect}</p>
        </div>

        <div className="detail-block">
          <h3>Efecto detallado</h3>
          <p>{ability.effect}</p>
        </div>

        {ability.flavorText && (
          <div className="detail-block">
            <h3>Nota de Pokédex</h3>
            <p className="muted">{ability.flavorText}</p>
          </div>
        )}

        <div className="detail-block">
          <h3>Pokémon que poseen esta habilidad (primeros {ability.pokemon.length})</h3>
          <div className="chip-row">
            {ability.pokemon.map((poke) => (
              <Link key={poke.name} to={`/pokemon/${poke.name}`} className="chip-link">
                {poke.displayName} {poke.isHidden ? '(Oculta)' : ''}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
