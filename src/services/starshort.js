import { STARSHORT_BASE_URL, API_TOKEN } from '../utils/constants';

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP Error: ${response.status}`);
  }
  return response.json();
};

export const apiService = {
  get: async (endpoint, options = {}) => {
    const url = new URL(`${STARSHORT_BASE_URL}${endpoint}`);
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

// StarShort API Endpoints
export const getStarLanguages = () => apiService.get('/api/v1/languages');

export const getStarDramas = (lang = 4) => 
  apiService.get('/api/v1/dramas', { params: { lang } });

export const getStarNewDramas = (lang = 4) => 
  apiService.get('/api/v1/dramas/new', { params: { lang } });

export const getStarSearch = (q, lang = 4) => 
  apiService.get('/api/v1/dramas/search', { params: { q, lang } });

export const getDramaDetail = (dramaId, lang = 4) => 
  apiService.get(`/api/v1/dramas/${dramaId}`, { params: { lang } });

export const getEpisodes = (dramaId, lang = 4) => 
  apiService.get(`/api/v1/dramas/${dramaId}/episodes`, { params: { lang } });

export const getStream = (dramaId, epNum, lang = 4) => 
  apiService.get(`/api/v1/dramas/${dramaId}/episodes/${epNum}`, { params: { lang } });
