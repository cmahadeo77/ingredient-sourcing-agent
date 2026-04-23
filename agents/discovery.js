/**
 * Discovery Agent
 * Finds candidate suppliers matching an ingredient requirement.
 *
 * Flow:
 *   1. Build targeted search queries for the ingredient + origin + certs
 *   2. Run queries via Brave Search API
 *   3. Fetch top supplier pages
 *   4. Claude extracts structured supplier profiles from raw content
 *   5. Deduplicate and return ranked candidates
 */

const { searchWeb, fetchPage, buildSupplierQueries } = require('../tools/search');
const { extractSuppliers, deduplicateSuppliers }     = require('../tools/extractor');

const MAX_QUERIES       = 4;   // Search queries to run
const RESULTS_PER_QUERY = 8;   // Results per query
const MAX_PAGES_TO_FETCH = 10; // Pages to fetch for deep extraction

async function run({ inci_name, common_name, origin_regions = [], certifications = [] }) {
  console.log(`\n[Discovery] Starting for: ${common_name}`);
  console.log(`[Discovery] Origins: ${origin_regions.join(', ') || 'any'}`);
  console.log(`[Discovery] Certs required: ${certifications.join(', ') || 'none'}`);

  // 1. Build queries
  const queries = buildSupplierQueries({ common_name, inci_name, origin_regions, certifications })
    .slice(0, MAX_QUERIES);

  console.log(`[Discovery] Running ${queries.length} search queries...`);

  // 2. Run searches in parallel
  const searchResultSets = await Promise.allSettled(
    queries.map(q => searchWeb(q, RESULTS_PER_QUERY))
  );

  const allResults = searchResultSets
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value);

  // Deduplicate by URL
  const seenUrls = new Set();
  const uniqueResults = allResults.filter(r => {
    if (seenUrls.has(r.url)) return false;
    seenUrls.add(r.url);
    return true;
  });

  console.log(`[Discovery] ${uniqueResults.length} unique search results found`);

  // 3. Filter to likely supplier pages and fetch content
  const supplierLikeUrls = uniqueResults
    .filter(r => isLikelySupplierPage(r))
    .slice(0, MAX_PAGES_TO_FETCH);

  console.log(`[Discovery] Fetching ${supplierLikeUrls.length} supplier pages...`);

  const pageContents = await Promise.all(
    supplierLikeUrls.map(async r => ({
      url:  r.url,
      text: await fetchPage(r.url),
    }))
  );

  // 4. Extract structured suppliers via Claude
  console.log(`[Discovery] Extracting supplier profiles...`);
  const extracted = await extractSuppliers(uniqueResults, pageContents, common_name);

  // 5. Deduplicate and enrich
  const suppliers = deduplicateSuppliers(extracted).map((s, i) => ({
    supplier_id:  `DISC-${Date.now()}-${i}`,
    discovered_at: new Date().toISOString(),
    source:       'web_search',
    status:       'discovered',
    ...s,
  }));

  console.log(`[Discovery] Found ${suppliers.length} unique supplier candidates`);

  return {
    status:     'complete',
    ingredient: common_name,
    count:      suppliers.length,
    suppliers,
  };
}

/**
 * Heuristic filter — likely supplier/exporter pages worth fetching.
 */
function isLikelySupplierPage({ url, title = '', description = '' }) {
  const text = `${url} ${title} ${description}`.toLowerCase();

  const SUPPLIER_SIGNALS = [
    'supplier', 'exporter', 'manufacturer', 'wholesale',
    'bulk', 'b2b', 'indiamart', 'kompass', 'alibaba',
    'exporters', 'manufacturers', 'distributor'
  ];

  const NOISE_SIGNALS = [
    'amazon.com', 'ebay.com', 'etsy.com', 'walmart.com',
    'youtube.com', 'wikipedia.org', 'reddit.com',
    'healthline', 'webmd', 'blog', '/news/', 'recipe'
  ];

  const hasSignal = SUPPLIER_SIGNALS.some(s => text.includes(s));
  const isNoise   = NOISE_SIGNALS.some(s => text.includes(s));

  return hasSignal && !isNoise;
}

module.exports = { run };
