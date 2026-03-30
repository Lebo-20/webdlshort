import { useState, useRef, useEffect } from 'react';
import Hls from 'hls.js';
import { languages } from '../../context/LanguageContext';
import '../../styles/components/VideoPlayer.css';

const VideoPlayer = ({ src, poster, subtitle, lang = 'en', onNextEpisode, hasNext = false }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [error, setError] = useState(null);
  
  const [vttUrl, setVttUrl] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Auto Next State
  const [showAutoNext, setShowAutoNext] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [autoNextCancelled, setAutoNextCancelled] = useState(false);
  
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const timerRef = useRef(null);
  const countdownTimerRef = useRef(null);

  const getLangLabel = (code) => {
    const language = languages.find(l => l.code === code);
    return language ? language.name : 'Subtitle';
  };

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = (e) => {
    if (e) e.stopPropagation();
    if (!containerRef.current) return;
    
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const convertSrtToVtt = (srtText) => {
    if (!srtText) return "WEBVTT";
    const cleanSrt = srtText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    let vttText = "WEBVTT\n\n" + cleanSrt
      .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')
      .replace(/(\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3})/g, '$1 line:80% align:center');
    return vttText;
  };

  useEffect(() => {
    console.log("VideoPlayer: Subtitle Prop Changed:", subtitle);
    if (!subtitle) {
      setVttUrl('');
      return;
    }
    let finalSubtitle = subtitle;
    // Direct fetch is preferred as most subtitle CDNs now support CORS directly.
    // Proxying can lead to 404s if the subdomain isn't explicitly matched in the proxy set.

    let currentUrl = '';
    if (finalSubtitle.toLowerCase().endsWith('.srt')) {
      fetch(finalSubtitle).then(res => res.text()).then(text => {
        console.log("VideoPlayer: Fetched SRT content, converting...");
        const blob = new Blob([convertSrtToVtt(text)], { type: 'text/vtt' });
        currentUrl = URL.createObjectURL(blob);
        console.log("VideoPlayer: Created VTT Blob URL:", currentUrl);
        setVttUrl(currentUrl);
      }).catch(err => {
        console.error("VideoPlayer: SRT Fetch failed, using original:", err);
        setVttUrl(finalSubtitle);
      });
    } else {
      console.log("VideoPlayer: Using direct VTT/Sub URL:", finalSubtitle);
      setVttUrl(finalSubtitle);
    }
    return () => {
      if (currentUrl && currentUrl.startsWith('blob:')) URL.revokeObjectURL(currentUrl);
    };
  }, [subtitle]);

  const togglePlay = (e) => {
    e?.stopPropagation();
    if (!videoRef.current) return;
    
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play().catch(err => setError("Gagal memutar video. Cek koneksi atau coba refresh."));
    
    setIsPlaying(!isPlaying);
    resetControlsTimer();
  };

  const onTimeUpdate = () => {
    if (!videoRef.current) return;
    const current = videoRef.current.currentTime;
    const dur = videoRef.current.duration;
    if (dur) setProgress((current / dur) * 100);

    // Auto next logic removed from playback to prevent notice during active duration
  };

  const onEnded = () => {
    console.log("VideoPlayer: Video Ended, hasNext:", hasNext);
    if (hasNext && !autoNextCancelled && onNextEpisode) {
      console.log("VideoPlayer: Triggering Next Episode...");
      setShowAutoNext(false);
      onNextEpisode();
    }
  };

  useEffect(() => {
    if (showAutoNext && countdown > 0) {
      countdownTimerRef.current = setTimeout(() => setCountdown(prev => prev - 1), 1000);
    } else if (showAutoNext && countdown === 0 && onNextEpisode && !autoNextCancelled) {
      setShowAutoNext(false);
      setAutoNextCancelled(false);
      onNextEpisode();
    }
    return () => clearTimeout(countdownTimerRef.current);
  }, [showAutoNext, countdown, onNextEpisode, autoNextCancelled]);

  const onLoadedMetadata = () => {
    if (videoRef.current) setDuration(videoRef.current.duration);
  };

  const handleProgressChange = (e) => {
    if (!videoRef.current) return;
    const newTime = (e.target.value / 100) * (duration || 0);
    videoRef.current.currentTime = newTime;
    setProgress(e.target.value);
  };

  const resetControlsTimer = () => {
    setShowControls(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  useEffect(() => {
    setShowAutoNext(false);
    setAutoNextCancelled(false);
    setCountdown(3);

    if (!videoRef.current) return;
    const video = videoRef.current;
    setIsPlaying(false);
    setProgress(0);
    setError(null);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    let finalSrc = src;
    
    // Always use the professional unified proxy if it's an external HTTP URL 
    if (src && src.startsWith('http') && !src.startsWith(window.location.origin) && !src.includes('/proxy?url=')) {
      finalSrc = `/proxy?url=${encodeURIComponent(src)}`;
    }

    if (src && src.toLowerCase().endsWith('.m3u8')) {
      console.log("VideoPlayer: Initializing HLS.js for:", finalSrc);
      if (Hls.isSupported()) {
        const hls = new Hls({ 
          debug: false, 
          enableWorker: true,
          xhrSetup: (xhr, url) => {
            // Enable credentials to allow cookies to be passed if the environment supports it
            xhr.withCredentials = true;
            // Some CDNs require specific headers even on segments
            if (url.includes('vigloo-stream')) xhr.setRequestHeader('Origin', 'https://www.vigloo.com');
            if (url.includes('velolo-stream')) xhr.setRequestHeader('Origin', 'https://m.velolo.tv');
            if (url.includes('stardust-stream')) xhr.setRequestHeader('Origin', 'https://stardust-tv.com');
          }
        });
        hls.loadSource(finalSrc);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (event, data) => {
          if (data.fatal) {
            console.error("HLS Fatal Error:", data);
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                setError("Masalah jaringan video. Pastikan koneksi stabil atau coba gunakan VPN.");
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                setError("Masalah media video. Sedang mencoba memulihkan...");
                hls.recoverMediaError();
                break;
              default:
                setError("Pemutar video mengalami kegagalan. Silakan refresh halaman.");
                hls.destroy();
                break;
            }
          }
        });
        hlsRef.current = hls;
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = finalSrc;
      } else {
        setError("Browser Anda tidak mendukung HLS.");
      }
    } else if (src) {
      video.src = finalSrc;
    }

    return () => {
      if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
    };
  }, [src]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    resetControlsTimer();
    return () => clearTimeout(timerRef.current);
  }, [isPlaying]);

  return (
    <div 
      className={`video-player-hitv ${isFullscreen ? 'is-fullscreen' : ''}`} 
      onMouseMove={resetControlsTimer} 
      onClick={togglePlay}
      ref={containerRef}
    >
      <video
        ref={videoRef}
        className="video-element-hitv"
        poster={poster}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onEnded={onEnded}
        playsInline
        crossOrigin="anonymous"
      >
        {vttUrl && <track key={vttUrl} kind="subtitles" src={vttUrl} srcLang={lang} label={getLangLabel(lang)} default />}
      </video>

      {error && (
        <div className="video-error-overlay">
          <p>{error}</p>
          <button className="retry-btn" onClick={(e) => { e.stopPropagation(); window.location.reload(); }}>Refresh</button>
        </div>
      )}

      {showAutoNext && (
        <div className="auto-next-overlay-hitv" onClick={(e) => e.stopPropagation()}>
          <div className="auto-next-card">
            <h4>Memutar episode berikutnya...</h4>
            <div className="countdown-ring">
               <span className="countdown-num">{countdown}</span>
               <svg className="ring-svg" viewBox="0 0 50 50"><circle cx="25" cy="25" r="22"></circle></svg>
            </div>
            <div className="auto-next-actions">
              <button 
                className="cancel-next-btn" 
                onClick={(e) => { e.stopPropagation(); setShowAutoNext(false); setAutoNextCancelled(true); }}
              >
                Batal
              </button>
              <button 
                className="force-next-btn" 
                onClick={(e) => { e.stopPropagation(); setShowAutoNext(false); setAutoNextCancelled(false); if(onNextEpisode) onNextEpisode(); }}
              >
                Putar Sekarang ▸
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className={`video-controls-hitv ${showControls ? 'visible' : ''}`}>
        <div className="center-action-hitv">
          {!isPlaying && !error && !showAutoNext && (
            <div className="play-btn-circle-hitv">
               <svg viewBox="0 0 24 24" fill="currentColor" width="40" height="40"><path d="M8 5v14l11-7z"/></svg>
            </div>
          )}
        </div>
        
        <div className="controls-bottom-hitv" onClick={(e) => e.stopPropagation()}>
          <div className="time-row-hitv">
            <span>{formatTime(videoRef.current?.currentTime || 0)}</span>
            <span>{formatTime(duration || 0)}</span>
          </div>

          <div className="progress-track-hitv">
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={progress}
              onChange={handleProgressChange}
              className="progress-slider-hitv"
            />
            <div className="progress-fill-hitv" style={{ width: `${progress}%` }}></div>
          </div>

          <div className="player-meta-hitv">
            <span className="quality-btn">720P</span>
            <div className="extra-icons">
               <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>
               <div className="fs-toggle-hitv" onClick={toggleFullscreen} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                 <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                   <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>
                 </svg>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;

