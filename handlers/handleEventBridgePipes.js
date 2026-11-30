import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle Amazon EventBridge Pipes targets.
 *
 * Dispatch criteria: the event is a JSON array. Pipes delivers batches as a
 * bare array of source records; this rule is evaluated after AppSync batch
 * invokes, the only other array-shaped event this dispatcher recognizes.
 *
 * Available event fields: each element is a record from the pipe source
 * (e.g. SQS, Kinesis, DynamoDB Streams), after any filtering, enrichment or
 * input transformation.
 *
 * Returns an empty `batchItemFailures` list so the whole batch is treated as
 * processed. Report failed records by their source identifier to retry them.
 *
 * See https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-pipes-batching-concurrency.html
 */
export default async function handleEventBridgePipes(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'eventBridgePipes'));
  logDebug('handleEventBridgePipes', { records: event.length, requestId: context.awsRequestId });
  return { batchItemFailures: [] };
}
