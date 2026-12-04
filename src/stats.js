/** Numbers about a set of posts, for the run summary and the report: nothing here talks to the network. */

function median(sorted) {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Posts, average and median score, and the best post of every subreddit, busiest first. */
function subredditStats(posts) {
  const groups = new Map();
  for (const post of posts) {
    if (!groups.has(post.subreddit)) groups.set(post.subreddit, []);
    groups.get(post.subreddit).push(post);
  }
  return [...groups.entries()]
    .map(([subreddit, list]) => {
      const scores = list.map((p) => Number(p.score) || 0).sort((a, b) => a - b);
      const total = scores.reduce((sum, s) => sum + s, 0);
      const best = list.reduce((top, p) => ((Number(p.score) || 0) > (Number(top.score) || 0) ? p : top));
      return {
        subreddit,
        posts: list.length,
        average: Math.round((total / list.length) * 10) / 10,
        median: median(scores),
        best: { id: best.id, title: best.title, score: Number(best.score) || 0 },
      };
    })
    .sort((a, b) => b.posts - a.posts || a.subreddit.localeCompare(b.subreddit));
}

/** The `count` posts with the highest score; ties keep the order they were fetched in. */
function topPosts(posts, count = 5) {
  return posts
    .map((post, index) => ({ post, index }))
    .sort((a, b) => (Number(b.post.score) || 0) - (Number(a.post.score) || 0) || a.index - b.index)
    .slice(0, Math.max(0, count))
    .map(({ post }) => post);
}

/** One line a subreddit, ready for the log. */
function formatStats(stats) {
  return stats.map((s) => `r/${s.subreddit}: ${s.posts} posts, avg ${s.average}, median ${s.median}, best ${s.best.score}`);
}

/**
 * How many posts fall into every band of score: bands are `width` points wide and start at zero,
 * empty bands between the first and the last are kept, so the result can be drawn as it is.
 */
function scoreHistogram(posts, width = 50) {
  if (!(width > 0)) throw new Error(`The width of a band must be positive: ${width}`);
  const counts = new Map();
  for (const post of posts) {
    const band = Math.floor(Math.max(0, Number(post.score) || 0) / width);
    counts.set(band, (counts.get(band) || 0) + 1);
  }
  if (counts.size === 0) return [];
  const last = Math.max(...counts.keys());
  const bands = [];
  for (let band = 0; band <= last; band++) {
    bands.push({ from: band * width, to: (band + 1) * width - 1, posts: counts.get(band) || 0 });
  }
  return bands;
}

/** The histogram as lines of text: a bar of `#` scaled to the fullest band. */
function formatHistogram(bands, barWidth = 30) {
  const most = Math.max(1, ...bands.map((b) => b.posts));
  return bands.map((b) => {
    const bar = '#'.repeat(Math.round((b.posts / most) * barWidth));
    return `${String(b.from).padStart(5)}–${String(b.to).padEnd(5)} ${bar} ${b.posts}`;
  });
}

module.exports = { subredditStats, topPosts, formatStats, median, scoreHistogram, formatHistogram };
