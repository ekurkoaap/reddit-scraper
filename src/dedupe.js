/** Cross-posts and reposts: the same story fetched from two subreddits is kept once. */

/** A title as it is compared: lower case, no punctuation, single spaces. */
function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Posts without repeats. Two posts are the same story when their ids match or their
 * normalized titles match; of the two the one with the higher score stays, in the
 * place of the first. Posts with an empty title are compared by id only.
 */
function dedupePosts(posts) {
  const kept = [];
  const byId = new Map();
  const byTitle = new Map();
  for (const post of posts) {
    const title = normalizeTitle(post.title);
    const at = byId.has(post.id) ? byId.get(post.id) : title && byTitle.has(title) ? byTitle.get(title) : -1;
    if (at === -1) {
      byId.set(post.id, kept.length);
      if (title) byTitle.set(title, kept.length);
      kept.push(post);
      continue;
    }
    if ((Number(post.score) || 0) > (Number(kept[at].score) || 0)) {
      byId.set(post.id, at);
      kept[at] = post;
    }
  }
  return kept;
}

module.exports = { dedupePosts, normalizeTitle };
