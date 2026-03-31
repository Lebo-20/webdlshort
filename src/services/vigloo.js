import { VIGLOO_BASE_URL, API_TOKEN } from '../utils/constants';

const headers = {
  'Authorization': `Bearer ${API_TOKEN}`,
  'Content-Type': 'application/json'
};

const mapLang = (l) => l; // Allow 'id' and others directly

export const getViglooBrowse = async (lang = 'en', sort = 'POPULAR', limit = 30, offset = 0) => {
  const response = await fetch(`${VIGLOO_BASE_URL}/api/v1/browse?sort=${sort}&limit=${limit}&offset=${offset}&lang=${mapLang(lang)}`, { headers });
  return await response.json();
};

export const getViglooSearch = async (q, lang = 'en', limit = 30, offset = 0) => {
  const response = await fetch(`${VIGLOO_BASE_URL}/api/v1/search?q=${encodeURIComponent(q)}&limit=${limit}&offset=${offset}&lang=${mapLang(lang)}`, { headers });
  return await response.json();
};

export const getViglooRank = async (lang = 'en') => {
  const response = await fetch(`${VIGLOO_BASE_URL}/api/v1/rank?lang=${mapLang(lang)}`, { headers });
  return await response.json();
};

export const getViglooDetail = async (id, lang = 'en') => {
  const response = await fetch(`${VIGLOO_BASE_URL}/api/v1/drama/${id}?lang=${mapLang(lang)}`, { headers });
  return await response.json();
};

export const getViglooEpisodes = async (programId, seasonId, lang = 'en') => {
  const response = await fetch(`${VIGLOO_BASE_URL}/api/v1/drama/${programId}/season/${seasonId}/episodes?lang=${mapLang(lang)}`, { headers });
  return await response.json();
};

export const getViglooPlay = async (seasonId, ep) => {
  const response = await fetch(`${VIGLOO_BASE_URL}/api/v1/play?seasonId=${seasonId}&ep=${ep}`, { headers });
  return await response.json();
};

export const getViglooStream = async (seasonId, ep) => {
  // Returns raw cookies/stream URL info
  const response = await fetch(`${VIGLOO_BASE_URL}/api/v1/stream?seasonId=${seasonId}&ep=${ep}`, { headers });
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await response.json();
    return { data, url: response.url };
  }
  // If not JSON, return structured object with data and original request URL for baseUrl resolving
  const text = await response.text();
  return { data: text, url: response.url };
};
