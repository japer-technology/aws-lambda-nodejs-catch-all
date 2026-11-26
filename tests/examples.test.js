/**
 * Routes every payload in `examples/` through the dispatch table and checks
 * the first matching rule. The examples follow the event shapes published in
 * the AWS documentation, so this guards against checks written for invented
 * shapes. New example files must be added to `expected`.
 */
import fs from 'node:fs';
import path from 'node:path';
import config from '../dispatch-config.js';

const examplesDir = path.join(import.meta.dirname, '..', 'examples');

const expected = {
  'activemq.json': 'handleAmazonMq',
  'alb.json': 'handleAlb',
  'alexa.json': 'handleAlexa',
  'appsync.json': 'handleAppSync',
  'authorizer-v1.json': 'handleAuthorizerV1',
  'authorizer-v1-request.json': 'handleAuthorizerV1',
  'authorizer-websocket.json': 'handleAuthorizerV1',
  'authorizer-v2.json': 'handleAuthorizerV2',
  'cloudwatch-logs.json': 'handleCloudWatchLogs',
  'codepipeline.json': 'handleCodePipeline',
  'cognito.json': 'handleCognito',
  'config-rule.json': 'handleConfigRule',
  'custom-resource.json': 'handleCustomResource',
  'documentdb.json': 'handleDocumentDb',
  'dynamodb.json': 'handleDynamoDB',
  'edge.json': 'handleEdge',
  'eventbridge.json': 'handleEventBridge',
  'eventbridge-pipes.json': 'handleEventBridgePipes',
  'firehose.json': 'handleFirehose',
  'http-v1.json': 'handleHttpV1',
  'http-v2.json': 'handleHttpV2',
  'iot.json': 'handleIoTRule',
  'kafka.json': 'handleKafka',
  'kinesis.json': 'handleKinesis',
  'lex.json': 'handleLex',
  'lex-v2.json': 'handleLex',
  'rabbitmq.json': 'handleAmazonMq',
  's3.json': 'handleS3',
  's3-batch.json': 'handleS3Batch',
  's3-object-lambda.json': 'handleS3ObjectLambda',
  'scheduled.json': 'handleScheduled',
  'secrets-manager-rotation.json': 'handleSecretsManagerRotation',
  'ses.json': 'handleSes',
  'sns.json': 'handleSns',
  'sqs.json': 'handleSqs',
  'step-functions.json': 'handleStepFunctions',
  'websocket.json': 'handleWebSocket',
};

describe('example events', () => {
  test('every example file has an expected handler', () => {
    const files = fs.readdirSync(examplesDir).filter(f => f.endsWith('.json')).sort();
    expect(files).toEqual(Object.keys(expected).sort());
  });

  test.each(Object.entries(expected))('%s routes to %s', (file, handlerName) => {
    const event = JSON.parse(fs.readFileSync(path.join(examplesDir, file), 'utf8'));
    const rule = config.find(({ check }) => check(event));
    expect(rule?.handler.name).toBe(handlerName);
  });
});
