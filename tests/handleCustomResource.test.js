import { jest } from '@jest/globals';
import handleCustomResource from '../handlers/handleCustomResource.js';

describe('handleCustomResource', () => {
  const baseEvent = {
    ResponseURL: 'https://example.com',
    StackId: 's',
    RequestId: 'r',
    LogicalResourceId: 'l',
  };
  const context = { awsRequestId: 'id1', logStreamName: 'stream' };
  let fetchMock;

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, status: 200 });
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  const sentBody = () => JSON.parse(fetchMock.mock.calls[0][1].body);

  test('PUTs SUCCESS to ResponseURL', async () => {
    await handleCustomResource({ ...baseEvent, RequestType: 'Create' }, context);
    expect(fetchMock).toHaveBeenCalledWith('https://example.com', expect.objectContaining({
      method: 'PUT',
      headers: { 'Content-Type': '' },
    }));
    expect(sentBody()).toMatchObject({
      Status: 'SUCCESS',
      PhysicalResourceId: 'id1',
      StackId: 's',
      RequestId: 'r',
      LogicalResourceId: 'l',
    });
  });

  test('reports FAILED, keeping the existing PhysicalResourceId, when processing fails', async () => {
    await handleCustomResource({ ...baseEvent, RequestType: 'Bogus', PhysicalResourceId: 'existing' }, context);
    expect(sentBody()).toMatchObject({
      Status: 'FAILED',
      PhysicalResourceId: 'existing',
      Reason: expect.stringContaining('Unsupported RequestType: Bogus'),
    });
  });

  test('throws when the response cannot be delivered', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403 });
    await expect(handleCustomResource({ ...baseEvent, RequestType: 'Delete' }, context))
      .rejects.toThrow('HTTP 403');
  });

  test('throws when ResponseURL missing', async () => {
    await expect(handleCustomResource({ RequestType: 'Create' }, context)).rejects.toThrow('Missing ResponseURL');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
