const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.join(__dirname, '..', 'output');

function ensureOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
}

function saveResults(data, prefix = 'scrape') {
  ensureOutputDir();

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `${prefix}_${timestamp}.json`;
  const filepath = path.join(OUTPUT_DIR, filename);

  fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8');
  return filepath;
}

const LEVELS = { quiet: 0, info: 1, debug: 2 };
let currentLevel = LEVELS.info;

/** Sets how much is printed: 'quiet' (errors only), 'info' (default) or 'debug'. */
function setLogLevel(name) {
  if (!(name in LEVELS)) throw new Error(`Unknown log level: ${name}`);
  currentLevel = LEVELS[name];
}

function log(message, level = 'info') {
  if (LEVELS[level] > currentLevel) return;
  const time = new Date().toLocaleTimeString();
  console.log(`[${time}] ${message}`);
}

function debug(message) {
  log(message, 'debug');
}

function csvEscape(value) {
  const str = value == null ? '' : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function saveCsv(posts, prefix = 'scrape') {
  ensureOutputDir();

  const columns = ['id', 'subreddit', 'block', 'block_name', 'score', 'title', 'summary', 'content_idea', 'url'];
  const header = columns.join(',');
  const rows = posts.map((p) => columns.map((c) => csvEscape(p[c])).join(','));
  const csv = [header, ...rows].join('\n');

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filepath = path.join(OUTPUT_DIR, `${prefix}_${timestamp}.csv`);
  fs.writeFileSync(filepath, csv, 'utf-8');
  return filepath;
}

function summarizeByBlock(posts) {
  const byBlock = new Map();
  for (const p of posts) {
    const key = p.block ?? 'unclassified';
    if (!byBlock.has(key)) {
      byBlock.set(key, { block: p.block, block_name: p.block_name || 'Unclassified', posts: [] });
    }
    byBlock.get(key).posts.push(p);
  }
  return [...byBlock.values()].sort((a, b) => b.posts.length - a.posts.length);
}

function saveMarkdownReport(output, prefix = 'scrape') {
  ensureOutputDir();

  const { metadata, posts } = output;
  const groups = summarizeByBlock(posts);

  const lines = [];
  lines.push(`# LoveSeek scrape report — ${metadata.date}`);
  lines.push('');
  lines.push(`- Subreddits: ${metadata.subreddits.join(', ')}`);
  lines.push(`- Total posts: ${metadata.total_posts}`);
  lines.push(`- Sort: ${metadata.sort} (${metadata.timeframe}), model: ${metadata.model}`);
  lines.push('');
  lines.push('## Posts by block');
  lines.push('');
  lines.push('| Block | Posts | Avg score | Top score |');
  lines.push('|-------|-------|-----------|-----------|');
  for (const g of groups) {
    const scores = g.posts.map((p) => p.score || 0);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    lines.push(`| ${g.block_name} | ${g.posts.length} | ${avg} | ${Math.max(0, ...scores)} |`);
  }
  lines.push('');
  for (const g of groups) {
    lines.push(`### ${g.block_name} — ${g.posts.length} post(s)`);
    lines.push('');
    for (const p of g.posts.sort((a, b) => (b.score || 0) - (a.score || 0))) {
      lines.push(`- **[${p.title}](${p.url})** (r/${p.subreddit}, ${p.score} pts)`);
      if (p.summary) lines.push(`  - ${p.summary}`);
      if (p.content_idea) lines.push(`  - 💡 ${p.content_idea}`);
    }
    lines.push('');
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filepath = path.join(OUTPUT_DIR, `${prefix}_${timestamp}.md`);
  fs.writeFileSync(filepath, lines.join('\n'), 'utf-8');
  return filepath;
}

function printBlockSummary(posts, logFn = log) {
  const groups = summarizeByBlock(posts);
  logFn('Summary by block:');
  for (const g of groups) {
    logFn(`  ${String(g.posts.length).padStart(3)} × ${g.block_name}`);
  }
}

module.exports = {
  saveResults,
  saveCsv,
  saveMarkdownReport,
  summarizeByBlock,
  printBlockSummary,
  log,
  debug,
  setLogLevel,
  OUTPUT_DIR,
};
