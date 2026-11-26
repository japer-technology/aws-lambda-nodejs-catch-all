/**
 * Build a structured representation of the invocation data for debugging.
 *
 * Only data properties of `context` are copied, plus the value returned by
 * `getRemainingTimeInMillis()`. No other context function is ever called: the
 * Lambda runtime exposes completion callbacks (`succeed`, `fail`, `done`) on
 * the context, and invoking them would end the invocation prematurely.
 *
 * @param {object} event - Event payload provided to the Lambda.
 * @param {object} context - Lambda context object.
 * @param {string} handlerType - Identifier for the handler handling the event.
 * @returns {object} Normalized invocation information.
 */
export default function collectInvocation(event, context, handlerType) {
  const ctx = {};
  if (context) {
    for (const [key, value] of Object.entries(context)) {
      if (typeof value !== 'function') ctx[key] = value;
    }
    if (typeof context.getRemainingTimeInMillis === 'function') {
      try {
        ctx.remainingTimeInMillis = context.getRemainingTimeInMillis();
      } catch (err) {
        ctx.remainingTimeInMillis = err?.message ?? String(err);
      }
    }
  }
  return { event, context: ctx, handlerType };
}
