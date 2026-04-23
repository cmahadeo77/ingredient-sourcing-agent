/**
 * Search Tool
 * Brave Search API wrapper — primary web search for supplier discovery.
 * Free tier: 2,000 queries/month. Sign up at search.brave.com/help/api
 */

const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));

const BRAVE_API_URL = 'https://api.search.brave.com/res/v1/web/search';

/**
 * Search the web for supplier information.
 * @param {string} query - Search query
 * @param {number} count - Number of results (max 20)
 * @returns {Array} Array of { title, url, description } results
 */
async function searchWeb(query, count = 10) {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY;
  if (!apiKey) throw new Error('BRAVE_SEARCH_API_KEY not set in environment');

  const url = `${BRAVE_API_URL}?q=${encodeURIComponent(query)}&count=${count}&search_lang=en`;

  const res = await fetch(url, {
    headers: {
      'Accept':              'application/json',
      'Accept-Encoding':     'gzip',
      'X-Subscription-Token': apiKey,
    }
  });

  if (!res.ok) throw new Error(`Brave Search error: ${res.status} ${res.statusText}`);

  const data = await res.json();
  const results = data.web?.results || [];

  return results.map(r => ({
    title:       r.title,
    url:         r.url,
    description: r.description,
    age:         r.age,
  }));
}

/**
 * Fetch and return raw text content from a supplier page.
 * Used to extract contact info, certifications, and product details.
 */
async function fetchPage(url, maxChars = 8000) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IngredientSourcingAgent/1.0)' },
      signal:  AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const html  = await res.text();
    // Strip tags and collapse whitespace
    const text  = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxChars);
    return text;
  } catch {
    return null;
  }
}

/**
 * Build targeted supplier search queries for an ingredient.
 */
function buildSupplierQueries({ common_name, inci_name, origin_regions = [], certifications = [] }) {
  const queries = [];
  const certStr = certifications.length ? certifications.slice(0, 2).join(' ') : 'organic';
  const origins = origin_regions.length ? origin_regions : ['India'];

  for (const origin of origins.slice(0, 2)) {
    queries.push(`${common_name} supplier ${origin} B2B wholesale ${certStr}`);
    queries.push(`${common_name} exporter ${origin} bulk cosmetic grade`);
  }

  if (inci_name) {
    queries.push(`"${inci_name}" supplier bulk wholesale`);
  }

  // Target known directories
  queries.push(`site:indiamart.com ${common_name} supplier organic bulk`);
  queries.push(`site:kompass.com ${common_name} manufacturer`);

  return queries;
}

module.exports = { searchWeb, fetchPage, buildSupplierQueries };
