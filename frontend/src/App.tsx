import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ActiveUserProvider } from './hooks/useActiveUser';
import { AbilitiesPage } from './pages/AbilitiesPage';
import { AbilityDetailPage } from './pages/AbilityDetailPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { PokemonDetailPage } from './pages/PokemonDetailPage';

export default function App() {
  return (
    <HashRouter>
      <ActiveUserProvider>
        <div className="app-shell">
          <Navbar />
          <main className="container main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/pokemon/:name" element={<PokemonDetailPage />} />
              <Route path="/habilidades" element={<AbilitiesPage />} />
              <Route path="/habilidades/:id" element={<AbilityDetailPage />} />
              <Route path="/historial" element={<HistoryPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="footer">
            <div className="container footer-inner">
              <span>Prueba Técnica Front-End · Neurobotics</span>
            </div>
          </footer>
        </div>
      </ActiveUserProvider>
    </HashRouter>
  );
}
