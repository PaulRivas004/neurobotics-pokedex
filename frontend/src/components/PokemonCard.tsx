import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { PokemonSummary } from '../models/pokemon.types';
import { TypeBadge } from './TypeBadge';

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="16" fill="#1e293b"/>
      <circle cx="60" cy="60" r="34" fill="#334155" stroke="#64748b" stroke-width="4"/>
      <line x1="26" y1="60" x2="94" y2="60" stroke="#64748b" stroke-width="4"/>
      <circle cx="60" cy="60" r="10" fill="#0f172a" stroke="#94a3b8" stroke-width="4"/>
    </svg>`
  );

export function PokemonCard({ pokemon }: { pokemon: PokemonSummary }) {
  const [imgSrc, setImgSrc] = useState(pokemon.sprite ?? FALLBACK_SVG);

  return (
    <Link to={`/pokemon/${pokemon.name}`} className="pokemon-card">
      <div className="pokemon-card-head">
        <span className="pokemon-id">#{String(pokemon.id).padStart(3, '0')}</span>
      </div>
      <div className="pokemon-card-image">
        <img
          src={imgSrc}
          alt={pokemon.displayName}
          loading="lazy"
          onError={() => setImgSrc(FALLBACK_SVG)}
        />
      </div>
      <h3 className="pokemon-card-name">{pokemon.displayName}</h3>
      <div className="type-list">
        {pokemon.types.map((type) => (
          <TypeBadge key={type} type={type} />
        ))}
      </div>
    </Link>
  );
}
