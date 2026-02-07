const Snoowrap = require('snoowrap');

function createClient() {
  return new Snoowrap({
    userAgent: 'LoveSeekScraper/1.0',
    clientId: process.env.REDDIT_CLIENT_ID,
    clientSecret: process.env.REDDIT_CLIENT_SECRET,
    username: process.env.REDDIT_USERNAME,
    password: process.env.REDDIT_PASSWORD,
  });
}

async function fetchPosts(reddit, subreddit, { sort = 'top', limit = 25, timeframe = 'week' } = {}) {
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

module.exports = { createClient, fetchPosts };
