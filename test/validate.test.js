const test = require('node:test');
const assert = require('node:assert');
const { validateOptions } = require('../src/validate');

const base = { sort: 'hot', timeframe: 'week', format: 'json', limit: '100', concurrency: '3', minScore: '0' };

test('validateOptions normalizes case and numbers', () => {
  const opts = validateOptions({ ...base, sort: 'TOP', format: 'MD' });
  assert.deepStrictEqual(opts, { sort: 'top', timeframe: 'week', format: 'md', limit: 100, concurrency: 3, minScore: 0 });
});

test('validateOptions defaults the format to json', () => {
  assert.strictEqual(validateOptions({ ...base, format: undefined }).format, 'json');
});

test('validateOptions rejects an unknown sort', () => {
  assert.throws(() => validateOptions({ ...base, sort: 'best' }), /--sort must be one of/);
});

test('validateOptions rejects limits out of range', () => {
  assert.throws(() => validateOptions({ ...base, limit: '0' }), /--limit must be an integer 1\.\.1000/);
  assert.throws(() => validateOptions({ ...base, limit: '2.5' }), /--limit/);
  assert.throws(() => validateOptions({ ...base, concurrency: '21' }), /--concurrency/);
});

test('validateOptions allows a zero min-score but not a negative one', () => {
  assert.throws(() => validateOptions({ ...base, minScore: '-1' }), /--min-score must be an integer >= 0/);
});
