const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');

const { summarizeByBlock, saveCsv } = require('../src/utils');

test('summarizeByBlock groups posts and sorts groups by size', () => {
  const posts = [
    { id: 'a', block: 3, block_name: 'First dates' },
    { id: 'b', block: 7, block_name: 'Red flags' },
    { id: 'c', block: 3, block_name: 'First dates' },
    { id: 'd' },
  ];

  const groups = summarizeByBlock(posts);

  assert.equal(groups.length, 3);
  assert.equal(groups[0].block, 3);
  assert.deepEqual(groups[0].posts.map((p) => p.id), ['a', 'c']);
  const unclassified = groups.find((g) => g.block_name === 'Unclassified');
  assert.ok(unclassified, 'posts without a block are grouped as Unclassified');
});

test('saveCsv escapes commas, quotes and newlines', () => {
  const filepath = saveCsv(
    [{ id: 'x1', title: 'Hello, "world"', summary: 'line one\nline two', score: 5 }],
    'test'
  );

  try {
    const [header, ...rest] = fs.readFileSync(filepath, 'utf-8').split('\n');
    assert.match(header, /^id,subreddit,block/);
    const row = rest.join('\n');
    assert.ok(row.includes('"Hello, ""world"""'));
    assert.ok(row.includes('"line one\nline two"'));
  } finally {
    fs.unlinkSync(filepath);
  }
});
