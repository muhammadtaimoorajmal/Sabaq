import { describe, expect, it } from 'vitest';
import { config } from 'zod';
import './validation-setup';

describe('validation set-up', () => {
  it('validates without generating code, so the Content Security Policy needs no eval', () => {
    expect(config().jitless).toBe(true);
  });
});
