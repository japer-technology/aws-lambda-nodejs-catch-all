import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle API Gateway custom authorizers (v1).
 *
 * Dispatch criteria: selected when `event.type` is `'TOKEN'` or `'REQUEST'`
 * and `event.methodArn` is present. REQUEST authorizer events also carry
 * `httpMethod`, so this rule must stay ahead of the HTTP v1 rule. WebSocket
 * `$connect` authorizer events use the same shape and are handled here too.
 *
 * Available event fields:
 *  - `type`: `'TOKEN'` or `'REQUEST'`.
 *  - `authorizationToken`: bearer token from the client (TOKEN only).
 *  - `headers`, `queryStringParameters`, `requestContext` (REQUEST only).
 *  - `methodArn`: ARN of the API method being called.
 * The Lambda `context` object provides metadata such as `awsRequestId`.
 *
 * This reference handler denies access until application-specific authorization
 * logic replaces it.
 *
 * See https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-use-lambda-authorizer.html
 */
export default async function handleAuthorizerV1(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'authorizerV1'));
  logDebug('handleAuthorizerV1', { methodArn: event.methodArn, requestId: context.awsRequestId });
  return {
    principalId: 'user',
    policyDocument: {
      Version: '2012-10-17',
      Statement: [{ Action: 'execute-api:Invoke', Effect: 'Deny', Resource: event.methodArn }],
    },
  };
}
