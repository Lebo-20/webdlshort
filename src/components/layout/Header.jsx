import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage, languages } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useVIP } from '../../context/VIPContext';
import '../../styles/components/Header.css';

const Header = () => {
  const { currentLang, changeLanguage } = useLanguage();
  const { user } = useAuth();
  const { notifications, clearNotifications } = useVIP();
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsLangOpen(false);
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="site-header-hitv">
      <div className="header-container">
        <div className="header-left">
          <Link to="/" className="logo-hitv">
            <span className="hitv-h">Hi</span><span className="hitv-tv">TV</span>
          </Link>
          <nav className="header-nav-hitv">
            <ul className="nav-list-hitv">
              <li><Link to="/" className={`nav-item ${location.pathname === '/' ? 'active' : ''}`}>Home</Link></li>
              <li><Link to="/shorts" className={`nav-item ${location.pathname === '/shorts' ? 'active' : ''}`}>Shorts</Link></li>
              <li><Link to="/explore" className={`nav-item ${location.pathname === '/explore' ? 'active' : ''}`}>Explore</Link></li>
              <li><Link to="/vip" className={`nav-item ${location.pathname === '/vip' ? 'active' : ''}`}>VIP Picks</Link></li>
            </ul>
          </nav>
        </div>

        <div className="header-actions-hitv">
          <form 
            className="search-container-hitv"
            onSubmit={(e) => {
              e.preventDefault();
              const q = e.target.querySelector('input').value;
              if (q.trim()) navigate(`/explore?q=${encodeURIComponent(q)}`);
            }}
          >
            <input 
              type="text" 
              placeholder="Search dramas..." 
              className="search-input-hitv" 
              defaultValue={new URLSearchParams(location.search).get('q') || ''}
            />
            <button type="submit" style={{background: 'none', border: 'none', padding: 0, color: 'inherit', cursor: 'pointer'}}>
              <svg className="search-icon-hitv" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </button>
          </form>

          <div className="lang-section-hitv" ref={dropdownRef}>
            <button className="icon-btn-hitv" onClick={() => setIsLangOpen(!isLangOpen)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
            </button>
            
            {isLangOpen && (
              <div className="lang-dropdown-neutral">
                {languages.map((lang) => (
                  <div 
                    key={lang.code} 
                    className={`lang-option-neutral ${currentLang === lang.code ? 'active' : ''}`}
                    onClick={() => {
                      changeLanguage(lang.code);
                      setIsLangOpen(false);
                    }}
                  >
                    <svg className="globe-icon-neutral" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
                    <span>{lang.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="user-section">
            <button className="icon-btn-hitv" onClick={() => setIsNotifOpen(!isNotifOpen)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              {notifications && notifications.length > 0 && <span className="notif-badge">{notifications.length}</span>}
            </button>
            
            {isNotifOpen && (
              <div className="notif-dropdown-hitv">
                <div className="notif-header">
                  <span>Pesan</span>
                  <button onClick={clearNotifications}>Hapus semua</button>
                </div>
                <div className="notif-list">
                  {notifications && notifications.length > 0 ? (
                    notifications.map((n, i) => (
                      <div key={i} className="notif-item">
                        <p className="notif-text">{n.text}</p>
                        <span className="notif-time">{new Date(n.time).toLocaleTimeString()}</span>
                      </div>
                    ))
                  ) : (
                    <p className="no-notif">Tidak ada pesan baru</p>
                  )}
                </div>
              </div>
            )}
            
            <button className="icon-btn-hitv" onClick={() => navigate('/profile')}>
              <div className="avatar-standard-hitv">
                <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/>
                </svg>
              </div>
            </button>
            
            <Link to="/vip" className="join-vip-btn">Join VIP</Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
