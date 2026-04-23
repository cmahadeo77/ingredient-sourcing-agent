/**
 * Supplier Extractor
 * Uses Claude to parse raw page text and search snippets into
 * structured supplier profiles matching our schema.
 */

const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const EXTRACTION_PROMPT = `You are a B2B ingredient sourcing analyst. Extract supplier information from the provided web content.

Return a JSON array of supplier objects. Each object must follow this structure exactly:
{
  "company_name": string,
  "website": string or null,
  "email": string or null,
  "phone": string or null,
  "country": string,
  "region": string or null,
  "city": string or null,
  "products": [{ "name": string, "details": string }],
  "certifications_mentioned": [string],
  "extraction_method_mentioned": string or null,
  "min_order_mentioned": string or null,
  "price_mentioned": string or null,
  "confidence": "high" | "medium" | "low"
}

Rules:
- Only include genuine B2B suppliers (manufacturers, exporters, wholesalers)
- Skip retailers, Amazon listings, blogs, and news articles
- confidence = "high" if company name + contact + product confirmed
- confidence = "low" if inferred from directory listing only
- If you cannot find any valid suppliers, return []
- Return ONLY the JSON array, no other text`;

/**
 * Extract structured supplier profiles from search results and page content.
 * @param {Array} searchResults - Array of { title, url, description } from search
 * @param {Array} pageContents  - Array of { url, text } from fetched pages
 * @param {string} ingredient   - Ingredient being searched
 * @returns {Array} Structured supplier profiles
 */
async function extractSuppliers(searchResults, pageContents, ingredient) {
  // Build a consolidated text block for Claude to parse
  const content = [
    `INGREDIENT: ${ingredient}\n`,
    '=== SEARCH RESULTS ===',
    ...searchResults.map((r, i) =>
      `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.description || ''}`
    ),
    '=== PAGE CONTENTS ===',
    ...pageContents
      .filter(p => p.text)
      .map(p => `URL: ${p.url}\n${p.text.slice(0, 3000)}`),
  ].join('\n\n');

  const response = await client.messages.create({
    model:      'claude-opus-4-7',
    max_tokens: 4096,
    messages: [
      { role: 'user', content: `${EXTRACTION_PROMPT}\n\n${content}` }
    ],
  });

  const text = response.content[0]?.text?.trim() || '[]';

  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Try to extract JSON array if Claude added any surrounding text
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      try { return JSON.parse(match[0]); } catch { return []; }
    }
    return [];
  }
}

/**
 * Deduplicate suppliers by company name (case-insensitive).
 */
function deduplicateSuppliers(suppliers) {
  const seen = new Set();
  return suppliers.filter(s => {
    const key = s.company_name?.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

module.exports = { extractSuppliers, deduplicateSuppliers };
