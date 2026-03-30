const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = 3001;

app.use(cors());

// Dynamic headers to bypass CDN protections
const getHeadersForUrl = (url) => {
  let referer = 'https://www.vigloo.com/';
  let origin = 'https://www.vigloo.com';
  
  if (url.includes('velolo.tv')) {
    referer = 'https://m.velolo.tv/';
    origin = 'https://m.velolo.tv';
  } else if (url.includes('vividshort.com')) {
    referer = 'https://www.vividshort.com/';
    origin = 'https://www.vividshort.com';
  } else if (url.includes('stardust-tv.com')) {
    referer = 'https://stardust-tv.com/';
    origin = 'https://stardust-tv.com';
  } else if (url.includes('flickreels.net')) {
    referer = 'https://www.flickreels.net/';
    origin = 'https://www.flickreels.net';
  }

  return {
    'Referer': referer,
    'Origin': origin,
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Connection': 'keep-alive'
  };
};

app.get('/proxy', async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).send('URL missing');

  try {
    const cleanUrl = targetUrl.split('?')[0].toLowerCase();
    const isM3U8 = cleanUrl.endsWith('.m3u8');
    const isBinary = cleanUrl.endsWith('.ts') || cleanUrl.endsWith('.m4s') || cleanUrl.endsWith('.mp4') || cleanUrl.endsWith('.m4v') || cleanUrl.endsWith('.m4a');

    const headers = getHeadersForUrl(targetUrl);
    
    // Debug info
    console.log(`[Proxy] Requesting: ${targetUrl.substring(0, 50)}...`);

    const response = await axios({
      method: 'get',
      url: targetUrl,
      headers: headers,
      responseType: isM3U8 ? 'text' : 'stream',
      timeout: 15000,
      validateStatus: false
    });

    if (response.status === 403) {
      console.warn(`[Proxy] 403 Forbidden for: ${targetUrl}`);
    }

    res.status(response.status);

    if (isM3U8 && typeof response.data === 'string') {
      const baseUrl = targetUrl.substring(0, targetUrl.lastIndexOf('/') + 1);
      let content = response.data;

      // REWRITE MANIFEST: Use relative paths /proxy?url=
      // This is crucial to avoid Port/CORS issues between frontend and proxy backend
      
      // 1. REWRITE ABSOLUTE URLS FIRST
      content = content.replace(/https?:\/\/[^\s"']+/g, (url) => {
        return `/proxy?url=${encodeURIComponent(url)}`;
      });

      // 2. REWRITE RELATIVE LINES (Segments/M3U8)
      const lines = content.split('\n');
      const rewrittenLines = lines.map(line => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('http') || trimmed.startsWith('/proxy')) return line;
        
        let absoluteUrl = new URL(trimmed, baseUrl).href;
        return `/proxy?url=${encodeURIComponent(absoluteUrl)}`;
      });

      // 3. REWRITE RELATIVE TAG ATTRIBUTES (URI="", URL="")
      let finalContent = rewrittenLines.join('\n');
      finalContent = finalContent.replace(/(URI|URL)=["']([^"']+)["']/g, (match, attr, val) => {
        if (val.startsWith('http') || val.startsWith('/proxy')) return match;
        let absoluteUrl = new URL(val, baseUrl).href;
        return `${attr}="/proxy?url=${encodeURIComponent(absoluteUrl)}"`;
      });

      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      return res.send(finalContent);
    } else {
      // BINARY PASS-THROUGH
      res.setHeader('Content-Type', response.headers['content-type'] || 'video/mp2t');
      if (response.headers['content-range']) res.setHeader('Content-Range', response.headers['content-range']);
      if (response.headers['content-length']) res.setHeader('Content-Length', response.headers['content-length']);
      
      if (response.data.pipe) return response.data.pipe(res);
      return res.send(response.data);
    }
  } catch (error) {
    console.error(`[Proxy Error] ${error.message}`);
    res.status(500).send(error.message);
  }
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Professional HLS Proxy Server listening on http://127.0.0.1:${PORT}`);
});
