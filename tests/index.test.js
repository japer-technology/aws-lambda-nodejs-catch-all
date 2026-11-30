/**
 * Smoke tests ensuring the primary handler routes common events correctly.
 */
import { jest } from '@jest/globals';
import { handler } from '../index.mjs';

describe('handler', () => {
  test('handles HTTP API v1 event', async () => {
    const event = { httpMethod: 'GET', path: '/hello' };
    const context = { awsRequestId: '1' };
    const result = await handler(event, context);
    expect(result).toEqual({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello from API Gateway v1' })
    });
  });

  test('handles S3 event', async () => {
    const event = {
      Records: [
        {
          eventSource: 'aws:s3',
          s3: { bucket: { name: 'my-bucket' }, object: { key: 'file.txt' } }
        }
      ]
    };
    const context = { awsRequestId: '1' };
    const result = await handler(event, context);
    expect(result).toEqual({ processed: 1 });
  });

  test.each([undefined, null, 'text', 42])('routes non-object event %p to the fallback handler', async (event) => {
    const result = await handler(event, { awsRequestId: '1' });
    expect(result).toEqual({ fallback: true });
  });

  test('does not complete the invocation through runtime context callbacks', async () => {
    const context = {
      awsRequestId: '1',
      getRemainingTimeInMillis: () => 1000,
      succeed: jest.fn(),
      fail: jest.fn(),
      done: jest.fn(),
    };
    process.env.DEBUG = '1';
    const debug = jest.spyOn(console, 'debug').mockImplementation(() => {});
    try {
      const result = await handler({ httpMethod: 'GET', path: '/' }, context);
      expect(result.statusCode).toBe(200);
    } finally {
      debug.mockRestore();
      delete process.env.DEBUG;
    }
    expect(context.succeed).not.toHaveBeenCalled();
    expect(context.fail).not.toHaveBeenCalled();
    expect(context.done).not.toHaveBeenCalled();
  });
});
