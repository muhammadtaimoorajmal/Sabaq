import { config } from 'zod';

/**
 * Imported first by main.tsx, before any schema is created (Zod reads this as each schema is
 * built): validate without generating code at run time (`new Function`), so the strict Content
 * Security Policy, which forbids eval, holds without a single violation.
 */
config({ jitless: true });
