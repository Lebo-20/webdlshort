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

// Performance Agents
const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 100 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 100 });
const proxyClient = axios.create({ httpAgent, httpsAgent, timeout: 30000, validateStatus: false });

// Middlewares
app.use(cors());
app.use(compression());

/**
 * HLS PROXY LOGIC (Integrated)
 */
app.get('/proxy', async (req, res) => {
  const encodedUrl = req.query.url;
  const cookieVal = req.query.cookie || req.query.__cookie;
  if (!encodedUrl) return res.status(400).send('URL missing');

  try {
    const targetUrl = decodeURIComponent(encodedUrl);
    const headers = getHeadersForRequest(targetUrl);
    if (cookieVal) headers['Cookie'] = cookieVal;

    // Use stream first to handle large files efficiently, 
    // we'll switch based on Content-Type for M3U8 resolution.
    const response = await proxyClient({
      method: 'get',
      url: targetUrl,
      headers: headers,
      responseType: 'stream',
      maxRedirects: 5
    });

    const contentType = (response.headers['content-type'] || '').toLowerCase();
    const isM3U8 = contentType.includes('mpegurl') || contentType.includes('m3u8') || targetUrl.toLowerCase().includes('.m3u8');

    res.status(response.status);
    res.setHeader('Content-Type', isM3U8 ? 'application/vnd.apple.mpegurl' : (response.headers['content-type'] || 'video/mp2t'));

    if (isM3U8) {
      // Collect the stream into a string for rewriting
      let playlistData = '';
      for await (const chunk of response.data) {
        playlistData += chunk.toString();
      }

      const lines = playlistData.split(/\r?\n/);
      const rewritten = lines.map(line => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        
        // Rewrite Logic
        if (trimmed.startsWith('#')) {
          return trimmed.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
            if (val.startsWith('http') || val.startsWith('/proxy')) return match;
            const abs = resolveUrl(val, targetUrl);
            let p = `/proxy?url=${encodeURIComponent(abs)}`;
            if (cookieVal) p += `&cookie=${encodeURIComponent(cookieVal)}`;
            return `${attr}="${p}"`;
          });
        }
        
        // URL line (segment or variant)
        const abs = resolveUrl(trimmed, targetUrl);
        let p = `/proxy?url=${encodeURIComponent(abs)}`;
        if (cookieVal) p += `&cookie=${encodeURIComponent(cookieVal)}`;
        return p;
      });
      res.send(rewritten.join('\n'));
    } else {
      // Media Segments: Direct pipe for performance
      response.data.pipe(res);
    }
  } catch (error) {
    console.error(`[Proxy Error] ${encodedUrl}:`, error.message);
    if (!res.headersSent) res.status(502).send(`Proxy Error: ${error.message}`);
  }
});

/**
 * SERVE FRONTEND (Production Build)
 */
app.use(express.static(path.join(__dirname, 'dist')));

// Serve React App for all unknown routes (Single Page Application)
app.get('(.*)', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n\x1b[32m🚀 SERVER VPS RUNNING AT http://localhost:${PORT}\x1b[0m`);
  console.log(`\x1b[36m- Serving Frontend: /dist`);
  console.log(`\x1b[36m- Active HLS Proxy: /proxy\x1b[0m\n`);
});
