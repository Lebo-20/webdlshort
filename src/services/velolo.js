import { VELOLO_BASE_URL, API_TOKEN, DEFAULT_LANG } from '../utils/constants';

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP Error: ${response.status}`);
  }
  return response.json();
};

export const apiService = {
  get: async (endpoint, options = {}) => {
    const url = new URL(`${VELOLO_BASE_URL}${endpoint}`);
    
    // Merge search params if provided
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

// Velolo API Endpoints
export const getLanguages = () => 
  apiService.get('/languages');

export const getHotDramas = (options = {}) => {
  const { page = 1, limit = 10, lang = DEFAULT_LANG } = options;
  return apiService.get('/hot', { params: { page, limit, lang } });
};

export const getNewDramas = (options = {}) => {
  const { page = 1, limit = 10, lang = DEFAULT_LANG } = options;
  return apiService.get('/new', { params: { page, limit, lang } });
};

export const getLabels = (lang = DEFAULT_LANG) => 
  apiService.get('/labels', { params: { lang } });

export const getDramas = (options = {}) => {
  const { q = '', labelId = '', page = 1, limit = 10, lang = DEFAULT_LANG } = options;
  const params = { page, limit, lang };
  if (q) params.q = q;
  if (labelId) params.labelId = labelId;
  return apiService.get('/dramas', { params });
};

export const getDramaDetail = (id, lang = DEFAULT_LANG) => 
  apiService.get(`/detail/${id}`, { params: { lang } });

export const extractStream = (url) => 
  apiService.get('/stream', { params: { url } });

// Fallback aliases for backward compatibility
export const getTrendingDramas = getHotDramas;
export const getCollections = getHotDramas; 
export const getCategories = getLabels;
