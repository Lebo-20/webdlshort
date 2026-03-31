import { DOTDRAMA_BASE_URL, API_TOKEN, DEFAULT_LANG } from '../utils/constants';

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP Error: ${response.status}`);
  }
  const data = await response.json();
  return { data, url: response.url };
};

export const apiService = {
  get: async (endpoint, options = {}) => {
    const url = new URL(`${DOTDRAMA_BASE_URL}${endpoint}`);
    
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

// DotDrama API Endpoints
export const getTrendingDramas = (options = {}) => {
  const { page = 1, limit = 20, lang = DEFAULT_LANG } = options;
  return apiService.get('/api/v1/dramas', { params: { page, limit, lang } });
};

export const getDramas = (options = {}) => {
  const { q = '', labelId = '', page = 1, limit = 20, lang = DEFAULT_LANG } = options;
  const params = { page, limit, lang };
  if (q) params.q = q;
  if (labelId) params.labelId = labelId;
  return apiService.get('/api/v1/dramas', { params });
};

export const getDramaDetail = (id, lang = DEFAULT_LANG) => 
  apiService.get(`/api/v1/dramas/${id}`, { params: { lang } });


export const getCollections = (lang = DEFAULT_LANG) => 
  apiService.get('/api/v1/hot', { params: { lang } });

export const getCategories = (lang = DEFAULT_LANG) => 
  apiService.get('/api/v1/labels', { params: { lang } });

