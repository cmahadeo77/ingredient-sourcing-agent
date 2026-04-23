/**
 * Example runner — Organic Castor Oil sourcing brief
 * Usage: ANTHROPIC_API_KEY=xxx BRAVE_SEARCH_API_KEY=xxx node run_example.js
 */

require('dotenv').config();
const { run } = require('./agents/discovery');
const fs = require('fs');

const requirement = {
  ingredient: {
    common_name: 'Castor Oil',
    inci_name:   'Ricinus Communis (Castor) Seed Oil',
    category:    'carrier_oil',
  },
  volume:       { quantity_kg: 500, frequency: 'monthly' },
  application:  'cosmetics',
  certifications: ['USDA_Organic', 'Non_GMO_Project', 'Vegan'],
  origin:       { preferred_regions: ['India'] },
  quality: {
    extraction_method: ['cold_pressed'],
    docs_required: ['COA', 'GC_MS', 'SDS'],
  },
  commercial: {
    target_price_usd_kg: 3.50,
    max_price_usd_kg:    4.25,
  }
};

(async () => {
  console.log('=== Ingredient Sourcing Agent — Discovery Run ===\n');

  const result = await run({
    common_name:    requirement.ingredient.common_name,
    inci_name:      requirement.ingredient.inci_name,
    origin_regions: requirement.origin.preferred_regions,
    certifications: requirement.certifications,
  });

  console.log('\n=== RESULTS ===');
  console.log(`Suppliers found: ${result.count}`);

  result.suppliers.forEach((s, i) => {
    console.log(`\n[${i + 1}] ${s.company_name}`);
    console.log(`    Country: ${s.country || 'unknown'}`);
    console.log(`    Website: ${s.website || 'not found'}`);
    console.log(`    Email:   ${s.email   || 'not found'}`);
    console.log(`    Certs:   ${s.certifications_mentioned?.join(', ') || 'none listed'}`);
    console.log(`    Confidence: ${s.confidence}`);
  });

  // Save to file
  const outFile = `examples/discovery_result_${Date.now()}.json`;
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
  console.log(`\nFull results saved to: ${outFile}`);
})();
