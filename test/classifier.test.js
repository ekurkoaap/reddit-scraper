const test = require('node:test');
const assert = require('node:assert');
const { parseClassification } = require('../src/classifier');

test('parseClassification reads plain JSON and names the block from config', () => {
  const r = parseClassification('{"block": 2, "confidence": 0.9, "block_name": "ignored"}');
  assert.strictEqual(r.block, 2);
  assert.strictEqual(r.block_name, 'Making the first move');
  assert.strictEqual(r.confidence, 0.9);
});

test('parseClassification accepts a fenced answer', () => {
  const r = parseClassification('```json\n{"block": "1"}\n```');
  assert.strictEqual(r.block, 1);
});

test('parseClassification rejects broken JSON and unknown blocks', () => {
  assert.strictEqual(parseClassification('not json'), null);
  assert.strictEqual(parseClassification('{"block": 999}'), null);
  assert.strictEqual(parseClassification('{}'), null);
});
