import { STARDUSTTV_BASE_URL, API_TOKEN, DEFAULT_LANG } from '../utils/constants';

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP Error: ${response.status}`);
  }
  return response.json();
};

export const stardusttvService = {
  get: async (endpoint, options = {}) => {
    const url = new URL(`${STARDUSTTV_BASE_URL}${endpoint}`);
    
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

export const getTrendingDramas = (lang = DEFAULT_LANG) => {
  return stardusttvService.get('/api/v1/homepage', { params: { lang } });
};

export const getStardustCategories = (lang = DEFAULT_LANG) => {
  return stardusttvService.get('/api/v1/categories', { params: { lang } });
};

export const getStardustCategoryDramas = (id, lang = DEFAULT_LANG, page = 1, page_size = 20) => {
  return stardusttvService.get(`/api/v1/category/${id}`, { params: { lang, page, page_size } });
};

export const searchStardustDramas = (q, lang = DEFAULT_LANG, page = 1, page_size = 20) => {
  return stardusttvService.get('/api/v1/search', { params: { q, lang, page, page_size } });
};

export const getDramaDetail = (id, lang = DEFAULT_LANG) => {
  return stardusttvService.get('/api/v1/drama-detail', { params: { id, lang } });
};

export const getStream = (id, episode, lang = DEFAULT_LANG) => {
  return stardusttvService.get(`/api/v1/video/${id}/episode/${episode}`, { params: { lang } });
};

export const getStardustLanguages = () => {
  return stardusttvService.get('/api/v1/languages');
};
