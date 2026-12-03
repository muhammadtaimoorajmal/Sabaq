import { type RequestHandler, Router } from 'express';
import { authOf } from '../auth/middleware.js';
import type { CalendarService } from './service.js';

/** Turning the calendar address on, replacing it and turning it off (`/api/account/calendar`). */
export function calendarAccountRouter({
  service,
  authenticated,
}: {
  service: CalendarService;
  authenticated: RequestHandler;
}): Router {
  const router = Router();
  router.use(authenticated);
  router.get('/', async (_req, res) => {
    res.json(await service.address(authOf(res).userId));
  });
  router.post('/', async (_req, res) => {
    res.json(await service.renew(authOf(res).userId));
  });
  router.delete('/', async (_req, res) => {
    await service.turnOff(authOf(res).userId);
    res.status(204).end();
  });
  return router;
}

/**
 * The feed itself (`/api/calendar/:token.ics`). Calendar apps fetch it without signing in, so
 * the secret token in the address is the only key; it never appears in logs.
 */
export function calendarFeedRouter({ service }: { service: CalendarService }): Router {
  const router = Router();
  router.get('/:file', async (req, res) => {
    const token = String(req.params.file).replace(/\.ics$/, '');
    const body = await service.feed(token);
    res
      .type('text/calendar; charset=utf-8')
      .set('Content-Disposition', 'inline; filename="sabaq.ics"')
      .set('Cache-Control', 'private, max-age=900')
      .send(body);
  });
  return router;
}
