import { logDebug } from '../logger.js';
import collectInvocation from '../collectInvocation.js';

const ROTATION_STEPS = new Set(['createSecret', 'setSecret', 'testSecret', 'finishSecret']);

/**
 * Handle AWS Secrets Manager rotation requests.
 *
 * Dispatch criteria: `event.SecretId`, `event.ClientRequestToken` and
 * `event.Step` are present.
 *
 * Available event fields:
 *  - `SecretId`: ARN of the secret being rotated.
 *  - `ClientRequestToken`: version ID of the new (AWSPENDING) secret.
 *  - `Step`: `createSecret`, `setSecret`, `testSecret` or `finishSecret`.
 *
 * This reference handler deliberately fails every step: a no-op rotation
 * would be reported as successful without ever changing the credential.
 * Replace it with real rotation logic before enabling rotation.
 *
 * See https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotate-secrets_lambda-functions.html
 */
export default async function handleSecretsManagerRotation(event, context) {
  logDebug('invocation', () => collectInvocation(event, context, 'secretsManagerRotation'));
  logDebug('handleSecretsManagerRotation', { step: event.Step, requestId: context.awsRequestId });
  if (!ROTATION_STEPS.has(event.Step)) {
    throw new Error(`Invalid rotation step: ${event.Step}`);
  }
  throw new Error(`Secrets Manager rotation step '${event.Step}' is not implemented`);
}
