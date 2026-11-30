const test = require('node:test');
const assert = require('node:assert');
const { filterByKeywords, hasWord } = require('../src/filter');

const posts = [
  { id: 1, title: 'My ex texted me', selftext: 'What next?' },
  { id: 2, title: 'First date ideas', selftext: 'Coffee or a walk' },
  { id: 3, title: 'Next steps after a first date', text: 'She said yes' },
  { id: 4, title: 'Weekly megathread' },
];

test('hasWord matches whole words and phrases only', () => {
  assert.ok(hasWord('my ex texted', 'ex'));
  assert.ok(!hasWord('what next?', 'ex'));
  assert.ok(hasWord('a first date!', 'first date'));
  assert.ok(hasWord('c++ (really)', 'c++'));
});

test('exclude drops a post whatever else it has', () => {
  const { kept, dropped } = filterByKeywords(posts, { exclude: ['megathread', 'EX'] });
  assert.deepStrictEqual(kept.map((p) => p.id), [2, 3]);
  assert.deepStrictEqual(dropped, { include: 0, exclude: 2 });
});

test('include keeps posts with any of the words, in the title or the text', () => {
  const { kept, dropped } = filterByKeywords(posts, { include: ['first date', 'coffee'] });
  assert.deepStrictEqual(kept.map((p) => p.id), [2, 3]);
  assert.deepStrictEqual(dropped, { include: 2, exclude: 0 });
});

test('no rules, or blank ones, keep everything', () => {
  assert.strictEqual(filterByKeywords(posts).kept.length, 4);
  assert.strictEqual(filterByKeywords(posts, { include: [' '], exclude: [''] }).kept.length, 4);
});
