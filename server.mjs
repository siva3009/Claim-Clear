// Runs the finished site with its server on your own computer, the way Vercel does online.
// npm run build && DATABASE_URL=postgres://... npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import data from './api/data.js';
import ai from './api/ai.js';

const API = { '/api/data': data, '/api/ai': ai }, PORT = process.env.PORT || 3000, ROOT = new URL('./dist', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), api = API[url.pathname];
  if (!api) { const f = normalize(url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)); try { const b = await readFile(join(ROOT, f)); res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }).end(b); } catch { res.writeHead(404).end('Not found'); } return; }
  const parts = []; for await (const x of req) parts.push(x); const raw = Buffer.concat(parts);
  req.query = Object.fromEntries(url.searchParams); try { req.body = req.headers['content-type'] === 'application/octet-stream' ? raw : raw.length ? JSON.parse(raw) : undefined; } catch { req.body = undefined; }
  res.status = s => (res.statusCode = s, res); res.json = o => res.setHeader('Content-Type', 'application/json').end(JSON.stringify(o));
  await api(req, res);
}).listen(PORT, () => console.log(`ClaimClear is running at http://localhost:${PORT}`));
