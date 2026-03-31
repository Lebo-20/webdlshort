import { getRotatingUA, identifyCDN } from './utils.js';
import { URL } from 'url';

/**
 * High-Level CDN Adapters for customized header/referer injection.
 * Each adapter handles the unique referer/origin requirements to bypass CDN 403s.
 */
const CDN_ADAPTERS = {
  CLOUDFRONT: (originalUrl) => {
    const origin = new URL(originalUrl).origin;
    return {
      'Referer': `${origin}/`,
      'Origin': origin,
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'cross-site'
    };
  },
  BUNNY: (originalUrl) => {
    const urlObj = new URL(originalUrl);
    // Bunny often requires a specific Referer if Hotlink protection is on.
    // Try to guess from the hostname or use general mobile referer
    return {
      'Referer': `${urlObj.protocol}//${urlObj.host.replace('.b-cdn.net', '.com')}/`, 
      'Origin': `${urlObj.protocol}//${urlObj.host}`
    };
  },
  AKAMAI: (originalUrl) => {
    const origin = new URL(originalUrl).origin;
    return {
      'Referer': `${origin}/`,
      'Origin': origin,
      'Connection': 'keep-alive',
      'Pragma': 'no-cache'
    };
  },
  GENERIC: (originalUrl) => {
    const origin = new URL(originalUrl).origin;
    return {
      'Referer': `${origin}/`,
      'Origin': origin
    };
  },
  HISHORT: (originalUrl) => {
    return {
      'Referer': 'https://www.hishort.tv/',
      'Origin': 'https://www.hishort.tv',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'cross-site'
    };
  }
};

/**
 * Merges CDN-specific headers with baseline real-browser simulation.
 */
export const getHeadersForRequest = (targetUrl) => {
  const cdnType = identifyCDN(targetUrl);
  const baseline = {
    'User-Agent': getRotatingUA(),
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache',
    'Sec-Ch-Ua': '"Not A(Brand";v="99", "Google Chrome";v="120", "Chromium";v="120"',
    'Sec-Ch-Ua-Mobile': '?0',
    'Sec-Ch-Ua-Platform': '"Windows"'
  };

  const adapter = CDN_ADAPTERS[cdnType] || CDN_ADAPTERS.GENERIC;
  const cdnSpecificHeaders = adapter(targetUrl);

  return { ...baseline, ...cdnSpecificHeaders };
};
