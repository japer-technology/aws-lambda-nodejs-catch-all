import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

/**
 * Handle AWS CodePipeline Lambda invoke actions.
 *
 * Dispatch criteria: `event['CodePipeline.job'].id` is present.
 *
 * Available event fields:
 *  - `CodePipeline.job.id`: job to report a result for.
 *  - `CodePipeline.job.data.actionConfiguration.configuration.UserParameters`.
 *  - `CodePipeline.job.data.inputArtifacts` / `outputArtifacts`.
 *
 * CodePipeline ignores the function's return value and waits until the job
 * result is reported with `PutJobSuccessResult` or `PutJobFailureResult`.
 * The AWS SDK is loaded lazily from the Lambda runtime when this handler runs.
 *
 * See https://docs.aws.amazon.com/codepipeline/latest/userguide/actions-invoke-lambda-function.html
 */
export default async function handleCodePipeline(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'codePipeline'));
  const jobId = event['CodePipeline.job'].id;
  logDebug('handleCodePipeline', { jobId, requestId: context.awsRequestId });

  const { CodePipelineClient, PutJobSuccessResultCommand, PutJobFailureResultCommand } =
    await import('@aws-sdk/client-codepipeline');
  const client = new CodePipelineClient({});

  try {
    // Application-specific job logic goes here.
    await client.send(new PutJobSuccessResultCommand({ jobId }));
  } catch (err) {
    await client.send(new PutJobFailureResultCommand({
      jobId,
      failureDetails: {
        type: 'JobFailed',
        message: String(err?.message ?? err).slice(0, 5000),
        externalExecutionId: context.awsRequestId,
      },
    }));
    throw err;
  }
  return { jobId };
}
