import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import zlib from 'node:zlib';
import express from 'express';
import { createApiRouter } from './server/app.ts';
import { securityHeadersMiddleware } from './server/security.ts';

const KNOWN_PUBLIC_ROUTES = new Set([
  '/',
  '/privacy-policy',
  '/terms',
  '/cookie-policy',
  '/refund-policy',
  '/contact',
  '/disclaimer',
]);

const COMPRESSIBLE_CONTENT_TYPE =
  /^(?:text\/|application\/(?:javascript|json|xml|rss\+xml|manifest\+json)|image\/svg\+xml)/i;

const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;
const distDir = path.resolve(process.cwd(), 'dist');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Enforce HTTPS in standalone production behind reverse proxies
app.use((req, res, next) => {
  if (isProduction) {
    const proto = req.headers['x-forwarded-proto'];
    const host = req.headers.host || '';
    const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
    if (proto === 'http' && !isLocal) {
      return res.redirect(301, `https://${host}${req.originalUrl}`);
    }
  }
  return next();
});

// Prevent staging/preview environments from being indexed by search engines
app.use((req, res, next) => {
  const host = (req.headers.host || '').toLowerCase();
  const isPreview =
    host.includes('.run.app') ||
    host.includes('.vercel.app') ||
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    process.env.VERCEL_ENV === 'preview';
  if (isPreview) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }
  return next();
});

// HTTP Security Headers
app.use(securityHeadersMiddleware(isProduction));

// Zero-dependency Brotli/Gzip response compression for text assets
function sendCompressed(
  req: express.Request,
  res: express.Response,
  payload: Buffer,
  contentType: string,
  statusCode: number
) {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Vary', 'Accept-Encoding');
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (payload.length >= 1024 && COMPRESSIBLE_CONTENT_TYPE.test(contentType)) {
    if (acceptEncoding.includes('br')) {
      const compressed = zlib.brotliCompressSync(payload, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
      });
      res.setHeader('Content-Encoding', 'br');
      return res.status(statusCode).send(compressed);
    }
    if (acceptEncoding.includes('gzip')) {
      const compressed = zlib.gzipSync(payload, { level: 6 });
      res.setHeader('Content-Encoding', 'gzip');
      return res.status(statusCode).send(compressed);
    }
  }
  return res.status(statusCode).send(payload);
}

// Mount API routes
app.use('/api', createApiRouter());

// Serve static assets with strong browser caching and Brotli/Gzip for JS/CSS/SVG
const MIME_BY_EXT: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

app.use('/assets', (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const safeRel = path.normalize(req.path).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.join(distDir, 'assets', safeRel);
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (mime && fullPath.startsWith(path.join(distDir, 'assets')) && fs.existsSync(fullPath)) {
    const stat = fs.statSync(fullPath);
    if (stat.isFile()) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      if (req.method === 'HEAD') {
        res.setHeader('Content-Type', mime);
        return res.status(200).end();
      }
      const data = fs.readFileSync(fullPath);
      return sendCompressed(req, res, data, mime, 200);
    }
  }
  return next();
});

app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    maxAge: '1y',
    immutable: true,
    etag: true,
  })
);

app.use(
  express.static(distDir, {
    maxAge: '1h',
    index: false,
    redirect: false,
  })
);

// Serve prerendered HTML per route with accurate HTTP status codes (200 / 404)
app.get('*', (req, res) => {
  const normalizedPath = req.path.replace(/\/+$/, '') || '/';
  const isKnown = KNOWN_PUBLIC_ROUTES.has(normalizedPath);

  let htmlPath: string;
  if (!isKnown) {
    const notFoundPath = path.join(distDir, '404.html');
    htmlPath = fs.existsSync(notFoundPath) ? notFoundPath : path.join(distDir, 'index.html');
  } else if (normalizedPath === '/') {
    htmlPath = path.join(distDir, 'index.html');
  } else {
    const routeHtmlPath = path.join(distDir, normalizedPath.slice(1), 'index.html');
    htmlPath = fs.existsSync(routeHtmlPath) ? routeHtmlPath : path.join(distDir, 'index.html');
  }

  if (!fs.existsSync(htmlPath)) {
    return res.status(503).send('Application build not found.');
  }

  const statusCode = isKnown ? 200 : 404;
  res.setHeader('Cache-Control', 'no-cache');
  const htmlBuffer = fs.readFileSync(htmlPath);
  return sendCompressed(req, res, htmlBuffer, 'text/html; charset=utf-8', statusCode);
});

// Generic error handler (never leaks stack traces or technical details to visitors)
app.use((_err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(500).json({ error: 'An unexpected error occurred. Please try again later.' });
});

app.listen(port, '0.0.0.0', () => {
  if (!isProduction) {
    console.log(`Server listening on http://localhost:${port}`);
  }
});
