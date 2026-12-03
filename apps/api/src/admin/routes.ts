import {
  adminClassesQuerySchema,
  adminClassUpdateSchema,
  adminUsersQuerySchema,
  adminUserUpdateSchema,
} from '@sabaq/shared';
import { type RequestHandler, Router } from 'express';
import { authOf } from '../auth/middleware.js';
import { AppError } from '../lib/errors.js';
import { parseInput } from '../lib/validate.js';
import type { AdminService } from './service.js';

/**
 * The admin console (`/api/admin`). Every route needs a session of an admin who is not
 * suspended, checked on each request, so a removed admin loses access at once.
 */
export function adminRouter({
  service,
  authenticated,
}: {
  service: AdminService;
  authenticated: RequestHandler;
}): Router {
  const router = Router();
  router.use(authenticated);
  router.use(async (_req, res, next) => {
    if (!(await service.isAdmin(authOf(res).userId))) {
      throw new AppError('forbidden', 'Only admins can open the admin console.');
    }
    next();
  });

  router.get('/overview', async (_req, res) => {
    res.json(await service.overview());
  });
  router.get('/users', async (req, res) => {
    res.json(await service.users(parseInput(adminUsersQuerySchema, req.query)));
  });
  router.patch('/users/:userId', async (req, res) => {
    const update = parseInput(adminUserUpdateSchema, req.body);
    res.json(await service.updateUser(authOf(res).userId, String(req.params.userId), update));
  });
  router.get('/classes', async (req, res) => {
    res.json(await service.classes(parseInput(adminClassesQuerySchema, req.query)));
  });
  router.patch('/classes/:classId', async (req, res) => {
    const update = parseInput(adminClassUpdateSchema, req.body);
    res.json(await service.updateClass(authOf(res).userId, String(req.params.classId), update));
  });
  return router;
}
