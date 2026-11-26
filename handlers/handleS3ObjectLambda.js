import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle Amazon S3 Object Lambda access point requests.
 *
 * Dispatch criteria: `event.userRequest` is present together with one of
 * `getObjectContext`, `headObjectContext`, `listObjectsContext` or
 * `listObjectsV2Context`.
 *
 * Available event fields:
 *  - `getObjectContext.inputS3Url`, `outputRoute` and `outputToken`.
 *  - `headObjectContext.inputS3Url` / `listObjects*Context.inputS3Url`.
 *  - `userRequest.url` and `headers`: the original client request.
 *  - `configuration.payload`: access point configuration.
 *
 * This reference handler passes the original object through unchanged.
 * GetObject responses must be returned with `WriteGetObjectResponse`; the AWS
 * SDK is loaded lazily from the Lambda runtime when needed.
 *
 * See https://docs.aws.amazon.com/AmazonS3/latest/userguide/olap-event-context.html
 */
export default async function handleS3ObjectLambda(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 's3ObjectLambda'));
  logDebug('handleS3ObjectLambda', { url: event.userRequest?.url, requestId: context.awsRequestId });

  if (event.getObjectContext) {
    const { inputS3Url, outputRoute, outputToken } = event.getObjectContext;
    const original = await fetch(inputS3Url);
    const { S3Client, WriteGetObjectResponseCommand } = await import('@aws-sdk/client-s3');
    const client = new S3Client({});
    await client.send(new WriteGetObjectResponseCommand({
      RequestRoute: outputRoute,
      RequestToken: outputToken,
      StatusCode: original.status,
      Body: Buffer.from(await original.arrayBuffer()),
    }));
    return { statusCode: 200 };
  }

  if (event.headObjectContext) {
    const original = await fetch(event.headObjectContext.inputS3Url, { method: 'HEAD' });
    return { statusCode: original.status, headers: Object.fromEntries(original.headers) };
  }

  const { inputS3Url } = event.listObjectsV2Context ?? event.listObjectsContext;
  const original = await fetch(inputS3Url);
  return { statusCode: original.status, listResultXml: await original.text() };
}
