/**
 * Validate and expose the dispatch table used by the universal Lambda
 * dispatcher. Handlers are imported directly by `dispatch-config.js`.
 */
import config from './dispatch-config.js';

/**
 * Validate the dispatch configuration.
 *
 * @returns {Promise<Array<{check: Function, handler: Function}>>} The dispatch
 * table, preserving the order defined in the configuration file.
 */
export async function loadDispatchTable() {
  return config.map(({ check, handler }, index) => {
    if (typeof check !== 'function' || typeof handler !== 'function') {
      throw new Error(`Invalid dispatch rule at index ${index}: check and handler must be functions`);
    }
    return { check, handler };
  });
}

/**
 * Promise that resolves to the dispatch table. Loading is initiated on module
 * import so the table is available by the time the Lambda handler runs.
 */
export const dispatchTablePromise = loadDispatchTable();
