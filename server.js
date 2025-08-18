const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

// Iconify API configuration
const ICONIFY_API_BASE = 'https://api.iconify.design';
const DEFAULT_ICON_SIZE = 64;

/**
 * Make a GET request to the Iconify API
 * @param {string} path
 * @returns {Promise<any>}
 */
function makeIconifyRequest(path) {
  return new Promise((resolve, reject) => {
    const url = `${ICONIFY_API_BASE}${path}`;
    https.get(url, (response) => {
      let data = '';
      
      response.on('data', (chunk) => {
        data += chunk;
      });
      
      response.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch (error) {
          reject(new Error(`Failed to parse JSON: ${error.message}`));
        }
      });
    }).on('error', (error) => {
      reject(error);
    });
  });
}

/**
 * Helper to send a JSON response.
 * @param {http.ServerResponse} res
 * @param {number} statusCode
 * @param {any} data
 */
function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(body);
}

/**
 * Helper to serve a static file from the public directory.
 * Falls back to `index.html` for the root path.
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 */
function serveStatic(req, res) {
  // Normalize the pathname; default to index.html for "/".
  let pathname = req.url.split('?')[0];
  if (pathname === '/' || pathname === '') {
    pathname = '/index.html';
  }
  const filePath = path.join(__dirname, 'public', pathname);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Not found; return 404.
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
    } else {
      // Determine content type from extension.
      const ext = path.extname(filePath).toLowerCase();
      const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
      };
      const contentType = mimeTypes[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    }
  });
}

/**
 * Parse query parameters from a URL.
 * @param {string} url
 */
function parseQuery(url) {
  const query = {};
  const parts = url.split('?');
  if (parts.length > 1) {
    const pairs = parts[1].split('&');
    for (const pair of pairs) {
      const [key, value] = pair.split('=');
      query[decodeURIComponent(key)] = decodeURIComponent(value || '');
    }
  }
  return query;
}

// Create the HTTP server.
const server = http.createServer((req, res) => {
  const { url, method } = req;

  // Only GET requests are supported.
  if (method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    res.end('Method Not Allowed');
    return;
  }

  // API endpoint for icons search and retrieval.
  if (url.startsWith('/api/icons')) {
    // Remove query string for path matching.
    const pathWithoutQuery = url.split('?')[0];
    // If path is exactly /api/icons, handle search.
    if (pathWithoutQuery === '/api/icons') {
      const query = parseQuery(url);
      const q = query.q || '';
      const limit = Math.min(parseInt(query.limit, 10) || 64, 999);
      
      if (!q.trim()) {
        // If no search query, return popular icons from a default collection
        makeIconifyRequest(`/collection?prefix=lucide`)
          .then((data) => {
            const iconNames = data.uncategorized || [];
            const icons = iconNames.slice(0, limit).map(name => ({
              id: `lucide:${name}`,
              name: name.replace(/-/g, ' '),
              url: `${ICONIFY_API_BASE}/lucide/${name}.svg?height=${DEFAULT_ICON_SIZE}`
            }));
            
            sendJson(res, 200, { icons });
          })
          .catch((error) => {
            console.error('Iconify API error:', error);
            sendJson(res, 500, { error: 'Failed to fetch icons' });
          });
        return;
      }
      
      // Search for icons using Iconify search API
      makeIconifyRequest(`/search?query=${encodeURIComponent(q)}&limit=${limit}`)
        .then((data) => {
          const icons = (data.icons || []).map(iconName => {
            const [prefix, name] = iconName.split(':');
            return {
              id: iconName,
              name: name.replace(/-/g, ' '),
              url: `${ICONIFY_API_BASE}/${prefix}/${name}.svg?height=${DEFAULT_ICON_SIZE}`
            };
          });
          
          sendJson(res, 200, { icons });
        })
        .catch((error) => {
          console.error('Iconify API error:', error);
          sendJson(res, 500, { error: 'Failed to search icons' });
        });
      return;
    }
    
    // Handle individual icon requests /api/icons/<prefix:name>
    const parts = pathWithoutQuery.split('/');
    const iconId = parts[3]; // path: '', 'api', 'icons', '<prefix:name>'
    if (iconId && iconId.includes(':')) {
      const [prefix, name] = iconId.split(':');
      const iconData = {
        id: iconId,
        name: name.replace(/-/g, ' '),
        url: `${ICONIFY_API_BASE}/${prefix}/${name}.svg?height=${DEFAULT_ICON_SIZE}`
      };
      sendJson(res, 200, iconData);
      return;
    } else if (iconId) {
      sendJson(res, 400, { error: 'Invalid icon format. Use prefix:name format.' });
      return;
    }
  }

  // Otherwise, serve static content.
  serveStatic(req, res);
});

// Start listening on the port specified by the environment or default to 3000.
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Icon app listening on port ${PORT}`);
});