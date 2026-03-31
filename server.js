import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import axios from 'axios';
import compression from 'compression';
import http from 'http';
import https from 'https';
import { getHeadersForRequest } from './proxy/cdnService.js';
import { resolveUrl } from './proxy/utils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(compression());

// Performance Agents
const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 100 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 100 });
const proxyClient = axios.create({ 
  httpAgent, 
  httpsAgent, 
  timeout: 30000, 
  validateStatus: false,
  responseType: 'stream' // Default to stream for performance and memory
});

/**
 * HLS PROXY LOGIC
 */
app.get('/proxy', async (req, res) => {
  const { url: encodedUrl, cookie: cookieVal, __cookie } = req.query;
  const activeCookie = cookieVal || __cookie;
  
  if (!encodedUrl) return res.status(400).send('URL missing');

  let targetUrl;
  try {
    targetUrl = decodeURIComponent(encodedUrl);
    if (!targetUrl.startsWith('http')) {
       throw new Error('Invalid protocol');
    }
  } catch (e) {
    return res.status(400).send('Invalid target URL');
  }

  try {
    const headers = getHeadersForRequest(targetUrl);
    if (activeCookie) headers['Cookie'] = activeCookie;

    const response = await proxyClient.get(targetUrl, { headers });

    // Determine if we need to rewrite this content (M3U8)
    const contentType = (response.headers['content-type'] || '').toLowerCase();
    const isM3U8 = contentType.includes('mpegurl') || 
                   contentType.includes('m3u8') || 
                   targetUrl.toLowerCase().includes('.m3u8');

    res.status(response.status);
    
    // Copy essential headers from origin
    ['content-disposition', 'cache-control', 'last-modified'].forEach(h => {
        if (response.headers[h]) res.setHeader(h, response.headers[h]);
    });
    
    // Force M3U8 content type if it's a playlist
    res.setHeader('Content-Type', isM3U8 ? 'application/vnd.apple.mpegurl' : (response.headers['content-type'] || 'video/mp2t'));

    if (isM3U8) {
      // Collect stream for rewriting
      let playlistData = '';
      try {
        for await (const chunk of response.data) {
          playlistData += chunk.toString('utf8');
        }
      } catch (err) {
        console.error("Stream collection error:", err.message);
        return res.status(502).send("Failed to collect manifest stream");
      }

      const lines = playlistData.split(/\r?\n/);
      const rewritten = lines.map(line => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        
        // Handle tags with URIs (e.g., #EXT-X-KEY, #EXT-X-MAP, #EXT-X-STREAM-INF)
        if (trimmed.startsWith('#')) {
          return trimmed.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
            if (val.startsWith('http') || val.startsWith('/proxy')) return match;
            const abs = resolveUrl(val, targetUrl);
            let p = `/proxy?url=${encodeURIComponent(abs)}`;
            if (activeCookie) p += `&cookie=${encodeURIComponent(activeCookie)}`;
            return `${attr}="${p}"`;
          });
        }
        
        // Segment or Variant Playlist URL lines
        const abs = resolveUrl(trimmed, targetUrl);
        let p = `/proxy?url=${encodeURIComponent(abs)}`;
        if (activeCookie) p += `&cookie=${encodeURIComponent(activeCookie)}`;
        return p;
      });
      
      res.send(rewritten.join('\n'));
    } else {
      // Direct pipe segments (TS, MP4, etc.)
      response.data.pipe(res);
      
      response.data.on('error', (err) => {
        console.error("Pipe error:", err.message);
        if (!res.headersSent) res.status(502).end();
      });
    }
  } catch (error) {
    console.error(`[CRITICAL PROXY ERROR] ${targetUrl}:`, error.stack || error.message);
    if (!res.headersSent) {
      res.status(502).send(`Proxy Error: ${error.message}`);
    }
  }
});

/**
 * Static Frontend
 */
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// SPA Fallback
app.get('/*splat', (req, res) => {
  const indexFile = path.join(distPath, 'index.html');
  res.sendFile(indexFile, (err) => {
    if (err) {
      res.status(404).send('Frontend not built. Run npm run build');
    }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n\x1b[32m🚀 SERVER RUNNING AT http://localhost:${PORT}\x1b[0m`);
  console.log(`\x1b[36m- Active Proxy: /proxy\x1b[0m\n`);
});
