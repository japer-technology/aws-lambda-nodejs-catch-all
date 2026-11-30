/**
 * Tests for handlers that call AWS services. The SDK clients are mocked; the
 * handlers load them lazily, so the mocks must be registered before use.
 */
import { jest } from '@jest/globals';

const sent = [];
class FakeCommand {
  constructor(input) { this.input = input; this.name = this.constructor.name; }
}
class PutJobSuccessResultCommand extends FakeCommand {}
class PutJobFailureResultCommand extends FakeCommand {}
class WriteGetObjectResponseCommand extends FakeCommand {}
const sendMock = jest.fn(async (command) => { sent.push(command); });
class FakeClient { send(command) { return sendMock(command); } }

jest.unstable_mockModule('@aws-sdk/client-codepipeline', () => ({
  CodePipelineClient: FakeClient,
  PutJobSuccessResultCommand,
  PutJobFailureResultCommand,
}));
jest.unstable_mockModule('@aws-sdk/client-s3', () => ({
  S3Client: FakeClient,
  WriteGetObjectResponseCommand,
}));

const { handler } = await import('../index.mjs');
const context = { awsRequestId: 'req-1' };

beforeEach(() => {
  sent.length = 0;
  sendMock.mockClear();
});

describe('CodePipeline', () => {
  const event = { 'CodePipeline.job': { id: 'job-1', data: {} } };

  test('reports job success', async () => {
    await expect(handler(event, context)).resolves.toEqual({ jobId: 'job-1' });
    expect(sent.map(c => [c.name, c.input])).toEqual([['PutJobSuccessResultCommand', { jobId: 'job-1' }]]);
  });

  test('reports job failure when reporting success fails', async () => {
    sendMock.mockRejectedValueOnce(new Error('denied'));
    await expect(handler(event, context)).rejects.toThrow('denied');
    expect(sendMock.mock.calls[1][0]).toMatchObject({
      name: 'PutJobFailureResultCommand',
      input: { jobId: 'job-1', failureDetails: { type: 'JobFailed', message: 'denied' } },
    });
  });
});

describe('S3 Object Lambda', () => {
  let fetchMock;
  afterEach(() => fetchMock.mockRestore());

  test('passes GetObject content through WriteGetObjectResponse', async () => {
    fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response('data', { status: 200 }));
    const event = {
      userRequest: { url: 'https://example' },
      getObjectContext: { inputS3Url: 'https://input', outputRoute: 'route', outputToken: 'token' },
    };
    await expect(handler(event, context)).resolves.toEqual({ statusCode: 200 });
    expect(fetchMock).toHaveBeenCalledWith('https://input');
    expect(sent[0].input).toMatchObject({ RequestRoute: 'route', RequestToken: 'token', StatusCode: 200 });
    expect(sent[0].input.Body.toString()).toBe('data');
  });

  test('returns ListObjects results in the response', async () => {
    fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response('<xml/>', { status: 200 }));
    const event = { userRequest: { url: 'https://example' }, listObjectsV2Context: { inputS3Url: 'https://input' } };
    await expect(handler(event, context)).resolves.toEqual({ statusCode: 200, listResultXml: '<xml/>' });
    expect(sendMock).not.toHaveBeenCalled();
  });
});

describe('S3 Batch Operations', () => {
  test('returns one result per task', async () => {
    const event = {
      invocationSchemaVersion: '2.0',
      invocationId: 'inv',
      job: { id: 'job' },
      tasks: [{ taskId: 't1', s3Key: 'a' }, { taskId: 't2', s3Key: 'b' }],
    };
    await expect(handler(event, context)).resolves.toEqual({
      invocationSchemaVersion: '2.0',
      treatMissingKeysAs: 'PermanentFailure',
      invocationId: 'inv',
      results: [
        { taskId: 't1', resultCode: 'Succeeded', resultString: '' },
        { taskId: 't2', resultCode: 'Succeeded', resultString: '' },
      ],
    });
  });
});

describe('Secrets Manager rotation', () => {
  test('fails rather than pretending to rotate', async () => {
    const event = { SecretId: 'arn', ClientRequestToken: 'tok', Step: 'createSecret' };
    await expect(handler(event, context)).rejects.toThrow("step 'createSecret' is not implemented");
  });
});

describe('EventBridge Pipes', () => {
  test('acknowledges an array batch', async () => {
    const event = [{ eventSource: 'aws:sqs', messageId: '1', body: '{}' }];
    await expect(handler(event, context)).resolves.toEqual({ batchItemFailures: [] });
  });
});
