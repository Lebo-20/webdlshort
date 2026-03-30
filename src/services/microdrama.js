import { MICRODRAMA_BASE_URL, API_TOKEN, DEFAULT_LANG } from '../utils/constants';

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP Error: ${response.status}`);
  }
  return response.json();
};

export const microdramaService = {
  get: async (endpoint, options = {}) => {
    const url = new URL(`${MICRODRAMA_BASE_URL}${endpoint}`);
    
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

export const getMicroDramas = (options = {}) => {
  const { lang = DEFAULT_LANG, limit = 50 } = options;
  return microdramaService.get('/api/v1/dramas', { params: { lang, limit } });
};

export const searchMicroDramas = (q, lang = DEFAULT_LANG) => {
  return microdramaService.get('/api/v1/dramas/search', { params: { q, lang } });
};

export const getDramaDetail = (id) => {
  return microdramaService.get(`/api/v1/dramas/${id}`);
};

export const getMicroLanguages = () => {
  return microdramaService.get('/api/v1/languages');
};
