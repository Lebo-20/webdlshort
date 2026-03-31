import { HISHORT_BASE_URL, API_TOKEN } from '../utils/constants';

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
    const url = new URL(`${HISHORT_BASE_URL}${endpoint}`);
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

// HiShort API Endpoints
export const getHiHome = () => apiService.get('/api/v1/home');

export const getHiSearch = (q) => apiService.get(`/api/v1/search/${q}`);

export const getHiDetail = (id) => apiService.get(`/api/v1/drama/${id}`);

export const getStream = (slug) => apiService.get(`/api/v1/episode/${slug}`);
