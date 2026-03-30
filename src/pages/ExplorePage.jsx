import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDramaData } from '../hooks/useDramaData';
import { useLanguage } from '../context/LanguageContext';
import { translations } from '../utils/translations';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import DramaCard from '../components/DramaCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import '../styles/global.css';

const ExplorePage = () => {
  const { currentLang } = useLanguage();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const t = translations[currentLang] || translations.en;
  
  const [activeFilters, setActiveFilters] = useState({
    sort: 'hot',
    type: 'drama',
    region: 'all',
    genre: 'all',
    platform: 'all'
  });

  const [currentPage, setCurrentPage] = useState(1);
  const { data: allDramas, loading, error } = useDramaData(null, { 
    lang: currentLang, 
    ...activeFilters,
    q: query,
    page: currentPage
  }, 'all');
  
  const dramas = allDramas || [];

  const filterOptions = {
    sort: [
      { id: 'hot', label: t.hot }, 
      { id: 'latest', label: t.latest }, 
      { id: 'rating', label: t.rating }
    ],
    type: [
      { id: 'drama', label: t.drama }, 
      { id: 'variety', label: 'Variety Show' }, 
      { id: 'movie', label: 'Movie' }, 
      { id: 'animation', label: 'Animation' },
      { id: 'short', label: 'Short Series' }
    ],
    region: [
      { id: 'all', label: t.all }, 
      { id: 'korea', label: 'Korea' }, 
      { id: 'western', label: 'Western' }, 
      { id: 'thailand', label: 'Thailand' }, 
      { id: 'japan', label: 'Japan' }
    ],
    genre: [
      { id: 'all', label: t.all }, 
      { id: 'romance', label: 'Romance' }, 
      { id: 'fantasy', label: 'Fantasy' }, 
      { id: 'horror', label: 'Horror' }, 
      { id: 'comedy', label: 'Comedy' },
      { id: 'ceo', label: 'CEO/President' },
      { id: 'revenge', label: 'Revenge' },
      { id: 'timetravel', label: 'Time Travel' },
      { id: 'sweetlove', label: 'Sweet Love' },
      { id: 'martialarts', label: 'Martial Arts (Wuxia)' },
      { id: 'school', label: 'School Life' },
      { id: 'supernatural', label: 'Supernatural' },
      { id: 'thriller', label: 'Thriller' },
      { id: 'costume', label: 'Costume Drama' }
    ],
    platform: [
      { id: 'all', label: t.all + ' API' },
      { id: 'velolo', label: 'Velolo' },
      { id: 'dotdrama', label: 'DotDrama' },
      { id: 'microdrama', label: 'MicroDrama' },
      { id: 'stardusttv', label: 'StardustTV' },
      { id: 'snackshort', label: 'SnackShort' },
      { id: 'starshort', label: 'StarShort' },
      { id: 'flickreels', label: 'FlickReels' },
      { id: 'hishort', label: 'HiShort' },
      { id: 'vigloo', label: 'Vigloo' }
    ]
  };

  const updateFilter = (category, id) => {
    setActiveFilters(prev => ({ ...prev, [category]: id }));
    setCurrentPage(1); // Reset page on filter change
  };

  // Dynamic Pagination Range
  const getPageRange = (resultCount) => {
    if (currentPage === 1 && resultCount < 100) {
       return [1];
    }

    const range = [];
    let start = Math.max(1, currentPage - 2);
    if (currentPage <= 3) start = 1;

    const maxVisible = resultCount < 200 ? currentPage : currentPage + 2;
    
    for (let i = 0; i < 5; i++) {
      const p = start + i;
      if (p <= maxVisible) {
        range.push(p);
      }
    }
    return range;
  };

  return (
    <div className="explore-page-hitv">
      <Header />
      
      <main className="explore-content-hitv">
        {query && (
          <div className="search-status-bar">
            <h2>{t.searchResultsFor ? t.searchResultsFor : 'Search Results for'}: "{query}"</h2>
            <button className="clear-search-btn" onClick={() => navigate('/explore')}>×</button>
          </div>
        )}
        <div className="filter-section-hitv">
          {Object.entries(filterOptions).map(([category, options]) => (
            <div key={category} className="filter-row-hitv">
              {options.map(option => (
                <button
                  key={option.id}
                  className={`filter-btn-hitv ${activeFilters[category] === option.id ? 'active' : ''}`}
                  onClick={() => updateFilter(category, option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="explore-loading"><LoadingSpinner /></div>
        ) : error ? (
          <div className="explore-error">{error}</div>
        ) : (
          <>
            <div className="explore-grid-hitv">
              {dramas.length > 0 ? (
                dramas.map(drama => {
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
                })
              ) : (
                <div className="no-results">Tidak ada drama ditemukan.</div>
              )}
            </div>

            {dramas.length > 0 && (
              <div className="pagination-wrapper-hitv">
                <div className="pagination-hitv">
                  <button 
                    className="page-arrow-btn" 
                    disabled={currentPage === 1}
                    onClick={() => { setCurrentPage(prev => Math.max(1, prev - 1)); window.scrollTo({top:0, behavior:'smooth'}); }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                  
                  {[...Array(5)].map((_, idx) => {
                    const pageNum = Math.max(1, currentPage - 2) + idx;
                    // Provide a sliding window of max 5 pages around the current page
                    return (
                      <button 
                        key={pageNum}
                        className={`page-num-btn ${currentPage === pageNum ? 'active' : ''}`}
                        onClick={() => { setCurrentPage(pageNum); window.scrollTo({top:0, behavior:'smooth'}); }}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button 
                    className="page-arrow-btn"
                    disabled={dramas.length < 20} // basic heuristics to guess if next page is available
                    onClick={() => { setCurrentPage(prev => prev + 1); window.scrollTo({top:0, behavior:'smooth'}); }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>




      <Footer />
    </div>
  );
};

export default ExplorePage;
