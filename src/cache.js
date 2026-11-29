const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { OUTPUT_DIR } = require('./utils');

const CACHE_DIR = path.join(OUTPUT_DIR, 'cache');

function cacheKey(subreddit, { sort, limit, timeframe }) {
  const raw = JSON.stringify([subreddit.toLowerCase(), sort, limit, timeframe]);
  return crypto.createHash('sha1').update(raw).digest('hex').slice(0, 16);
}

/**
 * Returns the posts of an earlier fetch with the same parameters if it is younger
 * than maxAgeMinutes, else fetches them and stores the result.
 */
async function cachedFetch(subreddit, params, maxAgeMinutes, fetchFn) {
  const file = path.join(CACHE_DIR, `${cacheKey(subreddit, params)}.json`);

  if (fs.existsSync(file)) {
    const ageMinutes = (Date.now() - fs.statSync(file).mtimeMs) / 60000;
    if (ageMinutes < maxAgeMinutes) {
      return { posts: JSON.parse(fs.readFileSync(file, 'utf-8')), fromCache: true };
    }
  }

  const posts = await fetchFn();
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(posts), 'utf-8');
  return { posts, fromCache: false };
}

module.exports = { cachedFetch, cacheKey, CACHE_DIR };
