import express from 'express';
import cors from 'cors';
import axios from 'axios';
import { URL } from 'url';

const app = express();
const PORT = process.env.PORT || 3001;

// Allow CORS for all origins
app.use(cors({ origin: '*' }));

/**
 * Utility to determine the most appropriate headers for a given upstream URL.
 * Emulates a real browser to bypass basic CDN filtering.
 */
const getProxyHeaders = (targetUrl) => {
  const urlObj = new URL(targetUrl);
  return {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Referer': `${urlObj.protocol}//${urlObj.host}/`,
    'Origin': `${urlObj.protocol}//${urlObj.host}`,
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Connection': 'keep-alive',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
  };
};

/**
 * The core HLS Proxy Endpoint
 * Usage: /proxy?url=BASE64_OR_URL_ENCODED_LINK
 */
app.get('/proxy', async (req, res) => {
  const rawUrl = req.query.url;
  
  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing "url" parameter' });
  }

  // Handle potential double encoding or base64 (optional, here we assume standard URL encoding)
  let targetUrl;
  try {
    targetUrl = decodeURIComponent(rawUrl);
    // Basic validation
    if (!targetUrl.startsWith('http')) {
      throw new Error('Invalid protocol');
    }
  } catch (err) {
    return res.status(400).json({ error: 'Invalid URL provided' });
  }

  try {
    const isM3U8 = targetUrl.includes('.m3u8');
    const headers = getProxyHeaders(targetUrl);

    console.log(`[Proxy] Fetching: ${targetUrl.slice(0, 100)}${targetUrl.length > 100 ? '...' : ''}`);

    const response = await axios({
      method: 'get',
      url: targetUrl,
      headers: headers,
      // Use stream for everything to maintain efficiency, 
      // but we'll collect text for .m3u8 parsing
      responseType: 'stream', 
      timeout: 20000,
      validateStatus: false // We handle status codes manually
    });

    // Forward status code
    res.status(response.status);

    // Forward relevant headers from upstream
    const contentType = response.headers['content-type'];
    if (contentType) res.setHeader('Content-Type', contentType);
    
    // Set CORS headers explicitly just in case middleware is bypassed
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (isM3U8) {
      // Chunk-collect playlist content
      let playlistData = '';
      response.data.on('data', chunk => { playlistData += chunk.toString(); });
      
      response.data.on('end', () => {
        // --- SECURE MANIFEST REWRITING ---
        // We parse the .m3u8 line by line to inject our proxy URL
        const targetUrlObj = new URL(targetUrl);
        
        const resolveUrl = (relPath) => {
          if (relPath.startsWith('http')) return relPath;
          try {
            const absolute = new URL(relPath, targetUrlObj.href);
            // Manually copy over base URL search params (e.g. __cookie)
            targetUrlObj.searchParams.forEach((val, key) => {
              if (!absolute.searchParams.has(key)) absolute.searchParams.append(key, val);
            });
            return absolute.href;
          } catch (e) {
            return relPath;
          }
        };

        const lines = playlistData.split(/\r?\n/);
        const rewrittenLines = lines.map(line => {
          const trimmed = line.trim();
          
          // Skip empty lines or comments that aren't attributes containing URLs
          if (!trimmed) return line;
          
          if (trimmed.startsWith('#')) {
            // Special Case: EXT-X-STREAM-INF (Variant playlists)
            // or tags that contain URIs like #EXT-X-KEY, #EXT-X-MAP, etc.
            return trimmed.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
              const absoluteUrl = resolveUrl(val);
              return `${attr}="/proxy?url=${encodeURIComponent(absoluteUrl)}"`;
            });
          }

          // It's a segment or variant playlist URL line
          const absoluteUrl = resolveUrl(trimmed);
          return `/proxy?url=${encodeURIComponent(absoluteUrl)}`;
        });

        res.send(rewrittenLines.join('\n'));
      });

      response.data.on('error', (err) => {
        console.error('[Proxy] Stream collection error:', err.message);
        if (!res.headersSent) res.status(500).send('Stream error');
      });

    } else {
      // MEDIA CHUNK (.ts, .m4s, .mp4, etc.)
      // Pipe directly to client for zero-latency streaming
      response.data.pipe(res);
      
      response.data.on('error', (err) => {
        console.error('[Proxy] Pipe error:', err.message);
        res.end();
      });
    }

  } catch (error) {
    console.error(`[Proxy] Critical failure: ${error.message}`);
    if (!res.headersSent) {
      const status = error.response?.status || 500;
      res.status(status).send(`Proxy could not reach upstream: ${error.message}`);
    }
  }
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => res.send('OK'));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\x1b[32m[HLS PROXY]\x1b[0m High-Performance Proxy running at http://localhost:${PORT}`);
  console.log(`\x1b[33m[REWRITER]\x1b[0m Signed URL Preservation: Active`);
});
