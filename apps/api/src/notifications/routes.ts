import { markNotificationsReadInputSchema, notificationFeedQuerySchema } from '@sabaq/shared';
import { type RequestHandler, Router } from 'express';
import { authOf } from '../auth/middleware.js';
import { parseInput } from '../lib/validate.js';
import type { NotificationService } from './service.js';

/** The notification center (`/api/notifications`). */
export function notificationsRouter({
  service,
  authenticated,
}: {
  service: NotificationService;
  authenticated: RequestHandler;
}): Router {
  const router = Router();
  router.use(authenticated);
  router.get('/', async (req, res) => {
    res.json(
      await service.feed(authOf(res).userId, parseInput(notificationFeedQuerySchema, req.query)),
    );
  });
  router.get('/unread', async (_req, res) => {
    res.json(await service.unread(authOf(res).userId));
  });
  router.post('/read', async (req, res) => {
    res.json(
      await service.markRead(
        authOf(res).userId,
        parseInput(markNotificationsReadInputSchema, req.body ?? {}),
      ),
    );
  });
  return router;
}
