import { NavLink } from 'react-router-dom';
import { useActiveUser } from '../hooks/useActiveUser';

export function Navbar() {
  const { users, activeUser, setActiveUserId } = useActiveUser();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <span>POKÉDEX</span>
        </NavLink>

        <nav className="nav-links" aria-label="Navegación principal">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Inicio
          </NavLink>
          <NavLink
            to="/habilidades"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Habilidades
          </NavLink>
          <NavLink
            to="/historial"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Historial
          </NavLink>
        </nav>

        <div className="nav-user">
          <label htmlFor="active-user-select" className="sr-only">
            Usuario activo
          </label>
          <select
            id="active-user-select"
            className="input user-select"
            value={activeUser?.id ?? ''}
            onChange={(e) => setActiveUserId(Number(e.target.value))}
            title="Usuario al que se registran las búsquedas"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
