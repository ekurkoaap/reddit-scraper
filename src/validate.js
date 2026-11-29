const SORTS = ['hot', 'new', 'top'];
const TIMEFRAMES = ['hour', 'day', 'week', 'month', 'year', 'all'];
const FORMATS = ['json', 'csv', 'md', 'markdown'];

function positiveInt(name, value, { min = 1, max = Infinity } = {}) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    const range = max === Infinity ? `>= ${min}` : `${min}..${max}`;
    throw new Error(`--${name} must be an integer ${range}, got "${value}"`);
  }
  return n;
}

function oneOf(name, value, allowed) {
  const v = String(value).toLowerCase();
  if (!allowed.includes(v)) {
    throw new Error(`--${name} must be one of ${allowed.join(', ')}, got "${value}"`);
  }
  return v;
}

/** Checks the CLI options once, before any request is made, and returns them normalized. */
function validateOptions(opts) {
  return {
    sort: oneOf('sort', opts.sort, SORTS),
    timeframe: oneOf('timeframe', opts.timeframe, TIMEFRAMES),
    format: oneOf('format', opts.format || 'json', FORMATS),
    limit: positiveInt('limit', opts.limit, { max: 1000 }),
    concurrency: positiveInt('concurrency', opts.concurrency, { max: 20 }),
    minScore: positiveInt('min-score', opts.minScore, { min: 0 }),
  };
}

module.exports = { validateOptions, SORTS, TIMEFRAMES, FORMATS };
