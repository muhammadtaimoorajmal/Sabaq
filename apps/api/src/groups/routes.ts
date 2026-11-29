import {
  createStudyGroupInputSchema,
  decideJoinRequestInputSchema,
  joinStudyGroupInputSchema,
  updateStudyGroupInputSchema,
} from '@sabaq/shared';
import { type RequestHandler, Router } from 'express';
import { authOf } from '../auth/middleware.js';
import { parseInput } from '../lib/validate.js';
import type { GroupService } from './service.js';

/** A class's study groups (`/api/classes/:classId/groups`). */
export function classGroupsRouter({
  service,
  authenticated,
}: {
  service: GroupService;
  authenticated: RequestHandler;
}): Router {
  const router = Router({ mergeParams: true });
  router.use(authenticated);
  router.get('/', async (req, res) => {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
    res.json(
      await service.list(
        authOf(res).userId,
        (req.params as Record<string, string>).classId as string,
        { courseId },
      ),
    );
  });
  router.post('/', async (req, res) => {
    res
      .status(201)
      .json(
        await service.create(
          authOf(res).userId,
          (req.params as Record<string, string>).classId as string,
          parseInput(createStudyGroupInputSchema, req.body),
        ),
      );
  });
  return router;
}

/** One study group (`/api/groups`). */
export function groupsRouter({
  service,
  authenticated,
}: {
  service: GroupService;
  authenticated: RequestHandler;
}): Router {
  const router = Router();
  router.use(authenticated);
  const id = (params: Record<string, unknown>) => params.groupId as string;

  router.get('/mine', async (_req, res) => {
    res.json(await service.mine(authOf(res).userId));
  });
  router.get('/:groupId', async (req, res) => {
    res.json(await service.get(authOf(res).userId, id(req.params)));
  });
  router.patch('/:groupId', async (req, res) => {
    res.json(
      await service.update(
        authOf(res).userId,
        id(req.params),
        parseInput(updateStudyGroupInputSchema, req.body),
      ),
    );
  });
  router.delete('/:groupId', async (req, res) => {
    await service.remove(authOf(res).userId, id(req.params));
    res.status(204).end();
  });
  router.post('/:groupId/join', async (req, res) => {
    res.json(
      await service.join(
        authOf(res).userId,
        id(req.params),
        parseInput(joinStudyGroupInputSchema, req.body ?? {}),
      ),
    );
  });
  router.delete('/:groupId/join', async (req, res) => {
    res.json(await service.cancelRequest(authOf(res).userId, id(req.params)));
  });
  router.post('/:groupId/requests/:requestId', async (req, res) => {
    res.json(
      await service.decide(
        authOf(res).userId,
        id(req.params),
        req.params.requestId as string,
        parseInput(decideJoinRequestInputSchema, req.body),
      ),
    );
  });
  router.delete('/:groupId/membership', async (req, res) => {
    await service.leave(authOf(res).userId, id(req.params));
    res.status(204).end();
  });
  router.delete('/:groupId/members/:memberId', async (req, res) => {
    res.json(
      await service.removeMember(authOf(res).userId, id(req.params), req.params.memberId as string),
    );
  });
  return router;
}
