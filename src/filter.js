/** Keeps or drops posts by the words of their title and text, before anything is paid for classification. */

function words(list) {
  return (list || []).map((w) => String(w).trim().toLowerCase()).filter(Boolean);
}

function textOf(post) {
  return `${post.title || ''}\n${post.selftext || post.text || ''}`.toLowerCase();
}

/** Whether `text` has `word` as a whole word or phrase: "ex" does not match "next". */
function hasWord(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'u').test(text);
}

/**
 * Posts that have at least one of `include` (if any is given) and none of `exclude`.
 * Returns the posts kept and how many each rule dropped.
 */
function filterByKeywords(posts, { include = [], exclude = [] } = {}) {
  const must = words(include);
  const never = words(exclude);
  const dropped = { include: 0, exclude: 0 };
  const kept = posts.filter((post) => {
    const text = textOf(post);
    if (never.some((w) => hasWord(text, w))) {
      dropped.exclude++;
      return false;
    }
    if (must.length > 0 && !must.some((w) => hasWord(text, w))) {
      dropped.include++;
      return false;
    }
    return true;
  });
  return { kept, dropped };
}

module.exports = { filterByKeywords, hasWord };
