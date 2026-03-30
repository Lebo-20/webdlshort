import React, { useState, useEffect, useRef } from 'react';
import { useDramaData } from '../hooks/useDramaData';
import { useLanguage } from '../context/LanguageContext';
import { Link, useNavigate } from 'react-router-dom';
import Hls from 'hls.js';

import * as dotdramaAPI from '../services/api';
import * as stardusttvAPI from '../services/stardusttv';
import * as snackshortAPI from '../services/snackshort';
import * as flickreelsAPI from '../services/flickreels';
import * as hishortAPI from '../services/hishort';
import * as viglooAPI from '../services/vigloo';
import '../styles/components/ShortItem.css';

const ShortItem = ({ dramaStub, isActive, platform }) => {
  const { currentLang } = useLanguage();
  const navigate = useNavigate();
  
  const trueId = dramaStub.id || dramaStub.dcup || dramaStub.bookId || dramaStub.playletId || dramaStub.dramaId || dramaStub.slug || dramaStub.book_id || dramaStub.playlet_id || dramaStub.video_id;

  const { data: response, loading, error } = useDramaData(trueId, { lang: currentLang }, platform);
  
  const [episodeStream, setEpisodeStream] = useState(null);
  const [streamLoading, setStreamLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  const { drama, episodes } = React.useMemo(() => {
    let d = null;
    let eps = [];
    if (response) {
      d = response.drama || response.program || response.videoInfo || response.bswitc || response.dgiv?.bswitc || response.book || response.data || response;
      eps = response.episodes || response.episodesInfo?.rows || response.episodesInfo || response.ebeer || response.dgiv?.ebeer || response.chapters || response.payloads || [];
      if (!Array.isArray(eps) && typeof eps === 'object') {
        eps = eps.rows || eps.list || eps.items || [];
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
    return { drama: d || dramaStub, episodes: eps };
  }, [response, trueId, platform, dramaStub]);

  const targetEpisode = episodes[0];

  useEffect(() => {
    const fetchStream = async () => {
      if (!targetEpisode || isActive === false) return; // Only fetch stream when it's the active drama or adjacent
      
      const asyncPlatforms = ['hishort', 'snackshort', 'stardusttv', 'flickreels', 'vigloo', 'dotdrama'];
      if (asyncPlatforms.includes(platform)) {
        setEpisodeStream(null);
        setStreamLoading(true);
        try {
          let res;
          if (platform === 'hishort') res = await hishortAPI.getStream(targetEpisode.slug);
          if (platform === 'snackshort') res = await snackshortAPI.getStream(trueId, targetEpisode.chapterId, currentLang);
          if (platform === 'stardusttv') res = await stardusttvAPI.getStream(trueId, targetEpisode.orderNumber || 1, currentLang);
          if (platform === 'flickreels') res = await flickreelsAPI.getStream(trueId, targetEpisode.chapterNumber || 1, currentLang);
          if (platform === 'vigloo') {
            const seasonId = drama?.seasons?.[0]?.id || drama?.seasonId;
            const epNumVal = targetEpisode.episodeNumber !== undefined ? targetEpisode.episodeNumber : (targetEpisode.orderNumber || 0);
            res = await viglooAPI.getViglooStream(seasonId, epNumVal);
          }
          if (platform === 'dotdrama') {
            res = await dotdramaAPI.getDramaDetail(trueId);
            const foundEp = (res.dgiv?.ebeer || res.data?.ebeer || res.ebeer || [])[0];
            if (foundEp) res = foundEp;
          }
          let streamData = res?.data || res?.dgiv || res?.playletInfo || res?.payloads?.[0] || res;
          
          if (typeof streamData === 'string' && streamData.startsWith('#EXTM3U')) {
            const origin = window.location.origin;
            const baseUrl = res?.url || '';
            const lines = streamData.split('\n');
            const processedManifest = lines.map(line => {
              const trimmed = line.trim();
              if (!trimmed || trimmed.startsWith('#')) return line;
              let abs = trimmed.startsWith('http') ? trimmed : (baseUrl ? new URL(trimmed, baseUrl).href : trimmed);
              return `/proxy?url=${encodeURIComponent(abs)}`;
            }).join('\n');
            
            let finalManifest = processedManifest;
            finalManifest = finalManifest.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
              if (val.startsWith('http') || val.startsWith('/proxy')) return match;
              let abs = val.startsWith('http') ? val : (baseUrl ? new URL(val, baseUrl).href : val);
              return `${attr}="/proxy?url=${encodeURIComponent(abs)}"`;
            });
            
            const blob = new Blob([finalManifest], { type: 'application/vnd.apple.mpegurl' });
            streamData = URL.createObjectURL(blob);
          } else if (typeof streamData === 'string' && streamData.startsWith('http')) {
             streamData = `/proxy?url=${encodeURIComponent(streamData)}`;
          }
          
          setEpisodeStream(streamData);
        } catch (err) {
          console.error("Stream fetch failed in ShortItem:", err);
        } finally {
          setStreamLoading(false);
        }
      } else {
        // Assume direct stream availability on episode object for other platforms
        setEpisodeStream(targetEpisode);
      }
    };
    fetchStream();
    
    return () => {
      if (typeof episodeStream === 'string' && episodeStream.startsWith('blob:')) {
        URL.revokeObjectURL(episodeStream);
      }
    };
  }, [episodes.length, isActive]); // Depend on episodes populated and active state

  const getVideoUrl = (episode) => {
    if (!episode) return '';
    const s = episodeStream;
    if (typeof s === 'string' && (s.startsWith('http') || s.startsWith('/') || s.startsWith('blob:'))) {
      return s;
    }
    const directFromStream = s?.h264 || s?.h265 || s?.videoUrl || s?.url || s?.playUrl || s?.streamUrl || s?.Mopp || s?.videoAddress || (s?.data?.playUrl) || (s?.servers && s.servers[0]?.url);
    if (directFromStream) {
      if (typeof directFromStream === 'string' && directFromStream.includes('.m3u8')) return `/proxy?url=${encodeURIComponent(directFromStream)}`;
      return directFromStream;
    }

    const directUrl = episode?.h264 || episode?.h265 || episode?.videoUrl || episode?.url || episode?.playUrl || episode?.streamUrl || episode?.Mopp || episode?.videoAddress || (episode?.data?.playUrl) || (episode?.servers && episode?.servers[0]?.url) || '';
    if (directUrl) {
      if (typeof directUrl === 'string' && directUrl.includes('.m3u8')) return `/proxy?url=${encodeURIComponent(directUrl)}`;
      return directUrl;
    }

    if (episode?.pphys && Array.isArray(episode.pphys) && episode.pphys.length > 0) {
      const p = episode.pphys.find(p => p.Dbag === '720P') || episode.pphys[0];
      return p?.Mopp || p?.Bcold || '';
    }
    return '';
  };

  const finalSrc = getVideoUrl(targetEpisode);

  useEffect(() => {
    if (!videoRef.current || !finalSrc) return;
    const video = videoRef.current;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    let urlToLoad = finalSrc;
    if (finalSrc.startsWith('http') && !finalSrc.startsWith(window.location.origin) && !finalSrc.includes('/proxy?url=')) {
      urlToLoad = `/proxy?url=${encodeURIComponent(finalSrc)}`;
    }

    if (urlToLoad.toLowerCase().includes('.m3u8') || urlToLoad.startsWith('blob:')) {
      if (Hls.isSupported()) {
        const hls = new Hls({ debug: false, enableWorker: true });
        hls.loadSource(urlToLoad);
        hls.attachMedia(video);
        hlsRef.current = hls;
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = urlToLoad;
      }
    } else {
      video.src = urlToLoad;
    }

    return () => {
      if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
    };
  }, [finalSrc]);

  useEffect(() => {
    if (videoRef.current) {
      if (isActive) {
        if (finalSrc) {
           videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        }
      } else {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
        setIsPlaying(false);
      }
    }
  }, [isActive, finalSrc]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true));
    }
  };

  const onTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const dur = videoRef.current.duration;
      if (dur > 0) setProgress((current / dur) * 100);
    }
  };

  const dramaTitle = drama?.title || drama?.name || drama?.nseri || drama?.bookName || "Tanpa Judul";
  const dramaPoster = drama?.poster || drama?.cover || drama?.pday || drama?.horizontal_poster || '';
  const totalEps = drama?.episode || drama?.chaptersCount || episodes.length || 0;

  return (
    <div className="short-item-hitv">
      <div className="short-video-container" onClick={togglePlay}>
        <video 
           ref={videoRef}
           className="short-video-element"
           playsInline
           loop
           onTimeUpdate={onTimeUpdate}
           poster={dramaPoster}
        ></video>
        {!isPlaying && isActive && !streamLoading && (
          <div className="short-play-icon">
            <svg viewBox="0 0 24 24" fill="white" width="60" height="60"><path d="M8 5v14l11-7z"/></svg>
          </div>
        )}
        {streamLoading && (
          <div className="short-loading-icon">
             <div className="spinner"></div>
          </div>
        )}
      </div>

      <div className="short-overlay">
        <div className="short-overlay-info">
           <h2 className="short-title">{dramaTitle}</h2>
           
           <div 
             className="watch-full-series-btn" 
             onClick={(e) => { e.stopPropagation(); navigate(`/drama/${platform}-${trueId}`); }}
           >
             <div className="watch-btn-left">
                <img src={dramaPoster} alt="poster" className="watch-poster" />
                <div className="watch-text-col">
                   <span className="watch-t1">{dramaTitle}</span>
                   <span className="watch-t2">Watch full series</span>
                </div>
             </div>
             <div className="watch-btn-right">
                <span className="ep-count">EP.1/EP.{totalEps}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M9 18l6-6-6-6"/></svg>
             </div>
           </div>
        </div>
        
        <div className="short-progress-bar">
          <div className="short-progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
      </div>
    </div>
  );
};

export default ShortItem;
