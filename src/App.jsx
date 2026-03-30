import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import HomePage from './pages/HomePage';
import ShortsPage from './pages/ShortsPage';
import DramaDetailPage from './pages/DramaDetailPage';
import ExplorePage from './pages/ExplorePage';
import VIPPage from './pages/VIPPage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import { VIPProvider } from './context/VIPContext';
import { AuthProvider } from './context/AuthContext';
import './styles/global.css';

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <VIPProvider>
          <Router>
            <div className="App">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shorts" element={<ShortsPage />} />
                <Route path="/drama/:id" element={<DramaDetailPage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/vip" element={<VIPPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </div>
          </Router>
        </VIPProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
