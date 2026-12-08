import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { environment } from './environments/environment';
import { CategoryTreeNode } from './app/core/interfaces/categories.interface';
import { findCategoryBySlug, resolveCategoryRoute } from './app/utils/category';
import { generateCategorySlug } from './app/utils/slug';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine({
  allowedHosts: [
    'tene.ge',
    '*.tene.ge',
    'localhost',
    'xmmg4wia7c.eu-central-1.awsapprunner.com',
    '*.cloudfront.net',
  ],
});

app.get(/\.php$/, (req, res) => {
  res.status(410).send('Gone');
});

/**
 * Serve sitemap and robots.txt with short cache
 */
app.use('/sitemap.xml', express.static(join(browserDistFolder, 'sitemap.xml'), { maxAge: '1h' }));
app.use('/robots.txt', express.static(join(browserDistFolder, 'robots.txt'), { maxAge: '1h' }));

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

const CATEGORY_TREE_TTL_MS = 5 * 60 * 1000;
let categoryTreeCache: { tree: CategoryTreeNode[]; expiresAt: number } | null = null;

async function getCategoryTree(): Promise<CategoryTreeNode[]> {
  if (categoryTreeCache && categoryTreeCache.expiresAt > Date.now()) {
    return categoryTreeCache.tree;
  }
  const res = await fetch(`${environment.apiUrl}/categories/tree`);
  if (!res.ok) throw new Error(`categories/tree responded ${res.status}`);
  const body = (await res.json()) as { categories: CategoryTreeNode[] };
  categoryTreeCache = { tree: body.categories ?? [], expiresAt: Date.now() + CATEGORY_TREE_TTL_MS };
  return categoryTreeCache.tree;
}

function resolveSlug(tree: CategoryTreeNode[], raw: string): string | null {
  if (findCategoryBySlug(tree, raw)) return raw;
  const latin = generateCategorySlug(raw);
  return latin && findCategoryBySlug(tree, latin) ? latin : null;
}

function redirectTarget(query: URLSearchParams, slug: string): string {
  const qs = query.toString();
  return `/${encodeURIComponent(slug)}${qs ? `?${qs}` : ''}`;
}

app.get(/^\/(search|category\/[^/]+|[^/.]+)\/?$/, async (req, res, next) => {
  try {
    const url = new URL(req.originalUrl, 'http://localhost');
    const query = url.searchParams;
    const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);

    if (segments.length === 1 && segments[0] === 'search') {
      if (!query.has('parent_category_id') && !query.has('child_category_id')) return next();
      const tree = await getCategoryTree();
      const target = resolveCategoryRoute(
        tree,
        query.get('parent_category_id'),
        query.get('child_category_id'),
      );
      if (!target) return next();
      query.delete('parent_category_id');
      query.delete('child_category_id');
      if (target.childIds) query.set('child_category_id', target.childIds);
      return res.redirect(301, redirectTarget(query, target.slug));
    }

    if (segments.length === 2 && segments[0] === 'category') {
      const tree = await getCategoryTree();
      const slug = resolveSlug(tree, segments[1]) ?? generateCategorySlug(segments[1]);
      return res.redirect(301, redirectTarget(query, slug || '404'));
    }

    if (segments.length === 1 && !/^[a-z0-9-]+$/.test(segments[0])) {
      const tree = await getCategoryTree();
      const slug = resolveSlug(tree, segments[0]);
      if (slug && slug !== segments[0]) {
        return res.redirect(301, redirectTarget(query, slug));
      }
    }

    next();
  } catch {
    next();
  }
});

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  if (req.path.startsWith('/admin')) {
    res.setHeader('Cache-Control', 'private, no-store');
  } else {
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  }

  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/**
 * Start the server if this module is the main entry point.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url)) {
  const port = Number(process.env['PORT']) || 4000;
  app.listen(port, '0.0.0.0', (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://0.0.0.0:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
