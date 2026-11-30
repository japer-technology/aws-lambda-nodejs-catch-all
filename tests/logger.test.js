/**
 * Tests validating the debug logger's behavior and resilience to problematic
 * payloads such as circular references.
 */
import { logDebug } from '../logger.js';

describe('logDebug', () => {
  const originalDebug = console.debug;
  let messages;

  beforeEach(() => {
    messages = [];
    console.debug = (...args) => {
      messages.push(args.join(' '));
    };
    process.env.DEBUG = '1';
  });

  afterEach(() => {
    console.debug = originalDebug;
    delete process.env.DEBUG;
  });

  test('logs circular structures without throwing', () => {
    const obj = {};
    obj.self = obj;

    expect(() => logDebug('label', obj)).not.toThrow();
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('label');
  });

  test('evaluates function payloads only when DEBUG is set', () => {
    logDebug('lazy', () => ({ a: 1 }));
    expect(messages).toEqual(['lazy {"a":1}']);

    delete process.env.DEBUG;
    let called = false;
    logDebug('lazy', () => { called = true; });
    expect(called).toBe(false);
  });
});
