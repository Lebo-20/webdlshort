import { URL } from 'url';

/**
 * Rotating User-Agents to simulate various real browsers
 */
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:122.0) Gecko/20100101 Firefox/122.0'
];

export const getRotatingUA = () => USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

/**
 * Robustly resolve relative URLs while maintaining signed query parameters.
 * @param {string} relativePath - The path from the .m3u8 line
 * @param {string} baseUri - The full original playlist URL
 */
export const resolveUrl = (relativePath, baseUri) => {
  try {
    const absolute = new URL(relativePath, baseUri);
    const baseObj = new URL(baseUri);
    // Explicitly copy search parameters from baseUri to the absolute URL.
    // This ensures signed cookies/URL signatures (__cookie, etc.) are kept across manifest segments.
    baseObj.searchParams.forEach((value, key) => {
      if (!absolute.searchParams.has(key)) {
        absolute.searchParams.append(key, value);
      }
    });
    return absolute.toString();
  } catch (e) {
    return relativePath;
  }
};

/**
 * Detect CDN type based on URL patterns
 */
export const identifyCDN = (url) => {
  if (url.includes('cloudfront.net') || url.includes('cf.velolo.tv')) return 'CLOUDFRONT';
  if (url.includes('bunnycdn.com') || url.includes('bunny.velolo.tv')) return 'BUNNY';
  if (url.includes('akamai') || url.includes('akamaized.net')) return 'AKAMAI';
  if (url.includes('yuwann.com') || url.includes('fishnovel.com')) return 'HISHORT';
  return 'GENERIC';
};
