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

module.exports = { subredditStats, topPosts, formatStats, median };
