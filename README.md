# Reddit Scraper for LoveSeek

A script that fetches posts from relationship-focused subreddits and classifies them into 10 LoveSeek content blocks using GPT-4o-mini.

## Setup

```bash
cd reddit-scraper
npm install
cp .env.example .env
# Fill in .env with your credentials
```

## Configuring .env

### Reddit API
1. Go to https://www.reddit.com/prefs/apps
2. Create a "script" type application
3. Copy the client_id and client_secret

### OpenAI API
1. Go to https://platform.openai.com/api-keys
2. Create an API key

## Usage

```bash
# Scrape a single subreddit (top posts of the week, 25 posts)
node src/index.js --subreddit relationship_advice

# Multiple subreddits
node src/index.js --subreddit relationship_advice dating_advice BreakUps

# Custom sort and limit
node src/index.js --subreddit relationship_advice --sort top --limit 10 --timeframe month

# Fetch posts only, skip classification
node src/index.js --subreddit dating_advice --no-classify

# Export as a Markdown report grouped by block (or CSV)
node src/index.js --subreddit relationship_advice --format md
node src/index.js --subreddit relationship_advice --format csv

# All default subreddits
node src/index.js
```

### CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `-s, --subreddit` | Subreddits (space-separated) | all from config.js |
| `--sort` | Sort type: hot, new, top | top |
| `-l, --limit` | Posts per subreddit | 25 |
| `-t, --timeframe` | Timeframe for top: hour, day, week, month, year, all | week |
| `--concurrency` | Parallel OpenAI requests (1–20) | 3 |
| `--min-score` | Skip posts below this upvote score | 0 |
| `--include` | Keep only posts with one of these words or phrases (space-separated) | — |
| `--exclude` | Drop posts with any of these words or phrases | — |
| `-f, --format` | Output format: json, csv, md | json |
| `--delay` | Pause between subreddit requests, ms | 1000 |
| `--cache` | Reuse fetched posts younger than this many minutes (0 = off) | 0 |
| `--no-classify` | Skip classification | false |
| `-q, --quiet` | Print errors only | — |
| `-v, --verbose` | Print debug details and per-subreddit statistics | — |

Options are checked before the first request: an unknown sort, timeframe or
format, or a limit outside 1–1000, stops the run with a clear message.

Keyword filters look at the title and the text, match whole words only
(`ex` does not match `next`) and run before classification, so a dropped
post costs no model call:

```bash
node src/index.js --exclude megathread "weekly thread" --include "first date"
```

### Reliability

- Requests that fail with 429 or a 5xx status are retried up to three times,
  waiting 1, 2 and 4 seconds.
- Posts that come back from several subreddits (crossposts) are kept once.
- The model's answer is accepted only with a known block number (1–10); the
  block name always comes from `src/config.js`.

## Tests

```bash
npm test
```

Uses the built-in `node:test` runner; no extra dependencies.

## LoveSeek Blocks

1. Signs they like you
2. Making the first move
3. First dates
4. Building a relationship
5. Conflicts and arguments
6. Breakups and divorce
7. Red flags (protecting yourself)
8. Sex and intimacy
9. Self-love and personal growth
10. Online dating and apps

## Output

Results are saved to `output/` with a timestamp in the filename. Choose the format with `--format`:

- `json` (default) — full structured data with metadata
- `csv` — flat table, handy for spreadsheets
- `md` — a Markdown report grouped by LoveSeek block, sorted by score, with summaries and content ideas; it opens with a table of posts, average and top score per block

After classification a per-block summary is also printed to the console.
