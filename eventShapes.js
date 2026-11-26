/**
 * Event-shape predicates shared by the dispatch table and the error handling
 * in `index.mjs`, so both agree on what counts as an HTTP-style event.
 */

/**
 * API Gateway WebSocket API event (no `version` field is sent). WebSocket
 * `$connect` authorizer events also carry a connection ID but have a
 * `methodArn`, and must reach the authorizer instead.
 */
export const isWebSocketEvent = e =>
  Boolean(e?.requestContext?.connectionId && e.requestContext.routeKey && !e.methodArn);

/** API Gateway HTTP API (payload v2.0) or Lambda function URL event. */
export const isHttpV2Event = e => Boolean(e?.version === '2.0' && e.requestContext?.http?.method);

/** Application Load Balancer target event. */
export const isAlbEvent = e => Boolean(e?.requestContext?.elb);

/** API Gateway REST API / HTTP API payload v1.0 event. */
export const isHttpV1Event = e => Boolean(e?.httpMethod);

/** Any event whose caller expects an HTTP-style `{ statusCode, body }` response. */
export const isHttpOrWebSocketEvent = e =>
  isWebSocketEvent(e) || isHttpV2Event(e) || isAlbEvent(e) || isHttpV1Event(e);
