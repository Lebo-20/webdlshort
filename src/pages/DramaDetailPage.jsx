import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDramaData } from '../hooks/useDramaData';
import { useLanguage } from '../context/LanguageContext';
import { translations } from '../utils/translations';
import * as veloloAPI from '../services/velolo';
import * as dotdramaAPI from '../services/api';
import * as microdramaAPI from '../services/microdrama';
import * as stardusttvAPI from '../services/stardusttv';
import * as snackshortAPI from '../services/snackshort';
import * as starshortAPI from '../services/starshort';
import * as flickreelsAPI from '../services/flickreels';
import * as hishortAPI from '../services/hishort';
import * as viglooAPI from '../services/vigloo';
import VideoPlayer from '../components/VideoPlayer/VideoPlayer';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Header from '../components/layout/Header';
import DramaCard from '../components/DramaCard';
import '../styles/global.css';

const DramaDetailPage = () => {
  const navigate = useNavigate();
  const { currentLang } = useLanguage();
  const { id: compositeId } = useParams();
  const { addToHistory, toggleMyList, isInMyList } = useAuth();
  
  if (!compositeId) return <div className="error-screen-hitv">ID Drama tidak valid.</div>;

  const [platform, trueId] = compositeId.includes('-') ? compositeId.split('-') : ['velolo', compositeId];
  const t = translations[currentLang] || translations.en;
  
  // Fetch detailed drama data
  const { data: response, loading, error } = useDramaData(trueId, { lang: currentLang }, platform);
  
  // Fetch recommended dramas (trending from all platforms)
  const { data: recommendRes } = useDramaData(null, { lang: currentLang, sort: 'hot', limit: 30 }, 'all');

  const { drama, episodes } = useMemo(() => {
    let d = null;
    let eps = [];
    if (response) {
      d = response.drama || response.program || response.videoInfo || response.bswitc || response.dgiv?.bswitc || response.book || response.data || response;
      eps = response.episodes || response.episodesInfo?.rows || response.episodesInfo || response.ebeer || response.dgiv?.ebeer || response.chapterList || response.chapter_list || response.chapters || response.payloads || [];
      if (!Array.isArray(eps) && typeof eps === 'object') {
        eps = eps.rows || eps.list || eps.items || eps.chapterList || [];
      }
      if (!Array.isArray(eps)) eps = [];
      
      if (eps.length === 0 && platform === 'flickreels' && d) {
        const total = parseInt(d.upload_num || 99, 10);
        eps = Array.from({ length: total }, (_, i) => ({
          chapterNumber: i + 1,
          id: `${trueId}_${i + 1}`,
          playlet_id: trueId
        }));
      }
    }
    return { drama: d, episodes: eps };
  }, [response, trueId, platform]);



  const [currentEpisode, setCurrentEpisode] = useState(null);
  const [episodeStream, setEpisodeStream] = useState(null);
  const [streamLoading, setStreamLoading] = useState(false);
  const scrollRef = useRef(null);

  // Record history
  useEffect(() => {
    if (drama) {
      addToHistory(drama);
    }
  }, [drama]);

  // Generate highly stable recommendations that only change every 10 minutes
  const recommendedDramas = useMemo(() => {
    if (!recommendRes || !Array.isArray(recommendRes)) return [];
    
    // Use a 10-minute window for the seed
    const timeSeed = Math.floor(Date.now() / (10 * 60 * 1000));
    
    // Deterministic shuffle logic using item hash + timeSeed
    return [...recommendRes]
      .map(item => {
        const id = (item.id || item._id || '').toString();
        // Simple hash: sum of chars + seed
        let hash = 0;
        for (let i = 0; i < id.length; i++) hash = ((hash << 5) - hash) + id.charCodeAt(i);
        return { item, sortVal: Math.abs(hash + timeSeed) % 1000 };
      })
      .sort((a, b) => a.sortVal - b.sortVal)
      .map(obj => obj.item)
      .slice(0, 10);
  }, [recommendRes]);

  useEffect(() => {
    if (episodes.length > 0) {
      if (!currentEpisode) {
        setCurrentEpisode(episodes[0]);
      } else {
        const epKey = (platform === 'velolo' || platform === 'microdrama' || platform === 'snackshort') ? (platform === 'snackshort' ? 'chapterId' : 'orderNumber') : (platform === 'hishort' ? 'slug' : 'ewheel');
        const currentEpVal = currentEpisode[epKey] || currentEpisode.id;
        const updatedEp = episodes.find(ep => (ep[epKey] || ep.id) === currentEpVal);
        if (updatedEp && updatedEp !== currentEpisode) {
          console.log("Syncing currentEpisode to new episodes list:", updatedEp);
          setCurrentEpisode(updatedEp);
        }
      }
    }
  }, [episodes, platform]);

  // Fetch Async Stream URLs for specific platforms
  useEffect(() => {
    const fetchStream = async () => {
      if (!currentEpisode) return;
      const asyncPlatforms = ['hishort', 'snackshort', 'stardusttv', 'flickreels', 'vigloo', 'dotdrama'];
      if (asyncPlatforms.includes(platform)) {
        setEpisodeStream(null);
        setStreamLoading(true);
        try {
          let res;
          if (platform === 'hishort') res = await hishortAPI.getStream(currentEpisode.slug || currentEpisode.id || currentEpisode.chapterId || currentEpisode.orderNumber);
          if (platform === 'snackshort') res = await snackshortAPI.getStream(trueId, currentEpisode.chapterId, currentLang);
          if (platform === 'stardusttv') res = await stardusttvAPI.getStream(trueId, currentEpisode.orderNumber || (episodes.indexOf(currentEpisode) + 1), currentLang);
          if (platform === 'flickreels') res = await flickreelsAPI.getStream(trueId, currentEpisode.chapterNumber || (episodes.indexOf(currentEpisode) + 1), currentLang);
          if (platform === 'vigloo') {
            const seasonId = drama?.seasons?.[0]?.id || drama?.seasonId;
            const epNumVal = currentEpisode.episodeNumber !== undefined ? currentEpisode.episodeNumber : (currentEpisode.orderNumber || episodes.indexOf(currentEpisode));
            res = await viglooAPI.getViglooStream(seasonId, epNumVal);
          }
          if (platform === 'dotdrama') {
            res = await dotdramaAPI.getDramaDetail(trueId);
            const foundEp = (res.dgiv?.ebeer || res.data?.ebeer || res.ebeer || []).find(e => e.ewheel === currentEpisode.ewheel);
            if (foundEp) res = foundEp;
          }
          let streamData = res?.data || res?.dgiv || res?.playletInfo || res?.payloads?.[0] || res;
          if (typeof streamData === 'string' && streamData.startsWith('#EXTM3U')) {
            const origin = window.location.origin;
            const baseUrlStr = res?.url || ''; // Get original CDN URL from Vigloo API response
            const baseUrlObj = baseUrlStr ? new URL(baseUrlStr) : null;
            
            const resolveUrl = (relPath) => {
              if (relPath.startsWith('http')) return relPath;
              if (!baseUrlObj) return relPath;
              try { // Retain query parameters like __cookie natively
                const absolute = new URL(relPath, baseUrlObj.href);
                baseUrlObj.searchParams.forEach((val, key) => {
                  if (!absolute.searchParams.has(key)) absolute.searchParams.append(key, val);
                });
                return absolute.href;
              } catch (e) {
                return relPath;
              }
            };

            const lines = streamData.split('\n');
            const processedManifest = lines.map(line => {
              const trimmed = line.trim();
              if (!trimmed || trimmed.startsWith('#')) return line;
              const abs = resolveUrl(trimmed);
              return `/proxy?url=${encodeURIComponent(abs)}`;
            }).join('\n');
            
            let finalManifest = processedManifest;
            // Also rewrite attributes like URI="..." in tags
            finalManifest = finalManifest.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
              if (val.startsWith('http') || val.startsWith('/proxy')) return match;
              const abs = resolveUrl(val);
              return `${attr}="/proxy?url=${encodeURIComponent(abs)}"`;
            });
            
            const blob = new Blob([finalManifest], { type: 'application/vnd.apple.mpegurl' });
            streamData = URL.createObjectURL(blob);
          } else if (typeof streamData === 'string' && streamData.startsWith('http')) {
             // If it's a URL, wrap it in our backend proxy
             streamData = `/proxy?url=${encodeURIComponent(streamData)}`;
          }
          
          setEpisodeStream(streamData);
        } catch (err) {
          console.error("Stream fetch failed:", err);
        } finally {
          setStreamLoading(false);
        }
      } else {
        setEpisodeStream(null);
      }
    };
    fetchStream();
    return () => {
      if (typeof episodeStream === 'string' && episodeStream.startsWith('blob:')) {
        URL.revokeObjectURL(episodeStream);
      }
    };
  }, [currentEpisode, platform, trueId, currentLang, drama, episodes]);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 600;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  if (loading) return <div className="loading-screen-hitv"><LoadingSpinner size="lg" /></div>;
  if (error) return <div className="error-screen-hitv">{error}</div>;
  if (!drama) return <div className="error-screen-hitv">Drama tidak ditemukan</div>;
  if (episodes.length === 0) return <div className="error-screen-hitv">Daftar episode kosong atau sedang memuat...</div>;

  const getVideoUrl = (episode) => {
    if (!episode) return '';
    
    // Check if we have an async fetched stream URL from platforms like HiShort or SnackShort
    const s = episodeStream;
    if (typeof s === 'string' && (s.startsWith('http') || s.startsWith('/') || s.startsWith('blob:'))) {
      return s;
    }
    
    // Aggressive catch-all for various stream object formats (including snake_case and nested structures)
    const directFromStream = s?.h264 || s?.h265 || s?.videoUrl || s?.url || s?.playUrl || s?.play_url || s?.streamUrl || s?.stream_url || s?.Mopp || s?.Bcold || s?.videoAddress || s?.video_address || s?.video_addr || (s?.data?.playUrl) || (s?.data?.play_url) || (s?.servers && s.servers[0]?.url);
    if (directFromStream) {
      if (typeof directFromStream === 'string' && directFromStream.includes('.m3u8')) return `/proxy?url=${encodeURIComponent(directFromStream)}`;
      return directFromStream;
    }

    // Then try flat fields in the episode object itself
    const directUrl = episode?.h264 || episode?.h265 || episode?.videoUrl || episode?.url || episode?.playUrl || episode?.play_url || episode?.streamUrl || episode?.stream_url || episode?.Mopp || episode?.Bcold || episode?.videoAddress || episode?.video_address || (episode?.data?.playUrl) || (episode?.servers && episode?.servers[0]?.url) || '';
    if (directUrl) {
      if (typeof directUrl === 'string' && directUrl.includes('.m3u8')) return `/proxy?url=${encodeURIComponent(directUrl)}`;
      return directUrl;
    }

    // Handle nested pphys structure (DotDrama, DigiV-based)
    if (episode?.pphys && Array.isArray(episode.pphys) && episode.pphys.length > 0) {
      const p = episode.pphys.find(p => p.Dbag === '720P') || episode.pphys[0];
      return p?.Mopp || p?.Bcold || '';
    }
    
    return '';
  };

  const getEpNum = (ep, index) => {
    if (!ep) return null;
    // For Vigloo, if episodeNumber is present (including 0), use it + 1 for display
    if (platform === 'vigloo' && ep.episodeNumber !== undefined) {
       return ep.episodeNumber + 1;
    }
    const num = ep.orderNumber || ep.chapterId || ep.ewheel || ep.epNum || ep.episode || ep.sort || ep.num || ep.number || ep.chapterNumber;
    // Fallback to index if identifier looks like a database ID or is missing
    return (num !== undefined && num < 10000) ? num : (index + 1);
  };
  
  const currentOrderNum = getEpNum(currentEpisode, episodes.indexOf(currentEpisode));
  const dramaTitle = drama?.title || drama?.name || drama?.nseri || drama?.bookName || drama?.book_name || drama?.video_name || "Tanpa Judul";
  const dramaPoster = drama?.poster || drama?.cover || drama?.pday || drama?.horizontal_poster || drama?.pic || drama?.image || drama?.horizontalImage || drama?.banner || drama?.background_poster || '';
  const dramaSynop = drama?.synopsis || drama?.introduction || drama?.intro || drama?.dwill || drama?.desc || drama?.description || drama?.brief || drama?.summary || drama?.info || drama?.introduce || drama?.introduceText || "";
  const dramaTags = drama?.tags || drama?.labels || drama?.categoryNames || drama?.typeNames || drama?.genres || drama?.category_name || [];

  const handleNextEpisode = () => {
    const currentIndex = episodes.indexOf(currentEpisode);
    if (currentIndex >= 0 && currentIndex < episodes.length - 1) {
      setEpisodeStream(null); // Clear stream before changing episode
      setCurrentEpisode(episodes[currentIndex + 1]);
    }
  };
  const hasNext = episodes.indexOf(currentEpisode) < episodes.length - 1;

  const getSubtitleUrl = (ep, stream) => {
    const url = (ep?.zimu || 
      ep?.subtitle || 
      ep?.subtitle_url || 
      ep?.caption || 
      ep?.srt || 
      ep?.vtt ||
      stream?.zimu || 
      stream?.subtitle ||
      stream?.subtitle_url ||
      stream?.caption ||
      stream?.srt ||
      stream?.vtt) || "";
    if (url) console.log("Subtitle URL found:", url);
    return url;
  };

  return (
    <div className="drama-detail-page-hitv">
      <Header />
      
      <main className="detail-content-hitv">
        <div className="detail-layout-responsive-hitv">
          {/* Left: Video Player */}
          <div className="player-column-hitv">
              {currentEpisode && (
                <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                  <button 
                    className="back-circle-btn mobile-only-btn" 
                    onClick={() => navigate(-1)}
                    style={{ position: 'absolute', top: '20px', left: '20px', zIndex: 50, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', width: '40px', height: '40px', borderRadius: '50%', border: 'none', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="24" height="24"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                  <VideoPlayer 
                    src={getVideoUrl(currentEpisode)} 
                    poster={dramaPoster}
                    subtitle={getSubtitleUrl(currentEpisode, episodeStream)}
                    lang={currentLang}
                    onNextEpisode={handleNextEpisode}
                    hasNext={hasNext}
                  />
                  {streamLoading && (
                    <div className="stream-loading-overlay-hitv">
                      <LoadingSpinner size="md" />
                    </div>
                  )}
                </div>
              )}
          </div>

          {/* Right: Info & Episodes */}
          <div className="info-column-hitv">
            <h1 className="detail-title-hitv">{dramaTitle}</h1>
            
            <div className="detail-tags-hitv">
              {dramaTags.length > 0 ? (
                dramaTags.map((tag, idx) => (
                  <span key={idx} className="tag">{typeof tag === 'object' ? (tag.name || tag.labelName) : tag}</span>
                ))
              ) : (
                <>
                  {drama?.onlineChapter && <span className="episodes-count-hitv">{drama.onlineChapter} Episode</span>}
                  {episodes.length > 0 && <span className="episodes-count-hitv">{episodes.length} Episode</span>}
                  {drama?.lang && <span className="lang-hitv">{drama.lang}</span>}
                  {drama?.language && <span className="lang-hitv">{drama.language}</span>}
                </>
              )}
            </div>

            <p className="detail-synopsis-hitv">
              {dramaSynop || "Saksikan drama terbaru yang memukau ini."}
            </p>

            <div className="detail-action-row-hitv">
              <button 
                className={`icon-action-btn ${isInMyList(trueId) ? 'active' : ''}`} 
                onClick={() => toggleMyList(drama)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill={isInMyList(trueId) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                  <path d="M12 21s-8-4.5-8-11.8A5.2 5.2 0 019 4a5.2 5.2 0 015 5 5.2 5.2 0 015-5 5.2 5.2 0 015 5.2C20 16.5 12 21 12 21z"/>
                </svg>
                {isInMyList(trueId) ? 'In My List' : 'My List'}
              </button>
              <button className="icon-action-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8m-10-6l4 4-4 4m4-4H4"/></svg>
                Share
              </button>
            </div>

            <div className="episodes-wrapper-hitv">
              <div className="ep-tabs-hitv">
                <span className="active">1-{episodes.length}</span>
              </div>

              <div className="ep-grid-hitv">
                {episodes.map((ep, index) => {
                  const epNum = getEpNum(ep, index);
                  const isActive = (currentEpisode?.id && ep.id && currentEpisode.id === ep.id) || 
                                   (currentEpisode?.ewheel && ep.ewheel && currentEpisode.ewheel === ep.ewheel) ||
                                   (currentEpisode?.orderNumber && ep.orderNumber && currentEpisode.orderNumber === ep.orderNumber) ||
                                   (currentEpisode?.slug && ep.slug && currentEpisode.slug === ep.slug) ||
                                   (currentEpisode?.chapterId && ep.chapterId && currentEpisode.chapterId === ep.chapterId) ||
                                   (currentOrderNum === epNum);

                  return (
                    <button 
                      key={index}
                      className={`ep-btn-hitv ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        console.log("Manual Episode Select:", ep);
                        setEpisodeStream(null);
                        setCurrentEpisode(ep);
                      }}
                    >
                      {epNum}
                    </button>
                  );
                })}
              </div>
            </div>
            
            <div className="recommend-section-hitv">
              <div className="recommend-header-hitv">
                <h2 className="recommend-label-hitv">
                   <span className="label-icon">🌟</span>
                   <span className="label-text">{t.you_may_also_like}</span>
                </h2>
                <div className="recommend-nav-arrows">
                  <button className="nav-arrow-btn" onClick={() => scroll('left')}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                  <button className="nav-arrow-btn" onClick={() => scroll('right')}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l6 6-6 6"/></svg>
                  </button>
                </div>
              </div>
              
              <div className="recommend-grid-hitv" ref={scrollRef}>
                {recommendedDramas.map((item, idx) => {
                  const itemTitle = item.name || item.nseri || item.title || item.bookName;
                  const itemPoster = item.cover || item.pday || item.poster;
                  const itemEpisodes = item.episode || item.ewood || item.chaptersCount;
                  const itemId = item.id || item.dcup || item.bookId || item.playletId || item.dramaId || item.slug || item.book_id || item.playlet_id || item.video_id;
                  const itemPlat = item._platform || platform;
                  return (
                    <DramaCard 
                      key={idx} 
                      id={itemId}
                      title={itemTitle}
                      episodes={itemEpisodes}
                      poster={itemPoster}
                      rating={9.5 + ((itemId?.length || 0) % 5) / 10}
                      t={t}
                      platform={itemPlat}
                      item={item}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>

  );
};



export default DramaDetailPage;
