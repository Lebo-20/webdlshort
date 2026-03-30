import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useDramaData } from '../hooks/useDramaData';
import { useLanguage } from '../context/LanguageContext';
import ShortItem from '../components/ShortItem';
import Header from '../components/layout/Header';
import '../styles/pages/ShortsPage.css';

const ShortsPage = () => {
  const { currentLang } = useLanguage();
  // Fetch a mix of trendy dramas
  const { data: recommendedDramas, loading } = useDramaData(null, { lang: currentLang, sort: 'hot', limit: 80 }, 'all');
  
  // Shuffle exactly once when data loads
  const shuffledDramas = useMemo(() => {
    if (!recommendedDramas) return [];
    return [...recommendedDramas].sort(() => Math.random() - 0.5);
  }, [recommendedDramas]);

  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);

  const handleScroll = (e) => {
    if (!containerRef.current) return;
    const { scrollTop, clientHeight } = containerRef.current;
    // Calculate which item is mostly in view
    const index = Math.round(scrollTop / clientHeight);
    if (index !== activeIndex) {
      setActiveIndex(index);
    }
  };

  return (
    <div className="shorts-page-hitv">
      <Header />
      <div className="shorts-container" ref={containerRef} onScroll={handleScroll}>
        {shuffledDramas.map((drama, index) => (
          <div key={drama._id || index} className="short-snap-item">
            {Math.abs(index - activeIndex) <= 2 ? (
              <ShortItem 
                dramaStub={drama} 
                isActive={index === activeIndex}
                platform={drama._platform}
              />
            ) : (
              <div className="short-placeholder"></div>
            )}
          </div>
        ))}
        {loading && <div className="loading-shorts">Loading Shorts...</div>}
      </div>
    </div>
  );
};

export default ShortsPage;
