import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import DramaCard from '../components/DramaCard';
import '../styles/pages/AuthPage.css';

const ProfilePage = () => {
  const { user, logout, history, myList } = useAuth();
  const { currentLang } = useLanguage();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('History');

  const menuItems = [
    { title: 'History' },
    { title: 'My List' },
    { title: 'VIP Content Request' },
  ];

  const renderContent = () => {
    const list = activeTab === 'History' ? history : (activeTab === 'My List' ? myList : []);
    
    if (list.length === 0) {
      return (
        <div className="empty-state-hitv">
          <p>Belum ada daftar {activeTab} untuk saat ini.</p>
        </div>
      );
    }

    // Grouping for History (Simplified for now - just show everything)
    return (
      <div className="profile-grid-container">
        <div className="explore-grid-hitv">
          {list.map((item, idx) => (
            <DramaCard 
              key={idx}
              id={item.id}
              title={item.title}
              poster={item.poster}
              episodes={item.episodes}
              platform={item.platform}
              rating={9.8}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="main-content-hitv">
      <Header />
      
      <main className="profile-page-hitv">
        <div className="profile-container">
          {/* Sidebar Menu */}
          <aside className="profile-sidebar">
            <div className="user-header-hitv">
              <div className="avatar-large-hitv">
                <img src={user?.avatar || 'https://www.w3schools.com/howto/img_avatar.png'} alt="avatar" />
              </div>
              <div className="user-info-hitv">
                {user ? (
                  <>
                    <h2 className="user-name-hitv">{user.name}</h2>
                    <p className="user-id-hitv">{user.id}</p>
                  </>
                ) : (
                  <h2 className="user-name-hitv" style={{cursor: 'pointer'}} onClick={() => navigate('/auth')}>Log in</h2>
                )}
              </div>
            </div>

            <div className="sidebar-vip-banner">
              <span className="text">HiTV VIP</span>
              <button className="join-now-btn" onClick={() => navigate('/vip')}>Join Now</button>
            </div>

            <div className="profile-menu-section">
              {menuItems.map((item, idx) => (
                <div 
                  key={idx} 
                  className={`profile-menu-item ${activeTab === item.title ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.title)}
                >
                  <span className="title">{item.title}</span>
                </div>
              ))}
              
              {user && (
                <div className="profile-menu-item logout" onClick={logout} style={{marginTop: '20px'}}>
                  <span className="title">Logout</span>
                </div>
              )}
            </div>
          </aside>

          {/* Main Content Area */}
          <section className="profile-main-content">
            <div className="content-section-title">
              <h2>{activeTab}</h2>
              {activeTab !== 'VIP Content Request' && <span className="edit-link">Edit</span>}
            </div>

            {renderContent()}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ProfilePage;
