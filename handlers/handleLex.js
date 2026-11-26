import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle Amazon Lex V1 and V2 bot invocations.
 *
 * Dispatch criteria: `event.bot` and `event.invocationSource` exist together
 * with `event.userId` (Lex V1) or `event.sessionId` (Lex V2).
 *
 * Available event fields:
 *  - `bot.name`, `alias` and `version` identify the bot.
 *  - `inputTranscript`: raw text from the user.
 *  - `invocationSource`: reason for invocation.
 *  - V1: `userId`, `currentIntent.name` and `slots`.
 *  - V2: `sessionId`, `sessionState.intent` and `interpretations`.
 * The Lambda `context` object is available for invocation metadata.
 *
 * Lex V2 requires a different response shape from V1, so the handler returns
 * the format matching the incoming event.
 *
 * See https://docs.aws.amazon.com/lexv2/latest/dg/lambda-input-format.html
 * and https://docs.aws.amazon.com/lex/latest/dg/lambda-input-response-format.html
 */
export default async function handleLex(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'lex'));
  const message = { contentType: 'PlainText', content: 'Hello from Lex!' };

  if (event.sessionId && event.sessionState) {
    logDebug('handleLex', { intent: event.sessionState.intent?.name, requestId: context.awsRequestId });
    return {
      sessionState: {
        sessionAttributes: event.sessionState.sessionAttributes ?? {},
        dialogAction: { type: 'Close' },
        intent: { ...event.sessionState.intent, state: 'Fulfilled' },
      },
      messages: [message],
    };
  }

  logDebug('handleLex', { intent: event.currentIntent?.name, requestId: context.awsRequestId });
  return {
    sessionAttributes: {},
    dialogAction: {
      type: 'Close',
      fulfillmentState: 'Fulfilled',
      message,
    },
  };
}
