import { SNACKSHORT_BASE_URL, API_TOKEN, DEFAULT_LANG } from '../utils/constants';

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP Error: ${response.status}`);
  }
  const data = await response.json();
  return { data, url: response.url };
};

export const snackshortService = {
  get: async (endpoint, options = {}) => {
    const url = new URL(`${SNACKSHORT_BASE_URL}${endpoint}`);
    
    if (options.params) {
      Object.keys(options.params).forEach(key => url.searchParams.append(key, options.params[key]));
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`,
        ...options.headers,
      },
      ...options,
    });
    return handleResponse(response);
  },
};

// SnackShort uses full language names in some requests, 
// let's ensure we map our 2-char codes to names if needed.
const mapCodeToSnackLang = (code) => {
  const map = {
    'id': 'Indonesian',
    'en': 'English',
    'es': 'Spanish',
    'pt': 'Portuguese',
    'ja': 'Japanese',
    'ko': 'Korean',
    'vi': 'Vietnamese'
  };
  return map[code] || 'English';
};

export const getSnackHome = (lang = DEFAULT_LANG) => {
  return snackshortService.get('/api/v1/home', { params: { lang: mapCodeToSnackLang(lang) } });
};

export const getSnackTabs = (lang = DEFAULT_LANG) => {
  return snackshortService.get('/api/v1/tabs', { params: { lang: mapCodeToSnackLang(lang) } });
};

export const getSnackBrowsing = (lang = DEFAULT_LANG, page = 1, pageSize = 20) => {
  return snackshortService.get('/api/v1/browsing', { params: { lang: mapCodeToSnackLang(lang), page, pageSize } });
};

export const searchSnackDramas = (q, lang = DEFAULT_LANG, page = 1, limit = 20) => {
  return snackshortService.get('/api/v1/search', { params: { q, lang: mapCodeToSnackLang(lang), page, limit } });
};

export const getDramaDetail = (bookId, lang = DEFAULT_LANG) => {
  return snackshortService.get(`/api/v1/book/${bookId}`, { params: { lang: mapCodeToSnackLang(lang) } });
};

export const getSnackEpisodes = (bookId, lang = DEFAULT_LANG) => {
  return snackshortService.get(`/api/v1/book/${bookId}/chapters`, { params: { lang: mapCodeToSnackLang(lang) } });
};

export const getStream = (bookId, chapterId, lang = DEFAULT_LANG) => {
  return snackshortService.get(`/api/v1/book/${bookId}/episode/${chapterId}`, { params: { lang: mapCodeToSnackLang(lang) } });
};
