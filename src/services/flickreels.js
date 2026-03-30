import { FLICKREELS_BASE_URL, API_TOKEN } from '../utils/constants';

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP Error: ${response.status}`);
  }
  return response.json();
};

export const apiService = {
  get: async (endpoint, options = {}) => {
    const url = new URL(`${FLICKREELS_BASE_URL}${endpoint}`);
    if (options.params) {
      Object.keys(options.params).forEach(key => {
        if (options.params[key] !== undefined) url.searchParams.append(key, options.params[key]);
      });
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

// FlickReels API Endpoints
export const getFlickSearch = (q, page = 1, lang = 'id') => 
  apiService.get('/api/v1/search', { params: { q, page, lang } });

export const getFlickHotRank = async (lang = 'id') => {
  const res = await apiService.get('/api/v1/hot-rank', { params: { lang } });
  if (res && res.data && Array.isArray(res.data)) {
    // Flatten the categories (which have 'name', 'rank_type', 'data' array) into one list
    let allDramas = [];
    res.data.forEach(cat => {
      if (cat.data && Array.isArray(cat.data)) {
        allDramas = [...allDramas, ...cat.data];
      }
    });
    return { data: allDramas };
  }
  return res;
};

export const getFlickForYou = (page = 1, lang = 'id') => 
  apiService.get('/api/v1/for-you', { params: { page, lang } });

export const getFlickNav = (lang = 'id') => 
  apiService.get('/api/v1/navigation', { params: { lang } });

export const getFlickCategory = (navId, page = 1, lang = 'id') => 
  apiService.get(`/api/v1/category/${navId}`, { params: { page, lang } });

export const getDramaDetail = (playletId, lang = 'id') => 
  apiService.get(`/api/v1/play/${playletId}`, { params: { lang } });

export const getStream = (playletId, chapterNum, lang = 'id') => 
  apiService.get(`/api/v1/stream/${playletId}/${chapterNum}`, { params: { lang } });
