import handleAlexa from './handlers/handleAlexa.js';
import handleLex from './handlers/handleLex.js';
import handleAppSync from './handlers/handleAppSync.js';
import handleIoTRule from './handlers/handleIoTRule.js';
import handleFirehose from './handlers/handleFirehose.js';
import handleConfigRule from './handlers/handleConfigRule.js';
import handleStepFunctions from './handlers/handleStepFunctions.js';
import handleS3Batch from './handlers/handleS3Batch.js';
import handleSecretsManagerRotation from './handlers/handleSecretsManagerRotation.js';
import handleCodePipeline from './handlers/handleCodePipeline.js';
import handleS3ObjectLambda from './handlers/handleS3ObjectLambda.js';
import handleWebSocket from './handlers/handleWebSocket.js';
import handleAuthorizerV1 from './handlers/handleAuthorizerV1.js';
import handleAuthorizerV2 from './handlers/handleAuthorizerV2.js';
import handleHttpV1 from './handlers/handleHttpV1.js';
import handleHttpV2 from './handlers/handleHttpV2.js';
import handleAlb from './handlers/handleAlb.js';
import handleEdge from './handlers/handleEdge.js';
import handleCloudWatchLogs from './handlers/handleCloudWatchLogs.js';
import handleCustomResource from './handlers/handleCustomResource.js';
import handleCognito from './handlers/handleCognito.js';
import handleSqs from './handlers/handleSqs.js';
import handleSns from './handlers/handleSns.js';
import handleS3 from './handlers/handleS3.js';
import handleDynamoDB from './handlers/handleDynamoDB.js';
import handleKinesis from './handlers/handleKinesis.js';
import handleSes from './handlers/handleSes.js';
import handleEventBridge from './handlers/handleEventBridge.js';
import handleEventBridgePipes from './handlers/handleEventBridgePipes.js';
import handleScheduled from './handlers/handleScheduled.js';
import handleKafka from './handlers/handleKafka.js';
import handleAmazonMq from './handlers/handleAmazonMq.js';
import handleDocumentDb from './handlers/handleDocumentDb.js';
import { isAlbEvent, isHttpV1Event, isHttpV2Event, isWebSocketEvent } from './eventShapes.js';

/**
 * Extracts the event source from the first record in the event.Records array.
 * Handles both 'eventSource' (lowercase, standard in most AWS events) and
 * 'EventSource' (uppercase, used by SNS).
 *
 * @param {Object} event - The AWS Lambda event object.
 * @returns {string|undefined} The event source string (e.g., 'aws:s3', 'aws:sns'), or undefined if not found.
 */
function getRecordsSource(event) {
  if (Array.isArray(event.Records) && event.Records.length > 0) {
    return event.Records[0]?.eventSource || event.Records[0]?.EventSource;
  }
  return undefined;
}

/** AppSync direct Lambda resolver event. `identity` is null for API-key auth. */
const isAppSyncEvent = e => Boolean(e?.info?.fieldName && e.info.parentTypeName && 'arguments' in e);

/**
 * Ordered dispatch rules evaluated by the main handler. Each rule provides a
 * `check` predicate to determine if an incoming event matches and the handler
 * function responsible for processing that event type. Rules are evaluated
 * sequentially until a match is found, and only for object (or array) events.
 * Keep more specific shapes before broader shapes so that a generic rule
 * cannot shadow a specialized handler.
 */
export default [
  { check: e => isAppSyncEvent(e) || (Array.isArray(e) && e.length > 0 && isAppSyncEvent(e[0])), handler: handleAppSync },
  { check: e => e.request?.type && e.context?.System, handler: handleAlexa },
  { check: e => e.bot && e.invocationSource && (e.userId || e.sessionId), handler: handleLex },
  { check: e => e.clientId && e.topic && e.payload, handler: handleIoTRule },
  { check: e => Array.isArray(e.records) && e.records[0]?.recordId, handler: handleFirehose },
  { check: e => e.invokingEvent && e.resultToken, handler: handleConfigRule },
  { check: e => e.taskToken || e.source === 'aws.states', handler: handleStepFunctions },
  { check: e => e.invocationSchemaVersion && e.job && Array.isArray(e.tasks), handler: handleS3Batch },
  { check: e => e.SecretId && e.ClientRequestToken && e.Step, handler: handleSecretsManagerRotation },
  { check: e => e['CodePipeline.job']?.id, handler: handleCodePipeline },
  {
    check: e => e.userRequest && (e.getObjectContext || e.headObjectContext || e.listObjectsContext || e.listObjectsV2Context),
    handler: handleS3ObjectLambda,
  },
  { check: isWebSocketEvent, handler: handleWebSocket },
  { check: e => (e.type === 'TOKEN' || e.type === 'REQUEST') && e.methodArn, handler: handleAuthorizerV1 },
  { check: e => e.version === '2.0' && e.type === 'REQUEST' && e.routeArn, handler: handleAuthorizerV2 },
  { check: isHttpV2Event, handler: handleHttpV2 },
  { check: isAlbEvent, handler: handleAlb },
  { check: isHttpV1Event, handler: handleHttpV1 },
  { check: e => e.Records?.[0]?.cf, handler: handleEdge },
  { check: e => e.awslogs?.data, handler: handleCloudWatchLogs },
  { check: e => e.RequestType && e.ResponseURL, handler: handleCustomResource },
  { check: e => e.triggerSource && e.userPoolId, handler: handleCognito },
  { check: e => getRecordsSource(e) === 'aws:sqs', handler: handleSqs },
  { check: e => getRecordsSource(e) === 'aws:sns', handler: handleSns },
  { check: e => getRecordsSource(e) === 'aws:s3', handler: handleS3 },
  { check: e => getRecordsSource(e) === 'aws:dynamodb', handler: handleDynamoDB },
  { check: e => getRecordsSource(e) === 'aws:kinesis', handler: handleKinesis },
  { check: e => getRecordsSource(e) === 'aws:ses', handler: handleSes },
  { check: e => e.eventSource === 'aws:kafka' || e.eventSource === 'SelfManagedKafka', handler: handleKafka },
  { check: e => e.eventSource === 'aws:mq' || e.eventSource === 'aws:rmq', handler: handleAmazonMq },
  { check: e => e.eventSource === 'aws:docdb', handler: handleDocumentDb },
  { check: e => e.source === 'aws.events', handler: handleScheduled },
  { check: e => e.source && e['detail-type'], handler: handleEventBridge },
  { check: e => Array.isArray(e), handler: handleEventBridgePipes },
];
