import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDramaData } from '../hooks/useDramaData';
import { useLanguage } from '../context/LanguageContext';
import { translations } from '../utils/translations';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import DramaCard from '../components/DramaCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import '../styles/global.css';

const HomePage = () => {
  const { currentLang } = useLanguage();
  const navigate = useNavigate();
  const t = translations[currentLang] || translations.en;
  const { data: allDramas, loading, error } = useDramaData(null, { lang: currentLang }, 'all');
  
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [listSort, setListSort] = useState('hot'); // hot, latest, rating
  
  // Shuffling and Sorting logic
  // Stable shuffle for 10 minutes
  const processedDramas = useMemo(() => {
    if (!allDramas || allDramas.length === 0) return [];
    const tenMinSeed = Math.floor(Date.now() / (10 * 60 * 1000));
    
    return [...allDramas].sort((a, b) => {
      const hashA = (a._id || '').length + tenMinSeed + (a.name || '').length;
      const hashB = (b._id || '').length + tenMinSeed + (b.name || '').length;
      return (hashA % 13) - (hashB % 13);
    });
  }, [allDramas]);

  const trendingHeroItems = processedDramas.slice(0, 5);
  const trendingDramas = processedDramas.slice(5, 15);
  const forYouDramas = processedDramas.slice(15, 25);
  
  // Prepare LIST dramas based on sort
  const listDramas = useMemo(() => {
    let list = [...processedDramas].slice(25); // Take leftovers
    
    if (listSort === 'latest') {
      // Logic for latest: maybe based on episode count or id
      list.sort((a, b) => (b.episode || b.ewood || 0) - (a.episode || a.ewood || 0));
    } else if (listSort === 'rating') {
      // Rating: we generate random high ratings but we can simulate
      list.sort((a, b) => b._id.length - a._id.length); // Dummy but consistent
    } else {
      // Hot: Default mixed
    }
    return list.slice(0, 35);
  }, [processedDramas, listSort]);

  useEffect(() => {
    if (trendingHeroItems.length > 0) {
      const timer = setInterval(() => {
        setActiveHeroIndex((prev) => (prev + 1) % trendingHeroItems.length);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [trendingHeroItems.length]);

  const featuredDrama = trendingHeroItems[activeHeroIndex];

  if (loading) return <div className="loading-screen" style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><LoadingSpinner size="lg" /></div>;
  if (error) return <div className="error-screen" style={{ padding: '100px 20px', textAlign: 'center' }}>{error}</div>;

  return (
    <div className="home-page-hitv">
      <Header />
      
      <main className="main-content-hitv">
        {/* Cinematic Hero Section */}
        {featuredDrama && (
          <section className="hero-section-hitv" key={featuredDrama._id}>
            <div className="hero-bg-container fade-in">
              <img src={featuredDrama.cover || featuredDrama.pday || featuredDrama.poster} alt={featuredDrama.name || featuredDrama.nseri || featuredDrama.title || featuredDrama.bookName} className="hero-bg-image" />
              <div className="hero-overlay-fade"></div>
            </div>
            
            <div className="hero-content fade-up">
              <h1 className="hero-title">{featuredDrama.name || featuredDrama.nseri || featuredDrama.title || featuredDrama.bookName}</h1>
              <div className="hero-meta">
                <span className="meta-item">2026</span>
                <span className="meta-divider">·</span>
                <span className="meta-item">{t.updated_to} {featuredDrama.episode || featuredDrama.ewood || featuredDrama.chaptersCount}</span>
              </div>
              <div className="hero-tags">
                {(featuredDrama.tags || featuredDrama.labels || featuredDrama.categoryNames || []).length > 0 ? (
                  (featuredDrama.tags || featuredDrama.labels || featuredDrama.categoryNames || []).slice(0, 3).map((tag, idx) => (
                    <span key={idx} className="tag">{typeof tag === 'object' ? (tag.name || tag.labelName) : tag}</span>
                  ))
                ) : (
                  <>
                    <span className="tag">Romance</span>
                    <span className="tag">Trending</span>
                  </>
                )}
              </div>
              <p className="hero-description">
                {(featuredDrama.introduction || featuredDrama.dwill || featuredDrama.synopsis || featuredDrama.desc || featuredDrama.brief || featuredDrama.summary || featuredDrama.info) || "Saksikan kisah emosional yang penuh kejutan dalam drama terbaru ini."}
              </p>
              
              <div className="hero-actions">
                <button 
                  className="play-btn-large"
                  onClick={() => navigate(`/drama/${featuredDrama._id}`)}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24"><path d="M8 5.14v14c0 .86.84 1.4 1.58.97l12-7c.73-.43.73-1.51 0-1.94l-12-7c-.74-.43-1.58.11-1.58.97z"/></svg>
                  {t.play_now}
                </button>
                <button className="mylist-btn-circle">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24"><path d="M12 5v14M5 12h14"/></svg>
                </button>
              </div>

              <div 
                className="continue-watching-nav"
                onClick={() => navigate(`/drama/${featuredDrama._id}`)}
              >
                <span className="nav-label">{t.continue_watching}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M9 18l6-6-6-6"/></svg>
              </div>
            </div>
            
            <div className="hero-pagination">
              {trendingHeroItems.map((_, idx) => (
                <div 
                  key={idx} 
                  className={`dot ${activeHeroIndex === idx ? 'active' : ''}`}
                  onClick={() => setActiveHeroIndex(idx)}
                ></div>
              ))}
            </div>
          </section>
        )}

        {/* Scrollable Sections */}
        <div className="sections-container">
          <DramaSection title={t.trending + " 🔥"} dramas={trendingDramas} t={t} />
          <DramaSection title="Recommended for You ✨" dramas={forYouDramas} t={t} />

          <section className="drama-section-hitv">
             <div className="section-header-hitv" style={{ marginBottom: '20px' }}>
               <h2 className="section-title-hitv">LIST 📑</h2>
               
               <div className="list-filter-tabs-hitv">
                 <button 
                   className={`filter-tab ${listSort === 'hot' ? 'active' : ''}`}
                   onClick={() => setListSort('hot')}
                 >
                   Populer
                 </button>
                 <button 
                   className={`filter-tab ${listSort === 'latest' ? 'active' : ''}`}
                   onClick={() => setListSort('latest')}
                 >
                   Terbaru
                 </button>
                 <button 
                   className={`filter-tab ${listSort === 'rating' ? 'active' : ''}`}
                   onClick={() => setListSort('rating')}
                 >
                   Rating
                 </button>
               </div>
             </div>

             <div className="home-grid-list-hitv">
               {listDramas.map(drama => {
                  const dramaTitle = drama.name || drama.nseri || drama.title || drama.bookName;
                  const dramaEps = drama.episode || drama.ewood || drama.chaptersCount;
                  const dramaPoster = drama.cover || drama.pday || drama.poster;
                  return (
                    <DramaCard 
                      key={drama._id} 
                      id={drama._id}
                      title={dramaTitle} 
                      episodes={dramaEps} 
                      poster={dramaPoster} 
                      rating={9.5 + ((drama._id?.length || 0) % 5) / 10}
                      t={t}
                      platform={drama._platform}
                      item={drama}
                    />
                  );
               })}
             </div>
          </section>
        </div>


      </main>
      
      <Footer />
    </div>
  );
};

const DramaSection = ({ title, dramas, t }) => {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 600;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  return (
    <section className="drama-section-hitv">
      <div className="section-header-hitv">
        <h2 className="section-title-hitv">{title}</h2>
        <div className="section-nav-arrows">
          <button className="nav-arrow-btn" onClick={() => scroll('left')}>
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button className="nav-arrow-btn" onClick={() => scroll('right')}>
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg>
          </button>
        </div>
      </div>
      <div className="drama-scroll-container" ref={scrollRef}>
        {dramas.map(drama => {
          const dramaTitle = drama.name || drama.nseri || drama.title || drama.bookName;
          const dramaEps = drama.episode || drama.ewood || drama.chaptersCount;
          const dramaPoster = drama.cover || drama.pday || drama.poster;
          
          return (
            <DramaCard 
              key={drama._id} 
              id={drama._id} 
              title={dramaTitle} 
              episodes={dramaEps} 
              poster={dramaPoster} 
              rating={9.5 + ((drama._id?.length || 0) % 5) / 10}
              t={t}
              platform={drama._platform}
              item={drama}
            />
          );
        })}
      </div>
    </section>
  );
};




export default HomePage;
