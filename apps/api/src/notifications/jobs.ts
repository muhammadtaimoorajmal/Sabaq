import type { Logger } from 'pino';
import type { NotificationService } from './service.js';

/** How often e-mail digests are sent. */
export const DIGEST_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Sends e-mail digests every hour while the server runs. Returns a function that stops the
 * schedule, for a clean shutdown.
 */
export function startDigestJob({
  service,
  logger,
  intervalMs = DIGEST_INTERVAL_MS,
}: {
  service: Pick<NotificationService, 'sendEmailDigests'>;
  logger: Pick<Logger, 'info' | 'error'>;
  intervalMs?: number;
}): () => void {
  const run = async () => {
    try {
      const sent = await service.sendEmailDigests();
      if (sent > 0) logger.info({ sent }, 'Sent notification digests');
    } catch (error) {
      logger.error({ err: error }, 'Notification digests failed');
    }
  };
  const timer = setInterval(() => void run(), intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
