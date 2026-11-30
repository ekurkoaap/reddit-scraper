require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { program } = require('commander');
const { createClient, fetchPosts } = require('./reddit');
const { createOpenAIClient, classifyPosts } = require('./classifier');
const { saveResults, saveCsv, saveMarkdownReport, printBlockSummary, log, debug, setLogLevel } = require('./utils');
const { SUBREDDITS, DEFAULTS } = require('./config');
const { validateOptions } = require('./validate');
const { cachedFetch } = require('./cache');
const { filterByKeywords } = require('./filter');
const { subredditStats, formatStats } = require('./stats');

program
  .option('-s, --subreddit <names...>', 'subreddits to scrape', SUBREDDITS)
  .option('--sort <type>', 'sort type: hot, new, top', DEFAULTS.sort)
  .option('-l, --limit <number>', 'posts per subreddit', String(DEFAULTS.limit))
  .option('-t, --timeframe <period>', 'timeframe for top sort: hour, day, week, month, year, all', DEFAULTS.timeframe)
  .option('--concurrency <number>', 'parallel OpenAI requests', '3')
  .option('--min-score <number>', 'skip posts below this upvote score', '0')
  .option('-f, --format <type>', 'output format: json, csv, md', 'json')
  .option('--delay <ms>', 'pause between subreddit requests, in milliseconds', '1000')
  .option('--no-classify', 'skip classification, only fetch posts')
  .option('--cache <minutes>', 'reuse fetched posts younger than this (0 = off)', '0')
  .option('--include <words...>', 'keep only posts that have one of these words or phrases')
  .option('--exclude <words...>', 'drop posts that have any of these words or phrases')
  .option('-q, --quiet', 'print errors only')
  .option('-v, --verbose', 'print debug details')
  .parse();

const opts = program.opts();
if (opts.quiet) setLogLevel('quiet');
else if (opts.verbose) setLogLevel('debug');

async function main() {
  const subreddits = Array.isArray(opts.subreddit) ? opts.subreddit : [opts.subreddit];
  const { limit, concurrency, minScore, format } = validateOptions(opts);

  log(`Starting scrape: ${subreddits.length} subreddit(s), sort=${opts.sort}, limit=${limit}`);

  const reddit = createClient();
  let allPosts = [];

  const delayMs = Math.max(0, parseInt(opts.delay, 10) || 0);
  const cacheMinutes = Math.max(0, parseInt(opts.cache, 10) || 0);

  for (const [i, sub] of subreddits.entries()) {
    if (i > 0 && delayMs > 0) {
      // Reddit allows about 60 requests a minute per OAuth client; stay well below it.
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    log(`Fetching r/${sub}...`);
    debug(`  sort=${opts.sort} limit=${limit} timeframe=${opts.timeframe}`);
    try {
      const params = { sort: opts.sort, limit, timeframe: opts.timeframe };
      const fetch = () => fetchPosts(reddit, sub, params);
      let posts;
      if (cacheMinutes > 0) {
        const cached = await cachedFetch(sub, params, cacheMinutes, fetch);
        posts = cached.posts;
        if (cached.fromCache) debug(`  r/${sub} served from cache`);
      } else {
        posts = await fetch();
      }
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

  // A crosspost or a post fetched under two sorts comes back more than once.
  const seen = new Set();
  const fetched = allPosts.length;
  allPosts = allPosts.filter((post) => (seen.has(post.id) ? false : seen.add(post.id)));
  if (allPosts.length < fetched) {
    log(`Removed ${fetched - allPosts.length} duplicate post(s)`);
  }

  log(`Total posts fetched: ${allPosts.length}`);

  if (minScore > 0) {
    const before = allPosts.length;
    allPosts = allPosts.filter((post) => post.score >= minScore);
    log(`Filtered by min-score=${minScore}: ${allPosts.length}/${before} posts kept`);

    if (allPosts.length === 0) {
      log('No posts left after score filter.');
      process.exit(1);
    }
  }

  if (opts.include || opts.exclude) {
    // Before classification: a dropped post costs no model call.
    const { kept, dropped } = filterByKeywords(allPosts, { include: opts.include, exclude: opts.exclude });
    log(`Filtered by keywords: ${kept.length}/${allPosts.length} posts kept (${dropped.exclude} excluded, ${dropped.include} without an included word)`);
    allPosts = kept;

    if (allPosts.length === 0) {
      log('No posts left after keyword filter.');
      process.exit(1);
    }
  }

  for (const line of formatStats(subredditStats(allPosts))) {
    debug(`  ${line}`);
  }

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

  if (opts.classify !== false) {
    printBlockSummary(classifiedPosts, log);
  }

  let filepath;
  switch (format) {
    case 'csv':
      filepath = saveCsv(classifiedPosts);
      break;
    case 'md':
    case 'markdown':
      filepath = saveMarkdownReport(output);
      break;
    case 'json':
    default:
      filepath = saveResults(output);
      break;
  }
  log(`Results saved to ${filepath}`);
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
