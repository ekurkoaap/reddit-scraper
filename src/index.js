require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { program } = require('commander');
const { createClient, fetchPosts } = require('./reddit');
const { createOpenAIClient, classifyPosts } = require('./classifier');
const { saveResults, log } = require('./utils');
const { SUBREDDITS, DEFAULTS } = require('./config');

program
  .option('-s, --subreddit <names...>', 'subreddits to scrape', SUBREDDITS)
  .option('--sort <type>', 'sort type: hot, new, top', DEFAULTS.sort)
  .option('-l, --limit <number>', 'posts per subreddit', String(DEFAULTS.limit))
  .option('-t, --timeframe <period>', 'timeframe for top sort: hour, day, week, month, year, all', DEFAULTS.timeframe)
  .option('--concurrency <number>', 'parallel OpenAI requests', '3')
  .option('--no-classify', 'skip classification, only fetch posts')
  .parse();

const opts = program.opts();

async function main() {
  const subreddits = Array.isArray(opts.subreddit) ? opts.subreddit : [opts.subreddit];
  const limit = parseInt(opts.limit, 10);
  const concurrency = parseInt(opts.concurrency, 10);

  log(`Starting scrape: ${subreddits.length} subreddit(s), sort=${opts.sort}, limit=${limit}`);

  const reddit = createClient();
  let allPosts = [];

  for (const sub of subreddits) {
    log(`Fetching r/${sub}...`);
    try {
      const posts = await fetchPosts(reddit, sub, {
        sort: opts.sort,
        limit,
        timeframe: opts.timeframe,
      });
      log(`  Got ${posts.length} posts from r/${sub}`);
      allPosts.push(...posts);
    } catch (err) {
      log(`  Error fetching r/${sub}: ${err.message}`);
    }
  }

  if (allPosts.length === 0) {
    log('No posts fetched. Check your Reddit credentials and subreddit names.');
    process.exit(1);
  }

  log(`Total posts fetched: ${allPosts.length}`);

  let classifiedPosts = allPosts;

  if (opts.classify !== false) {
    log('Classifying posts with GPT-4o-mini...');
    const openai = createOpenAIClient();
    classifiedPosts = await classifyPosts(openai, allPosts, { concurrency });
    log(`Classified ${classifiedPosts.length}/${allPosts.length} posts successfully`);
  }

  const output = {
    metadata: {
      date: new Date().toISOString().slice(0, 10),
      subreddits,
      total_posts: classifiedPosts.length,
      sort: opts.sort,
      timeframe: opts.timeframe,
      model: opts.classify !== false ? DEFAULTS.model : 'none',
    },
    posts: classifiedPosts,
  };

  const filepath = saveResults(output);
  log(`Results saved to ${filepath}`);
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
