interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  itemLabel = 'registros',
  onPageChange,
  disabled = false,
}: PaginationProps) {
  if (totalPages <= 1 && !totalItems) return null;

  return (
    <nav className="pagination" aria-label="Paginación">
      <button
        type="button"
        className="btn btn-secondary"
        disabled={disabled || page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ← Anterior
      </button>

      <div className="pagination-info">
        <span>
          Página <strong>{page}</strong> de <strong>{totalPages}</strong>
        </span>
        {typeof totalItems === 'number' && (
          <small>
            ({totalItems} {itemLabel})
          </small>
        )}
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        disabled={disabled || page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente →
      </button>
    </nav>
  );
}
