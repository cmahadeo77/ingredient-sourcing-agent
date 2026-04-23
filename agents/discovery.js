/**
 * Discovery Agent
 * Finds candidate suppliers matching an ingredient requirement.
 * Queries trade directories and supplier databases.
 *
 * Note: Proprietary supplier network and scoring weights
 * are loaded from the private sourcing-core module when available.
 */

const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const DISCOVERY_TOOLS = [
  {
    name: 'search_trade_directory',
    description: 'Search a B2B trade directory for suppliers of a specific ingredient',
    input_schema: {
      type: 'object',
      properties: {
        query:     { type: 'string' },
        directory: { type: 'string', enum: ['indiaMart', 'kompass', 'thomasNet', 'alibaba'] },
        region:    { type: 'string' }
      },
      required: ['query', 'directory']
    }
  },
  {
    name: 'search_web',
    description: 'Search the web for suppliers, industry associations, or trade publications',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string' }
      },
      required: ['query']
    }
  },
  {
    name: 'lookup_supplier_profile',
    description: 'Retrieve a known supplier profile from the internal network',
    input_schema: {
      type: 'object',
      properties: {
        company_name: { type: 'string' },
        country:      { type: 'string' }
      },
      required: ['company_name']
    }
  }
];

async function run({ inci_name, common_name, origin_regions = [], certifications = [] }) {
  console.log(`[Discovery] Searching for: ${common_name}`);

  const prompt = `Find B2B suppliers for the following ingredient:
- Ingredient: ${common_name} (${inci_name || 'INCI not specified'})
- Origin preference: ${origin_regions.join(', ') || 'any'}
- Required certifications: ${certifications.join(', ') || 'none specified'}

Search trade directories and the web. Return a list of candidate suppliers with:
company name, country, website, contact email if available, and any certification information found.
Return at least 5 candidates if possible.`;

  const messages = [{ role: 'user', content: prompt }];
  const suppliers = [];

  let continueLoop = true;

  while (continueLoop) {
    const response = await client.messages.create({
      model:      'claude-opus-4-7',
      max_tokens: 2048,
      tools:      DISCOVERY_TOOLS,
      messages,
    });

    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'end_turn') {
      continueLoop = false;
    } else if (response.stop_reason === 'tool_use') {
      const toolResults = [];
      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;
        const result = await executeDiscoveryTool(block.name, block.input);
        toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(result) });
      }
      messages.push({ role: 'user', content: toolResults });
    } else {
      continueLoop = false;
    }
  }

  const finalText = messages.at(-1)?.content?.find?.(b => b.type === 'text')?.text || '';
  console.log(`[Discovery] Found candidates. Raw response length: ${finalText.length}`);

  // Return raw for orchestrator to process
  return { status: 'complete', raw: finalText, supplier_candidates: suppliers };
}

async function executeDiscoveryTool(name, input) {
  // Placeholder implementations — wire to actual APIs in production
  switch (name) {
    case 'search_trade_directory':
      return { message: `Searched ${input.directory} for "${input.query}"`, results: [] };
    case 'search_web':
      return { message: `Web search: "${input.query}"`, results: [] };
    case 'lookup_supplier_profile':
      return { message: `Looked up: ${input.company_name}`, profile: null };
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

module.exports = { run };
