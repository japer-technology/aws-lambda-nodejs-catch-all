import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

const RESPONSE_TIMEOUT_MS = 10_000;
const SUPPORTED_REQUEST_TYPES = new Set(['Create', 'Update', 'Delete']);

/**
 * Handle CloudFormation custom resources.
 *
 * Dispatch criteria: invoked when `event.RequestType` and
 * `event.ResponseURL` are present.
 *
 * Available event fields:
 *  - `RequestType`, `ServiceToken` and `ResponseURL` identify the request.
 *  - `ResourceProperties`: user-defined properties for the resource.
 * The Lambda `context` object is provided for request metadata.
 *
 * CloudFormation waits (up to an hour) for a response on `ResponseURL`, so
 * any failure in `processRequest` is reported as `FAILED` rather than left
 * unanswered. If the response itself cannot be delivered the handler throws.
 *
 * See https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/crpg-ref-requests.html
 */
export default async function handleCustomResource(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'customResource'));
  logDebug('handleCustomResource', { requestType: event.RequestType, requestId: context.awsRequestId });

  if (!event.ResponseURL) {
    throw new Error('Missing ResponseURL');
  }

  let response;
  try {
    const result = await processRequest(event);
    response = {
      Status: 'SUCCESS',
      PhysicalResourceId: result?.PhysicalResourceId || event.PhysicalResourceId || context.awsRequestId,
      Data: result?.Data,
    };
  } catch (err) {
    console.error('Custom resource request failed', err);
    response = {
      Status: 'FAILED',
      Reason: `${err?.message ?? err} (see CloudWatch log stream ${context.logStreamName ?? 'unknown'})`,
      // Keep the existing ID: a changed ID on a failed Update would make
      // CloudFormation treat the failure as a resource replacement.
      PhysicalResourceId: event.PhysicalResourceId || context.awsRequestId,
    };
  }

  await sendResponse(event, response);
}

/**
 * Application-specific resource logic. Replace with real Create/Update/Delete
 * behaviour; return `{ PhysicalResourceId?, Data? }` or throw to report FAILED.
 */
async function processRequest(event) {
  if (!SUPPORTED_REQUEST_TYPES.has(event.RequestType)) {
    throw new Error(`Unsupported RequestType: ${event.RequestType}`);
  }
  return {};
}

async function sendResponse(event, response) {
  const body = JSON.stringify({
    ...response,
    StackId: event.StackId,
    RequestId: event.RequestId,
    LogicalResourceId: event.LogicalResourceId,
  });

  const res = await fetch(event.ResponseURL, {
    method: 'PUT',
    // The pre-signed S3 URL expects an empty content type.
    headers: { 'Content-Type': '' },
    body,
    signal: AbortSignal.timeout(RESPONSE_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`Failed to send custom resource response: HTTP ${res.status}`);
  }
}
