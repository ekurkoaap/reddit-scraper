const OpenAI = require('openai');
const { BLOCKS, DEFAULTS } = require('./config');

function createOpenAIClient() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function buildBlockList() {
  return BLOCKS.map((b) => `${b.id}. ${b.name} — ${b.description}`).join('\n');
}

const SYSTEM_PROMPT = `You are a post classifier for the LoveSeek YouTube channel about romantic relationships.

You receive a Reddit post (title and body). Your task:
1. Determine which block (1-10) the post belongs to
2. Write a brief summary in Russian (2-3 sentences)
3. Suggest a YouTube content idea in Russian (1 sentence)

Blocks:
${buildBlockList()}

Respond STRICTLY in JSON format without markdown:
{"block": <number 1-10>, "block_name": "<block name>", "summary": "<summary in Russian>", "content_idea": "<YouTube content idea in Russian>"}`;

async function classifyPost(openai, post) {
  const userMessage = `Title: ${post.title}\n\nBody: ${post.selftext.slice(0, 2000)}`;

  const response = await openai.chat.completions.create({
    model: DEFAULTS.model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userMessage },
    ],
    max_tokens: DEFAULTS.maxTokens,
    temperature: 0.3,
  });

  const content = response.choices[0].message.content.trim();
  const result = parseClassification(content);
  if (!result) {
    console.error(`  Failed to parse GPT response for post ${post.id}:`, content);
  }
  return result;
}

/**
 * Reads the model's answer: tolerates a ```json fence around it, and rejects a block
 * number outside 1..BLOCKS.length; the block name is taken from config, not from the model.
 */
function parseClassification(content) {
  const unfenced = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let parsed;
  try {
    parsed = JSON.parse(unfenced);
  } catch {
    return null;
  }
  const block = BLOCKS.find((b) => b.id === Number(parsed.block));
  if (!block) return null;
  return { ...parsed, block: block.id, block_name: block.name };
}

async function classifyPosts(openai, posts, { concurrency = 3 } = {}) {
  const results = [];

  for (let i = 0; i < posts.length; i += concurrency) {
    const batch = posts.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (post) => {
        const classification = await classifyPost(openai, post);
        if (!classification) return null;

        return {
          id: post.id,
          subreddit: post.subreddit,
          title: post.title,
          score: post.score,
          url: post.url,
          block: classification.block,
          block_name: classification.block_name,
          summary: classification.summary,
          content_idea: classification.content_idea,
        };
      })
    );

    results.push(...batchResults.filter(Boolean));
    console.log(`  Classified ${Math.min(i + concurrency, posts.length)}/${posts.length} posts`);
  }

  return results;
}

module.exports = { createOpenAIClient, classifyPost, classifyPosts, parseClassification };
