import { searchQuerySchema } from '@sabaq/shared';
import { type RequestHandler, Router } from 'express';
import { authOf } from '../auth/middleware.js';
import { parseInput } from '../lib/validate.js';
import type { SearchService } from './service.js';

/** Search across the person's classes (`/api/search`). */
export function searchRouter({
  service,
  authenticated,
}: {
  service: SearchService;
  authenticated: RequestHandler;
}): Router {
  const router = Router();
  router.get('/', authenticated, async (req, res) => {
    const { q } = parseInput(searchQuerySchema, req.query);
    res.json(await service.search(authOf(res).userId, q));
  });
  return router;
}
