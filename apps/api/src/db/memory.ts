import { mkdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/** Where local development keeps its throwaway database: one folder, reused on every start. */
export const LOCAL_DATABASE_FOLDER = path.join(os.tmpdir(), 'sabaq-local-database');

/**
 * Empties a folder for a new database, or returns `undefined` when it cannot (another server
 * still has its files open, which Windows does not allow to delete).
 */
async function freshFolder(folder: string): Promise<string | undefined> {
  try {
    await rm(folder, { recursive: true, force: true });
    await mkdir(folder, { recursive: true });
    return folder;
  } catch {
    return undefined;
  }
}

/**
 * A throwaway MongoDB server that runs on this machine, used by tests and by local development
 * when no MONGODB_URI is configured. Its data disappears when it stops.
 * The MongoDB binary is downloaded once, on first use, and cached.
 *
 * Tests get a new folder each, removed when they stop. Local development passes `folder`: the
 * same folder is emptied and reused on every start, because a development server is often
 * stopped without warning (a reload after a code change, closing the terminal) and would
 * otherwise leave about 200 MB behind each time.
 */
export async function startMemoryDatabase({ folder }: { folder?: string } = {}): Promise<{
  uri: string;
  stop: () => Promise<void>;
}> {
  const { MongoMemoryServer } = await import('mongodb-memory-server-core');
  const dbPath = folder ? await freshFolder(folder) : undefined;
  const server = await MongoMemoryServer.create(dbPath ? { instance: { dbPath } } : {});
  return {
    uri: server.getUri(),
    stop: async () => {
      await server.stop({ doCleanup: true, force: dbPath !== undefined });
    },
  };
}
