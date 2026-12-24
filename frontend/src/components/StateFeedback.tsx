import type { ReactNode } from 'react';

export function LoadingState({ message = 'Cargando datos...' }: { message?: string }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Ocurrió un problema',
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-box state-error" role="alert">
      <h3>{title}</h3>
      <p>{message}</p>
      {action && <div className="state-action">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title = 'Sin resultados',
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-box">
      <h3>{title}</h3>
      <p>{message}</p>
      {action && <div className="state-action">{action}</div>}
    </div>
  );
}
