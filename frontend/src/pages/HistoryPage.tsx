import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Pagination } from '../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { useActiveUser } from '../hooks/useActiveUser';
import type { HistoryUser, SearchHistoryItem, SearchType } from '../models/history.types';
import { createUser, getGlobalHistory, getHistoryByUser } from '../services/historyApi';

const PAGE_SIZE = 10;

const SEARCH_TYPE_LABELS: Record<SearchType, string> = {
  pokemon_name: 'Nombre Pokémon',
  pokemon_type: 'Tipo Pokémon',
  ability_id: 'Habilidad por ID',
};

export function HistoryPage() {
  const { users, dataMode, setDataMode, refreshUsers } = useActiveUser();

  const [filterInput, setFilterInput] = useState('');
  const [appliedUserFilter, setAppliedUserFilter] = useState('');
  const [filteredUserMeta, setFilteredUserMeta] = useState<HistoryUser | null>(null);

  const [items, setItems] = useState<SearchHistoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showNewUser, setShowNewUser] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [userFormMsg, setUserFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = appliedUserFilter
        ? await getHistoryByUser(appliedUserFilter, page, PAGE_SIZE)
        : await getGlobalHistory(page, PAGE_SIZE);

      setDataMode(result.mode);
      setItems(result.response.data);
      setTotal(result.response.pagination.total);
      setTotalPages(result.response.pagination.totalPages);
      setFilteredUserMeta(result.response.user ?? null);
    } catch (err) {
      setItems([]);
      setTotal(0);
      setTotalPages(1);
      setFilteredUserMeta(null);
      setError((err as Error).message || 'No se pudo cargar el historial.');
    } finally {
      setLoading(false);
    }
  }, [appliedUserFilter, page, setDataMode]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  function handleFilterSubmit(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setAppliedUserFilter(filterInput.trim());
  }

  function handleQuickFilter(identifier: string) {
    setFilterInput(identifier);
    setPage(1);
    setAppliedUserFilter(identifier);
  }

  function handleResetFilter() {
    setFilterInput('');
    setPage(1);
    setAppliedUserFilter('');
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setUserFormMsg(null);
    try {
      const res = await createUser({
        username: newUsername,
        email: newEmail,
        full_name: newFullName,
      });
      setDataMode(res.mode);
      await refreshUsers(res.user.id);
      setNewUsername('');
      setNewEmail('');
      setNewFullName('');
      setUserFormMsg({
        type: 'ok',
        text: `Usuario "${res.user.username}" creado y seleccionado como activo.`,
      });
    } catch (err) {
      setUserFormMsg({ type: 'err', text: (err as Error).message });
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Historial de búsquedas</h1>
          <p className="muted">
            Consulta global de todos los usuarios o filtra por ID numérico, username o correo.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setShowNewUser((prev) => !prev)}
        >
          {showNewUser ? 'Cerrar formulario' : '+ Nuevo usuario'}
        </button>
      </div>

      {dataMode === 'demo' && (
        <div className="banner-info" role="note">
          <strong>Modo demostración local:</strong> el backend no está conectado (normal en GitHub
          Pages estático). Las búsquedas se guardan en <code>localStorage</code>. Para persistencia
          real en PostgreSQL, inicia el backend en <code>backend/</code> y define{' '}
          <code>VITE_API_URL</code>.
        </div>
      )}

      {showNewUser && (
        <form className="card new-user-form" onSubmit={handleCreateUser}>
          <h3>Registrar usuario</h3>
          <div className="form-grid">
            <input
              type="text"
              className="input"
              placeholder="username (ej. gary_oak)"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              required
            />
            <input
              type="email"
              className="input"
              placeholder="correo@dominio.test"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
            <input
              type="text"
              className="input"
              placeholder="Nombre completo"
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary">
              Guardar usuario
            </button>
          </div>
          {userFormMsg && (
            <p className={userFormMsg.type === 'ok' ? 'inline-ok' : 'inline-error'}>
              {userFormMsg.text}
            </p>
          )}
        </form>
      )}

      <section className="toolbar stack-sm">
        <form className="search-form" onSubmit={handleFilterSubmit}>
          <input
            type="text"
            className="input"
            value={filterInput}
            onChange={(e) => setFilterInput(e.target.value)}
            placeholder="Filtrar por ID (1), username (ash_ketchum) o correo"
            aria-label="Filtrar historial por usuario"
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            Filtrar usuario
          </button>
          {appliedUserFilter && (
            <button type="button" className="btn btn-secondary" onClick={handleResetFilter}>
              Ver global
            </button>
          )}
        </form>

        <div className="chip-row">
          <span className="muted">Acceso rápido:</span>
          {users.map((u) => (
            <button
              key={u.id}
              type="button"
              className={`chip-btn ${appliedUserFilter === u.username ? 'active' : ''}`}
              onClick={() => handleQuickFilter(u.username)}
            >
              #{u.id} {u.username}
            </button>
          ))}
        </div>
      </section>

      {filteredUserMeta && !error && (
        <div className="section-meta">
          <span>
            Mostrando búsquedas de <strong>{filteredUserMeta.full_name}</strong> (
            {filteredUserMeta.username} · {filteredUserMeta.email})
          </span>
          <span className="muted">ID #{filteredUserMeta.id}</span>
        </div>
      )}

      {loading && <LoadingState message="Cargando historial..." />}

      {!loading && error && (
        <ErrorState
          title="No se encontró el usuario"
          message={error}
          action={
            <button type="button" className="btn btn-primary" onClick={handleResetFilter}>
              Ver historial global
            </button>
          }
        />
      )}

      {!loading && !error && items.length === 0 && (
        <EmptyState message="Todavía no hay búsquedas registradas para esta vista." />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="card table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Usuario</th>
                  <th>Término</th>
                  <th>Tipo</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{new Date(item.searched_at).toLocaleString('es-SV')}</td>
                    <td>
                      <div className="user-cell">
                        <strong>{item.user.username}</strong>
                        <small className="muted">{item.user.email}</small>
                      </div>
                    </td>
                    <td>
                      <code>{item.search_term}</code>
                    </td>
                    <td>{SEARCH_TYPE_LABELS[item.search_type]}</td>
                    <td>
                      <span className={`tag ${item.found ? 'tag-ok' : 'tag-miss'}`}>
                        {item.found ? 'Encontrado' : 'No encontrado'}
                      </span>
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
            itemLabel="búsquedas"
            onPageChange={setPage}
            disabled={loading}
          />
        </>
      )}
    </div>
  );
}
