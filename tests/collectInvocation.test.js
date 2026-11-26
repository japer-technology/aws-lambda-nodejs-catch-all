/**
 * Unit tests for the `collectInvocation` helper.
 */
import { jest } from '@jest/globals';
import collectInvocation from '../collectInvocation.js';

describe('collectInvocation', () => {
  test('copies data properties and remaining time', () => {
    const event = { foo: 'bar' };
    const context = {
      awsRequestId: 'req-1',
      functionName: 'fn',
      getRemainingTimeInMillis() { return 1000; },
    };

    expect(collectInvocation(event, context, 'test')).toEqual({
      event,
      context: { awsRequestId: 'req-1', functionName: 'fn', remainingTimeInMillis: 1000 },
      handlerType: 'test',
    });
  });

  test('never calls runtime completion callbacks on the context', () => {
    const context = {
      awsRequestId: 'req-1',
      succeed: jest.fn(),
      fail: jest.fn(),
      done: jest.fn(),
      getRemainingTimeInMillis: () => 1000,
    };

    const result = collectInvocation({}, context, 'test');

    expect(context.succeed).not.toHaveBeenCalled();
    expect(context.fail).not.toHaveBeenCalled();
    expect(context.done).not.toHaveBeenCalled();
    expect(result.context).toEqual({ awsRequestId: 'req-1', remainingTimeInMillis: 1000 });
  });

  test('captures getRemainingTimeInMillis errors', () => {
    const context = { getRemainingTimeInMillis() { throw new Error('boom'); } };
    expect(collectInvocation({}, context, 'test').context).toEqual({ remainingTimeInMillis: 'boom' });
  });
});
