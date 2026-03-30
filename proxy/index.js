import express from 'express';
import cors from 'cors';
import axios from 'axios';
import compression from 'compression';
import http from 'http';
import https from 'https';
import { getHeadersForRequest } from './cdnService.js';
import { resolveUrl } from './utils.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Performance: Connection Re-use (Keep-Alive)
// Reduces DNS lookup and TCP handshake overhead significantly for .ts segments
const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 100 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 100 });

const proxyClient = axios.create({
  httpAgent,
  httpsAgent,
  timeout: 30000,
  validateStatus: false // We handle status manually
});

// Production Middlewares
app.use(cors({ origin: '*', methods: ['GET', 'HEAD', 'OPTIONS'] }));
// Performance: Manifest Gzip (Reduces manifest transfer size by ~80%)
app.use(compression());

/**
 * PRODUCTION GRADE HLS PROXY
 * - Persistent Connections
 * - Response Streaming
 * - Granular Error Handling
 */
app.get('/proxy', async (req, res) => {
  const encodedUrl = req.query.url;
  const cookieVal = req.query.cookie || req.query.__cookie;

  if (!encodedUrl) {
    return res.status(400).json({ status: 'error', code: 'MISSING_URL' });
  }

  let targetUrl;
  try {
    targetUrl = decodeURIComponent(encodedUrl);
  } catch (err) {
    return res.status(400).json({ status: 'error', code: 'INVALID_ENCODING' });
  }
  const lowUrl = targetUrl.toLowerCase();
  const isM3U8 = lowUrl.includes('.m3u8');
  const isVTT = lowUrl.includes('.vtt') || lowUrl.includes('subtitle');
  const requestHeaders = getHeadersForRequest(targetUrl);
  
  if (cookieVal) {
    requestHeaders['Cookie'] = cookieVal;
  }

  try {
    const upstreamResponse = await proxyClient({
      method: 'get',
      url: targetUrl,
      headers: requestHeaders,
      // Stream for efficiency, Manifests are small so we collect them anyway
      responseType: 'stream',
      // Allow following redirects while keeping original headers
      maxRedirects: 5
    });

    // --- EDGE CASE: UPSTREAM FAILURES (403, 404, 5xx) ---
    if (upstreamResponse.status >= 400) {
      console.error(`[Upstream Failure] ${upstreamResponse.status} for ${targetUrl.slice(0, 80)}`);
      
      // Specifically signal 403 to frontend to trigger token refresh
      if (upstreamResponse.status === 403) {
        res.setHeader('X-Proxy-Auth-Status', 'EXPIRED');
      }

      res.status(upstreamResponse.status);
      return upstreamResponse.data.pipe(res); // Forward error body (some CDNs give info here)
    }

    // --- SUCCESS: RELAY RESPONSE ---
    res.status(upstreamResponse.status);
    
    // Relay MIME type correctly
    let contentType = upstreamResponse.headers['content-type'];
    if (!contentType) {
      if (isM3U8) contentType = 'application/vnd.apple.mpegurl';
      else if (isVTT) contentType = 'text/vtt';
      else contentType = 'video/mp2t';
    }
    res.setHeader('Content-Type', contentType);
    
    // Performance: Browser Caching (Heuristic)
    // Don't cache manifests (often updated), cache segments & subtitles for 1 hour
    if (isM3U8) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=3600');
    }

    if (isM3U8) {
      // PLAYLIST REWRITER (Memory-efficient collection)
      let manifestBody = '';
      upstreamResponse.data.on('data', chunk => { manifestBody += chunk.toString(); });
      
      upstreamResponse.data.on('end', () => {
        const lines = manifestBody.split(/\r?\n/);
        const rewritten = lines.map(line => {
          const trimmed = line.trim();
          if (!trimmed) return line;

          // Process Tags (Keys, Initialization Maps)
          if (trimmed.startsWith('#')) {
            return trimmed.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
              const abs = resolveUrl(val, targetUrl);
              let proxyUri = `/proxy?url=${encodeURIComponent(abs)}`;
              if (cookieVal) proxyUri += `&cookie=${encodeURIComponent(cookieVal)}`;
              return `${attr}="${proxyUri}"`;
            });
          }

          // Process Segments / Variant Playlists
          const abs = resolveUrl(trimmed, targetUrl);
          let proxyUri = `/proxy?url=${encodeURIComponent(abs)}`;
          if (cookieVal) proxyUri += `&cookie=${encodeURIComponent(cookieVal)}`;
          return proxyUri;
        });

        res.send(rewritten.join('\n'));
      });

    } else {
      // BINARY STREAMING (ZERO BUFFERING)
      upstreamResponse.data.pipe(res);
      
      upstreamResponse.data.on('error', (err) => {
        console.error('[Pipe Error]', err.message);
        res.end();
      });
    }

  } catch (error) {
    // --- EDGE CASE: NETWORK / TIMEOUT ERRORS ---
    console.error('[Proxy Critical Error]', error.message);
    if (!res.headersSent) {
      // Return 504 (Gateway Timeout) if it's a timeout, else 502 (Bad Gateway)
      const status = error.code === 'ECONNABORTED' ? 504 : 502;
      res.status(status).json({
        status: 'error',
        code: error.code || 'UPSTREAM_UNREACHABLE',
        message: error.message
      });
    }
  }
});

/**
 * HEALTH CHECK & MONITORING
 */
app.get('/status', (req, res) => res.json({ 
  service: 'Production HLS Proxy',
  uptime: process.uptime(),
  memory: process.memoryUsage().rss
}));

/**
 * GRACEFUL SHUTDOWN
 */
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n\x1b[32m✔ HLS PRODUCTION PROXY ACTIVE\x1b[0m`);
  console.log(`\x1b[36m✔ Keep-Alive Pooling: Enabled`);
  console.log(`\x1b[36m✔ Gzip Compression: Enabled`);
  console.log(`\x1b[36m✔ Silent Auth Injection: Active\x1b[0m\n`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => process.exit(0));
});
