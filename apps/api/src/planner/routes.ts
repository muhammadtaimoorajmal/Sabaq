import {
  createStudySlotInputSchema,
  plannerQuerySchema,
  updateStudySlotInputSchema,
} from '@sabaq/shared';
import { type RequestHandler, Router } from 'express';
import { authOf } from '../auth/middleware.js';
import { parseInput } from '../lib/validate.js';
import type { PlannerService } from './service.js';

/** The study planner (`/api/planner/slots`). */
export function plannerRouter({
  service,
  authenticated,
}: {
  service: PlannerService;
  authenticated: RequestHandler;
}): Router {
  const router = Router();
  router.use(authenticated);

  router.get('/slots', async (req, res) => {
    res.json(await service.list(authOf(res).userId, parseInput(plannerQuerySchema, req.query)));
  });

  router.post('/slots', async (req, res) => {
    res
      .status(201)
      .json(
        await service.create(authOf(res).userId, parseInput(createStudySlotInputSchema, req.body)),
      );
  });

  router.patch('/slots/:slotId', async (req, res) => {
    res.json(
      await service.update(
        authOf(res).userId,
        req.params.slotId as string,
        parseInput(updateStudySlotInputSchema, req.body),
      ),
    );
  });

  router.delete('/slots/:slotId', async (req, res) => {
    await service.remove(authOf(res).userId, req.params.slotId as string);
    res.status(204).end();
  });

  return router;
}
