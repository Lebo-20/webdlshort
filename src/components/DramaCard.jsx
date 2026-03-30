import { Link } from 'react-router-dom';
import '../styles/components/Card.css';

// Detect language from item data and return a display code
const detectLang = (item) => {
  // Check explicit language fields
  const raw = (item?.lang || item?.language || item?.langName || item?.languageName || '').toLowerCase();
  if (raw.includes('indonesi') || raw === 'id') return 'ID';
  if (raw.includes('english') || raw === 'en') return 'EN';
  if (raw.includes('chinese') || raw.includes('mandarin') || raw === 'zh') return 'ZH';
  if (raw.includes('korean') || raw === 'ko') return 'KO';
  if (raw.includes('japanese') || raw === 'ja') return 'JA';
  if (raw.includes('thai') || raw === 'th') return 'TH';
  if (raw.includes('spanish') || raw === 'es') return 'ES';

  // language_id field (FlickReels uses numeric IDs)
  const lid = item?.language_id;
  if (lid === '6' || lid === 6) return 'ID';
  if (lid === '1' || lid === 1) return 'ZH';
  if (lid === '2' || lid === 2) return 'EN';
  if (lid === '3' || lid === 3) return 'KO';

  return null;
};

const LANG_FLAGS = {
  ID: '🇮🇩',
  EN: '🇬🇧',
  ZH: '🇨🇳',
  KO: '🇰🇷',
  JA: '🇯🇵',
  TH: '🇹🇭',
  ES: '🇪🇸',
};

const platformColors = {
  velolo:    '#8B5CF6',
  dotdrama:  '#0ea5e9',
  microdrama:'#f97316',
  stardusttv:'#eab308',
  snackshort:'#22c55e',
  starshort: '#ec4899',
  flickreels:'#ef4444',
  hishort:   '#a855f7',
};

const DramaCard = ({ id, title, episodes, poster, rating, t, platform = 'velolo', item = {} }) => {
  const updatedText = t?.updated_to || 'Ep';
  const internalId = (typeof id === 'string' && id.includes('-')) ? id : `${platform}-${id}`;
  const pillColor = platformColors[platform] || '#8B5CF6';
  const lang = detectLang(item);

  return (
    <Link to={`/drama/${internalId}`} className="drama-card-link-hitv">
      <div className="drama-card-hitv">
        <div className="card-media-hitv">
          {/* Poster */}
          {poster ? (
            <img src={poster} alt={title} className="card-img-hitv" loading="lazy" />
          ) : (
            <div className="card-img-placeholder" />
          )}

          {/* Top row: platform pill (left) + language badge (right) */}
          <div className="card-top-row">
            <div className="platform-pill-hitv" style={{ background: pillColor }}>
              {platform.toUpperCase()}
            </div>
            {lang && (
              <div className="lang-badge-hitv">
                {LANG_FLAGS[lang] || ''} {lang}
              </div>
            )}
          </div>

          {/* Episode count badge — above bottom info */}
          {episodes && (
            <div className="card-badge-hitv">
              {updatedText} {episodes}
            </div>
          )}

          {/* Hover play overlay */}
          <div className="card-hover-overlay">
            <div className="card-overlay-content">
              <div className="play-icon-hitv">
                <svg viewBox="0 0 24 24" fill="currentColor" width="44" height="44">
                  <circle cx="12" cy="12" r="12" fill="rgba(0,0,0,0.5)" />
                  <path d="M10 8.5l6 3.5-6 3.5V8.5z" fill="white" />
                </svg>
              </div>
            </div>
          </div>

          {/* Bottom gradient: title + rating */}
          <div className="card-bottom-info">
            <p className="card-title-overlay">{title}</p>
            <div className="card-rating-row">
              <svg viewBox="0 0 24 24" fill="#facc15" width="11" height="11">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
              </svg>
              <span>{rating?.toFixed(1) || '9.8'}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default DramaCard;
