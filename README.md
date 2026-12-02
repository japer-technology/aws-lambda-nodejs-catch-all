# aws-lambda-nodejs-catch-all

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT) ![AI](https://img.shields.io/badge/Assisted-Development-2b2bff?logo=openai&logoColor=white) 

This project provides a universal AWS Lambda entry point implemented in Node.js.
It captures the complete event and invocation context, then routes recognized
AWS event shapes to source-specific reference handlers. Unknown event shapes
still reach the fallback handler, so no invocation source is excluded.

## Installation

Clone the repository and install the development dependencies used for
testing and linting:

```bash
npm install
```

This project supports **Node.js 22 or later**. Deployments should use the current
AWS Lambda **Node.js 24** runtime.


## TypeScript

Type declaration files are included for all handlers and are maintained beside
their JavaScript modules. Run `npm run typecheck` to validate them.

## Deployment

Zip the contents of the repository and upload them using the AWS CLI:

```bash
zip -r function.zip index.mjs dispatcher.js dispatch-config.js eventShapes.js logger.js collectInvocation.js handlers/
aws lambda create-function \
  --function-name universal-handler \
  --runtime nodejs24.x \
  --handler index.handler \
  --zip-file fileb://function.zip \
  --role <role-arn>
```

To update an existing function:

```bash
zip -r function.zip index.mjs dispatcher.js dispatch-config.js eventShapes.js logger.js collectInvocation.js handlers/
aws lambda update-function-code \
  --function-name universal-handler \
  --zip-file fileb://function.zip
```

## Supported Event Sources

The handler recognizes and dispatches events from:

- Alexa Skills Kit
- Amazon Lex bots (V1 and V2)
- AWS AppSync (GraphQL resolvers, including batch invokes)
- IoT Rules
- Kinesis Firehose data transformation
- AWS Config rules
- Step Functions tasks
- Amazon S3 Batch Operations
- AWS Secrets Manager rotation
- AWS CodePipeline invoke actions
- Amazon S3 Object Lambda
- WebSocket APIs
- API Gateway authorizers (REST TOKEN/REQUEST and HTTP API)
- API Gateway HTTP APIs (v1 and v2)
- Application Load Balancers
- Lambda@Edge
- CloudWatch Logs subscriptions
- CloudFormation custom resources
- Cognito triggers
- SQS, SNS, S3, DynamoDB Streams, Kinesis Streams, SES
- Amazon MSK and self-managed Apache Kafka
- Amazon MQ (ActiveMQ and RabbitMQ)
- Amazon DocumentDB change streams
- EventBridge / CloudWatch Events
- Scheduled events
- Amazon EventBridge Pipes (array batches)
- Fallback for other events, including non-object payloads

## Custom Dispatch Configuration

Handlers and event checks are listed in `dispatch-config.js`. Each entry
contains a `check` function that inspects the incoming event and the imported
`handler` function. `dispatcher.js` validates the table during initialization.
Checks only run for object or array events; anything else goes to the fallback.

To add your own event type:

1. Create a new module under `handlers/` exporting a default async function.
2. Import it in `dispatch-config.js` and add an entry with your detection logic.

Example:

```js
// dispatch-config.js
import handleMyEvent from './handlers/handleMyEvent.js';

export default [
  // existing entries...
  { check: e => e.myField === 'custom', handler: handleMyEvent },
];
```

HTTP-style shape checks live in `eventShapes.js` and are shared with
`index.mjs`, which returns a 500 response instead of rethrowing when a
handler fails for API Gateway (REST, HTTP or WebSocket), ALB or function URL
events.

### Example Event Payloads

HTTP API v1 request:

```json
{
  "httpMethod": "GET",
  "path": "/hello"
}
```

S3 event:

```json
{
  "Records": [
    {
      "eventSource": "aws:s3",
      "s3": {
        "bucket": { "name": "my-bucket" },
        "object": { "key": "file.txt" }
      }
    }
  ]
}
```

EventBridge event:

```json
{
  "source": "my.app",
  "detail-type": "example",
  "detail": {"key": "value"}
}
```

## Extending Handlers

Handler modules live in the `handlers/` folder and export a single async
function. A minimal handler looks like:

```js
export default async function handleSomething(event, context) {
  // your logic here
}
```

When a Lambda invocation occurs, [`index.mjs`](index.mjs) obtains the dispatch
table and executes the first handler whose `check` function matches the event:

```js
const dispatchTable = await dispatchTablePromise;
for (const { check, handler: h } of dispatchTable) {
  if (check(event)) {
    return await h(event, context);
  }
}
```

If no entry matches, `handleDefault.js` captures the invocation and is called.
Dispatch is first-match-wins, so keep specialized checks before broader checks.

### Adding a new handler

1. Create a new file in `handlers/` exporting a default async function, plus
   a matching `.d.ts` declaration.
2. Import the handler in `dispatch-config.js` and add a `check` entry that
   returns `true` for your event type.
3. Add a sample payload under `examples/`, using the event shape from the AWS
   documentation, and register it in `tests/examples.test.js`.
4. Add unit tests in `tests/` verifying the response. Use existing cases in
   `tests/handlers.test.js` as a guide.
5. Run `npm test` to ensure all tests pass.

## Testing

Run the unit tests with:

```bash
npm test
```

Run all local validation with:

```bash
npm run lint
npm run typecheck
npm test
```

## CLI Usage

Invoke the handler locally with a JSON event file. You can run it directly
with `npx` or after installing the package globally:

```bash
npx aws-lambda-nodejs-handler invoke examples/http-v1.json
# or
npm install -g aws-lambda-nodejs-handler
invoke examples/http-v1.json
```

Sample payloads for all supported sources live under the `examples/` directory.

## Contributing

Issues and pull requests are welcome. If adding new handlers or tests,
please follow the existing code style and include relevant documentation.

## Usage

After deploying, invoke the Lambda with your event payload. For example:

```bash
aws lambda invoke \
  --function-name universal-handler \
  --payload '{"httpMethod":"GET","path":"/"}' output.json
```

## Debugging

Set `DEBUG=1` (or any non-empty value) to log the complete event and normalized
Lambda context. This can help troubleshoot event dispatching and handler
execution, but payloads can contain credentials, personal data, or message
contents. Enable complete capture only where log access and retention are
appropriately controlled.

Invocation data is only built when `DEBUG` is set. It contains the data
properties of the `context` object plus `remainingTimeInMillis`; no other
context function is called, because the Lambda runtime's `succeed`, `fail` and
`done` callbacks would end the invocation early.

The included API Gateway authorizer handlers intentionally deny every request,
and the Secrets Manager rotation handler intentionally fails every step.
Replace them with application-specific logic before using them.

The CodePipeline and S3 Object Lambda handlers load `@aws-sdk/client-codepipeline`
and `@aws-sdk/client-s3` lazily from the Lambda Node.js runtime, which bundles
the AWS SDK v3; they are only development dependencies of this package. Their
execution role needs `codepipeline:PutJobSuccessResult`/`PutJobFailureResult`
and `s3-object-lambda:WriteGetObjectResponse` respectively.
