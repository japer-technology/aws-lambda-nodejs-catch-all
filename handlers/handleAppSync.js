import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle AWS AppSync direct Lambda resolver events, including batch invokes.
 *
 * Dispatch criteria: the event (or the first element of a batch array) has
 * `arguments` and `info.fieldName`/`info.parentTypeName`. `identity` is
 * not required because it is `null` for API-key authorization.
 *
 * Available event fields:
 *  - `arguments`: GraphQL arguments passed to the resolver.
 *  - `identity`: caller information, or `null` for API-key auth.
 *  - `source`: parent object for nested field resolvers.
 *  - `info.fieldName` and `info.parentTypeName`: field being resolved.
 * The Lambda `context` object provides runtime metadata.
 *
 * Batch invokes must return one result per event, in the same order.
 *
 * See https://docs.aws.amazon.com/appsync/latest/devguide/resolver-context-reference.html
 */
export default async function handleAppSync(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'appSync'));
  if (Array.isArray(event)) {
    logDebug('handleAppSync', { field: event[0]?.info?.fieldName, batchSize: event.length, requestId: context.awsRequestId });
    return event.map(() => null);
  }
  logDebug('handleAppSync', { field: event.info?.fieldName, requestId: context.awsRequestId });
  return null;
}
