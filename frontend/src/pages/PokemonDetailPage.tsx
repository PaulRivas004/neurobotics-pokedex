import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { TypeBadge } from '../components/TypeBadge';
import type { PokemonDetail } from '../models/pokemon.types';
import { ApiError, getPokemonByName } from '../services/pokeApi';

export function PokemonDetailPage() {
  const { name = '' } = useParams();
  const [pokemon, setPokemon] = useState<PokemonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getPokemonByName(name, controller.signal)
      .then(setPokemon)
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        const msg =
          err instanceof ApiError && err.status === 404
            ? `No se encontró el Pokémon "${name}".`
            : (err as Error).message;
        setError(msg);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [name]);

  if (loading) return <LoadingState message="Cargando ficha del Pokémon..." />;

  if (error || !pokemon) {
    return (
      <ErrorState
        title="Pokémon no encontrado"
        message={error ?? 'No hay información para mostrar.'}
        action={
          <Link to="/" className="btn btn-primary">
            ← Volver al inicio
          </Link>
        }
      />
    );
  }

  const totalStats = pokemon.stats.reduce((sum, s) => sum + s.value, 0);

  return (
    <div className="stack-lg">
      <div className="breadcrumb-row">
        <Link to="/" className="btn btn-secondary">
          ← Volver al listado
        </Link>
      </div>

      <section className="detail-layout card">
        <div className="detail-hero">
          <span className="pokemon-id large">#{String(pokemon.id).padStart(3, '0')}</span>
          {pokemon.sprite && <img src={pokemon.sprite} alt={pokemon.displayName} className="detail-image" />}
          <h1>{pokemon.displayName}</h1>
          <div className="type-list centered">
            {pokemon.types.map((type) => (
              <TypeBadge key={type} type={type} />
            ))}
          </div>
          <div className="meta-pair">
            <div>
              <span className="muted">Altura</span>
              <strong>{pokemon.heightMeters.toFixed(1)} m</strong>
            </div>
            <div>
              <span className="muted">Peso</span>
              <strong>{pokemon.weightKg.toFixed(1)} kg</strong>
            </div>
          </div>
        </div>

        <div className="detail-panels">
          <div>
            <h2>Estadísticas base</h2>
            <div className="stats-list">
              {pokemon.stats.map((stat) => {
                const percent = Math.min(100, Math.round((stat.value / 180) * 100));
                return (
                  <div key={stat.name} className="stat-row">
                    <span className="stat-label">{stat.label}</span>
                    <strong className="stat-value">{stat.value}</strong>
                    <div className="stat-track">
                      <div className="stat-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
              <div className="stat-total">
                <span>Total base</span>
                <strong>{totalStats}</strong>
              </div>
            </div>
          </div>

          <div>
            <h2>Habilidades</h2>
            <p className="muted small-gap">Selecciona una habilidad para ver su detalle por ID.</p>
            <div className="ability-card-list">
              {pokemon.abilities.map((ability) => (
                <Link key={ability.id} to={`/habilidades/${ability.id}`} className="ability-link-card">
                  <div>
                    <strong>{ability.displayName}</strong>
                    <span className="muted">ID #{ability.id}</span>
                  </div>
                  <span className={`tag ${ability.isHidden ? 'tag-hidden' : ''}`}>
                    {ability.isHidden ? 'Oculta' : 'Normal'}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
