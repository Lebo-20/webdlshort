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
    const isM3U8 = targetUrl.toLowerCase().includes('.m3u8');
    const headers = getHeadersForRequest(targetUrl);
    if (cookieVal) headers['Cookie'] = cookieVal;

    const response = await proxyClient({
      method: 'get',
      url: targetUrl,
      headers: headers,
      responseType: isM3U8 ? 'text' : 'stream',
      maxRedirects: 5
    });

    res.status(response.status);
    const contentType = response.headers['content-type'] || (isM3U8 ? 'application/vnd.apple.mpegurl' : 'video/mp2t');
    res.setHeader('Content-Type', contentType);

    if (isM3U8) {
      const lines = response.data.split(/\r?\n/);
      const rewritten = lines.map(line => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        if (trimmed.startsWith('#')) {
          return trimmed.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
            const abs = resolveUrl(val, targetUrl);
            let p = `/proxy?url=${encodeURIComponent(abs)}`;
            if (cookieVal) p += `&cookie=${encodeURIComponent(cookieVal)}`;
            return `${attr}="${p}"`;
          });
        }
        const abs = resolveUrl(trimmed, targetUrl);
        let p = `/proxy?url=${encodeURIComponent(abs)}`;
        if (cookieVal) p += `&cookie=${encodeURIComponent(cookieVal)}`;
        return p;
      });
      res.send(rewritten.join('\n'));
    } else {
      response.data.pipe(res);
    }
  } catch (error) {
    if (!res.headersSent) res.status(500).send(error.message);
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
