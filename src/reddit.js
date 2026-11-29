const Snoowrap = require('snoowrap');
const { version } = require('../package.json');

function createClient() {
  return new Snoowrap({
    userAgent: `LoveSeekScraper/${version}`,
    clientId: process.env.REDDIT_CLIENT_ID,
    clientSecret: process.env.REDDIT_CLIENT_SECRET,
    username: process.env.REDDIT_USERNAME,
    password: process.env.REDDIT_PASSWORD,
  });
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry(fn, { retries = 3, baseDelayMs = 1000 } = {}) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (err) {
      const status = err.statusCode || (err.response && err.response.status);
      if (attempt >= retries || (status && !RETRYABLE_STATUS.has(status))) {
        throw err;
      }
      const delay = baseDelayMs * 2 ** attempt;
      console.warn(`  Request failed (${status || err.message}), retrying in ${delay} ms...`);
      await sleep(delay);
      attempt += 1;
    }
  }
}

async function fetchPosts(reddit, subreddit, opts = {}) {
  return withRetry(() => fetchPostsOnce(reddit, subreddit, opts));
}

async function fetchPostsOnce(reddit, subreddit, { sort = 'top', limit = 25, timeframe = 'week' } = {}) {
  let listing;

  const sub = reddit.getSubreddit(subreddit);

  switch (sort) {
    case 'hot':
      listing = await sub.getHot({ limit });
      break;
    case 'new':
      listing = await sub.getNew({ limit });
      break;
    case 'top':
    default:
      listing = await sub.getTop({ time: timeframe, limit });
      break;
  }

  return listing.map((post) => ({
    id: post.id,
    title: post.title,
    selftext: post.selftext || '',
    score: post.score,
    url: `https://reddit.com${post.permalink}`,
    subreddit: post.subreddit.display_name,
    created: new Date(post.created_utc * 1000).toISOString(),
  }));
}

module.exports = { createClient, fetchPosts, withRetry };
