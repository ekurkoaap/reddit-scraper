const test = require('node:test');
const assert = require('node:assert');
const { subredditStats, topPosts, formatStats, median } = require('../src/stats');

const posts = [
  { id: 'a', subreddit: 'dating', title: 'A', score: 10 },
  { id: 'b', subreddit: 'dating', title: 'B', score: 40 },
  { id: 'c', subreddit: 'dating', title: 'C', score: 1 },
  { id: 'd', subreddit: 'crush', title: 'D', score: 40 },
  { id: 'e', subreddit: 'crush', title: 'E' },
];

test('median of an odd, an even and an empty list', () => {
  assert.strictEqual(median([1, 5, 9]), 5);
  assert.strictEqual(median([1, 5]), 3);
  assert.strictEqual(median([]), 0);
});

test('subredditStats groups, averages and names the best post', () => {
  const [first, second] = subredditStats(posts);
  assert.deepStrictEqual(first, { subreddit: 'dating', posts: 3, average: 17, median: 10, best: { id: 'b', title: 'B', score: 40 } });
  assert.deepStrictEqual(second, { subreddit: 'crush', posts: 2, average: 20, median: 20, best: { id: 'd', title: 'D', score: 40 } });
  assert.deepStrictEqual(subredditStats([]), []);
});

test('topPosts keeps the fetch order on ties and takes no more than asked', () => {
  assert.deepStrictEqual(topPosts(posts, 3).map((p) => p.id), ['b', 'd', 'a']);
  assert.deepStrictEqual(topPosts(posts, 0), []);
  assert.strictEqual(topPosts(posts, 99).length, 5);
});

test('formatStats gives one line a subreddit', () => {
  assert.deepStrictEqual(formatStats(subredditStats(posts)), [
    'r/dating: 3 posts, avg 17, median 10, best 40',
    'r/crush: 2 posts, avg 20, median 20, best 40',
  ]);
});

test('scoreHistogram counts posts by band and keeps empty bands in between', () => {
  const { scoreHistogram } = require('../src/stats');
  const bands = scoreHistogram([{ score: 3 }, { score: 49 }, { score: 120 }, { score: -7 }, {}], 50);
  assert.deepStrictEqual(bands, [
    { from: 0, to: 49, posts: 4 },
    { from: 50, to: 99, posts: 0 },
    { from: 100, to: 149, posts: 1 },
  ]);
  assert.deepStrictEqual(scoreHistogram([]), []);
  assert.throws(() => scoreHistogram([{ score: 1 }], 0));
});

test('formatHistogram scales bars to the fullest band', () => {
  const { formatHistogram } = require('../src/stats');
  const lines = formatHistogram([{ from: 0, to: 49, posts: 4 }, { from: 50, to: 99, posts: 1 }], 8);
  assert.ok(lines[0].includes('######## 4'));
  assert.ok(lines[1].includes('## 1'));
});
