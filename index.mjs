/**
 * Universal AWS Lambda handler entry point.
 *
 * Each incoming event is inspected and dispatched to a specific
 * handler based on its shape.  All handler implementations live
 * under the `handlers/` directory.
 */
import { logDebug } from './logger.js';
import { dispatchTablePromise } from './dispatcher.js';
import { isHttpOrWebSocketEvent } from './eventShapes.js';
import handleDefault from './handlers/handleDefault.js';

/**
 * Main Lambda entry point used by AWS.
 *
 * Iterates over the dispatch table and invokes the first handler whose
 * `check` function matches the incoming event.  Non-object events, and
 * events no rule matches, go to the fallback handler.  HTTP-style events
 * (API Gateway REST/HTTP/WebSocket, ALB, function URLs) receive a 500
 * response if an error is thrown; other errors are rethrown so Lambda can
 * apply its retry and failure-destination behaviour.
 */
export async function handler(event, context) {
  logDebug('dispatcher', { requestId: context?.awsRequestId });
  try {
    if (typeof event === 'object' && event !== null) {
      const dispatchTable = await dispatchTablePromise;
      for (const { check, handler: h } of dispatchTable) {
        if (check(event)) {
          return await h(event, context);
        }
      }
    }
    return await handleDefault(event, context);
  } catch (err) {
    console.error('Error processing event', err);
    if (isHttpOrWebSocketEvent(event)) {
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Internal Server Error' }),
      };
    }
    throw err;
  }
}
