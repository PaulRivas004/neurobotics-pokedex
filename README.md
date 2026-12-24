# Pokédex — Prueba Técnica Front-End (Neurobotics)

Aplicación web desarrollada en **React 19 + Vite + TypeScript** que consume **PokéAPI v2**, acompañada de un backend **Node.js + Express** y base de datos **PostgreSQL** para persistir el historial de búsquedas por usuario y de forma global.

## Enlace publicado
- Front-End (GitHub Pages): `https://PaulRivas004/neurobotics-pokedex/`

## Arquitectura del repositorio
- `database/`: scripts SQL (`schema.sql` y `seed.sql`) para PostgreSQL.
- `backend/`: API REST en Node.js + Express para gestión de usuarios e historial.
- `frontend/`: SPA en React 19 + Vite + TypeScript con diseño responsivo.
- `.github/workflows/deploy.yml`: despliegue automático a GitHub Pages.

## Requerimientos implementados
1. Búsqueda de Pokémon por nombre exacto y filtro por tipo con carga controlada.
2. Visualización de habilidades de cada Pokémon desde su detalle.
3. Vista de detalle con nombre, imagen oficial, tipos, altura, peso y estadísticas base.
4. Listado general paginado de habilidades con nombre e identificador.
5. Consulta de habilidad por ID con manejo explícito de ID inexistente (404).
6. Historial global persistente (usuario, término, tipo de búsqueda, resultado y fecha/hora).
7. Filtro de historial por usuario mediante ID numérico, username o correo electrónico.

## Requisitos previos
- Node.js 20+
- PostgreSQL 14+ (instalado localmente)

## 1. Configuración de base de datos (PostgreSQL)
Crea una base de datos llamada `pokedex` y ejecuta los scripts en orden:

```bash
psql -U postgres -c "CREATE DATABASE pokedex_db;"
psql -U postgres -d pokedex_db -f database/schema.sql
psql -U postgres -d pokedex_db -f database/seed.sql
```

## 2. Ejecución del backend (Express)
```bash
cd backend
cp .env.example .env
# Edita .env con tus credenciales reales de PostgreSQL
npm install
npm run dev
```
Endpoints disponibles (`http://localhost:3001`):
- `GET /api/health`
- `GET /api/users`
- `POST /api/users`
- `GET /api/history?page=1&limit=10&term=`
- `GET /api/history/user/:identifier?page=1&limit=10` (acepta ID, username o correo)
- `POST /api/history`

## 3. Ejecución del frontend (React + Vite)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Abrir `http://localhost:5173`.

## Variables de ambiente
### `backend/.env`
- `PORT` (por defecto `3001`)
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (o `DATABASE_URL`)
- `CORS_ORIGIN` (por defecto `http://localhost:5173`)

### `frontend/.env`
- `VITE_API_URL` (ej. `http://localhost:3001/api`; si se omite en GitHub Pages, opera en modo demo local)

## Decisiones técnicas
- **Carga controlada por tipo:** `GET /type/{tipo}` devuelve cientos de registros sin sprites ni tipos; se cachea la lista de miembros en memoria y se consultan detalles (`Promise.allSettled`) únicamente para los 12 ítems de la página visible.
- **`HashRouter` en GitHub Pages:** evita errores 404 al recargar rutas internas en hosting estático.
- **Idioma en habilidades:** se prioriza español (`es`) con fallback a inglés (`en`) porque muchas entradas en PokéAPI solo tienen `effect_entries` en inglés.
- **Prevención de duplicados:** en `AbilityDetailPage` se usa un `useRef` para evitar registros dobles provocados por `StrictMode` en desarrollo.

## Limitaciones conocidas
- GitHub Pages únicamente publica contenido estático; no ejecuta Express ni PostgreSQL. Cuando el frontend publicado se abre sin `VITE_API_URL`, muestra un banner informativo y opera en modo demostración local (`localStorage`) con la misma estructura de datos semilla para facilitar la revisión interactiva.

## Pruebas realizadas
| Caso | Entrada | Resultado esperado | Estado |
| --- | --- | --- | --- |
| Búsqueda exacta válida | `pikachu` | Muestra tarjeta, vista rápida y enlace a detalle | Probado |
| Búsqueda exacta inexistente | `noexiste123` | Muestra error controlado y guarda `found: false` | Probado |
| Filtro por tipo | `fire` | Carga paginada (12/pág) y registra búsqueda | Probado |
| Habilidad por ID válida | `65` | Muestra Overgrow/Espesura y Pokémon relacionados | Probado |
| Habilidad por ID inválida | `99999` | Pantalla de error 404 y registro en historial | Probado |
| Historial global | Vista Historial | Lista búsquedas de todos los usuarios paginadas | Probado |
| Filtro por usuario | `ash_ketchum` / `1` / correo | Filtra búsquedas del usuario; 404 si no existe | Probado |
| Responsive móvil | Ancho 375px | Grid, barra de búsqueda y tablas con scroll horizontal | Probado |

## Mejoras que implementaría con más tiempo
- Pruebas automatizadas con Vitest + React Testing Library y Supertest para el backend.
- Autenticación real con JWT y hash de contraseñas (`bcrypt`).
- Despliegue del backend y PostgreSQL en la nube para conectar el enlace de GitHub Pages directamente a producción.
- Caché persistente con TanStack Query y filtro adicional por generación y rango de estadísticas.

## Evidencias

### Inicio (Explorador Pokédex)
![Inicio](docs/screenshots/Index.png)

### Búsqueda y filtro por tipo
![Filtro](docs/screenshots/Filtro.png)

### Detalle de Pokémon (imagen, estadísticas y habilidades)
![Datos de Pokémon](docs/screenshots/Datos_pokemon.png)

### Habilidades
![Habilidades](docs/screenshots/Habilidades.png)

### Historial global y filtrado por usuario
![Historial](docs/screenshots/Historial.png)