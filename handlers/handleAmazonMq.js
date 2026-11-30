import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle Amazon MQ event source mappings for ActiveMQ and RabbitMQ.
 *
 * Dispatch criteria: `event.eventSource` is `'aws:mq'` (ActiveMQ) or
 * `'aws:rmq'` (RabbitMQ).
 *
 * Available event fields:
 *  - ActiveMQ: `messages[]` with `messageID`, `destination` and base64 `data`.
 *  - RabbitMQ: `rmqMessagesByQueue` mapping `queue::vhost` to message arrays.
 *
 * See https://docs.aws.amazon.com/lambda/latest/dg/with-mq.html
 */
export default async function handleAmazonMq(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'amazonMq'));
  const processed = event.eventSource === 'aws:rmq'
    ? Object.values(event.rmqMessagesByQueue ?? {}).reduce(
      (count, messages) => count + (Array.isArray(messages) ? messages.length : 0),
      0,
    )
    : (Array.isArray(event.messages) ? event.messages.length : 0);
  logDebug('handleAmazonMq', { processed, requestId: context.awsRequestId });
  return { processed };
}
