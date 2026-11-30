/**
 * Tests for the dispatch table loader ensuring invalid rules trigger errors.
 */
import config from '../dispatch-config.js';
import { loadDispatchTable } from '../dispatcher.js';

describe('loadDispatchTable', () => {
  test('throws for a rule without a handler function', async () => {
    config.push({ check: () => true, handler: './handlers/missing.js' });
    try {
      await expect(loadDispatchTable()).rejects.toThrow(`Invalid dispatch rule at index ${config.length - 1}`);
    } finally {
      config.pop();
    }
  });
});
