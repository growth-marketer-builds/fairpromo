// Serves the built demo at http://localhost:4173. Local only; nothing leaves your machine.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'site', 'build');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT ?? 4173);

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = join(siteDir, path === '/' ? 'index.html' : path);
  if (!file.startsWith(siteDir)) return res.writeHead(403).end();
  try {
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file));
  } catch {
    res.writeHead(404).end('Not found. Run npm run build first.');
  }
});
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`Port ${port} is already in use. Try another one, for example: PORT=${port + 1} npm run demo`);
  else console.error(`Could not start the demo: ${err.message}`);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => console.log(`FairPromo demo at http://localhost:${port}`));
