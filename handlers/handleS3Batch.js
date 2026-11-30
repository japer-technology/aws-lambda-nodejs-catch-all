import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle Amazon S3 Batch Operations "Invoke AWS Lambda function" jobs.
 *
 * Dispatch criteria: `event.invocationSchemaVersion`, `event.job` and an
 * `event.tasks` array are present.
 *
 * Available event fields:
 *  - `invocationSchemaVersion` (`'1.0'` or `'2.0'`) and `invocationId`.
 *  - `job.id` (and `job.userArguments` in schema 2.0).
 *  - `tasks[]`: `taskId`, `s3Key`, `s3VersionId` and the bucket
 *    (`s3BucketArn` in 1.0, `s3Bucket` in 2.0).
 *
 * The response must contain one result per task. This reference handler
 * reports every task as `Succeeded` without doing any work.
 *
 * See https://docs.aws.amazon.com/AmazonS3/latest/userguide/batch-ops-invoke-lambda.html
 */
export default async function handleS3Batch(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 's3Batch'));
  logDebug('handleS3Batch', { jobId: event.job?.id, tasks: event.tasks.length, requestId: context.awsRequestId });
  return {
    invocationSchemaVersion: event.invocationSchemaVersion,
    treatMissingKeysAs: 'PermanentFailure',
    invocationId: event.invocationId,
    results: event.tasks.map(task => ({
      taskId: task.taskId,
      resultCode: 'Succeeded',
      resultString: '',
    })),
  };
}
