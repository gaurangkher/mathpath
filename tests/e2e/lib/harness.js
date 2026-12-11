/* Shared by the browser tests: a static file server for the app (or a built site) and Playwright, loaded on demand so the
   tests explain how to install it when it is missing. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

/* serves dir on a free port; never serves the research books or .git */
export async function serve(dir = ROOT) {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(dir, u === '/' ? 'index.html' : u);
    if (!f.startsWith(dir) || /[\\/](research|\.git|node_modules)[\\/]/.test(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  return { base: `http://localhost:${server.address().port}/`, close: () => server.close() };
}

export async function playwright() {
  try { return await import('playwright'); } catch (e) { console.error('Playwright is not installed: npm i --no-save playwright && npx playwright install chromium'); process.exit(2); }
}
