const test = require('node:test');
const assert = require('node:assert/strict');
const { dedupePosts, normalizeTitle } = require('../src/dedupe');

test('normalizeTitle ignores case, punctuation and extra spaces', () => {
  assert.equal(normalizeTitle('  My  BF never texts first?! '), 'my bf never texts first');
  assert.equal(normalizeTitle(null), '');
});

test('dedupePosts keeps the higher score of a cross-post in the place of the first', () => {
  const posts = [
    { id: 'a', subreddit: 'dating', title: 'He ghosted me after three dates', score: 12 },
    { id: 'b', subreddit: 'crush', title: 'Unrelated', score: 5 },
    { id: 'c', subreddit: 'dating_advice', title: 'He ghosted me, after three dates!', score: 90 },
  ];
  assert.deepEqual(dedupePosts(posts).map((p) => p.id), ['c', 'b']);
});

test('dedupePosts drops a repeated id and compares untitled posts by id only', () => {
  const posts = [
    { id: 'a', title: '', score: 1 },
    { id: 'b', title: '', score: 2 },
    { id: 'a', title: '', score: 0 },
  ];
  assert.deepEqual(dedupePosts(posts).map((p) => p.id), ['a', 'b']);
});
