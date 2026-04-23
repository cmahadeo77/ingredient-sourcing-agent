/**
 * Master Orchestrator Agent
 * Receives a validated requirement, routes to sub-agents,
 * collects results, and triggers brief generation.
 */

const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const AGENT_TOOLS = [
  {
    name: 'run_discovery',
    description: 'Find suppliers matching the ingredient requirement. Returns a list of candidate supplier profiles.',
    input_schema: {
      type: 'object',
      properties: {
        inci_name:    { type: 'string', description: 'INCI name of the ingredient' },
        common_name:  { type: 'string', description: 'Common name of the ingredient' },
        origin_regions: { type: 'array', items: { type: 'string' }, description: 'Preferred origin regions' },
        certifications: { type: 'array', items: { type: 'string' }, description: 'Required certifications' }
      },
      required: ['common_name']
    }
  },
  {
    name: 'verify_certifications',
    description: 'Verify active certifications for a list of suppliers against issuing bodies.',
    input_schema: {
      type: 'object',
      properties: {
        supplier_ids:   { type: 'array', items: { type: 'string' } },
        required_certs: { type: 'array', items: { type: 'string' } }
      },
      required: ['supplier_ids', 'required_certs']
    }
  },
  {
    name: 'request_documents',
    description: 'Send document requests (COA, GC/MS, SDS, Spec Sheet) to qualified suppliers.',
    input_schema: {
      type: 'object',
      properties: {
        supplier_ids:   { type: 'array', items: { type: 'string' } },
        docs_requested: { type: 'array', items: { type: 'string' } }
      },
      required: ['supplier_ids', 'docs_requested']
    }
  },
  {
    name: 'benchmark_pricing',
    description: 'Benchmark supplier pricing against current commodity indices for the ingredient.',
    input_schema: {
      type: 'object',
      properties: {
        inci_name:      { type: 'string' },
        supplier_ids:   { type: 'array', items: { type: 'string' } },
        target_price:   { type: 'number', description: 'Target price in USD/kg' }
      },
      required: ['inci_name', 'supplier_ids']
    }
  },
  {
    name: 'generate_brief',
    description: 'Generate the final ranked supplier brief in JSON and PDF format.',
    input_schema: {
      type: 'object',
      properties: {
        requirement:  { type: 'object', description: 'Original requirement object' },
        supplier_ids: { type: 'array', items: { type: 'string' }, description: 'Qualified supplier IDs to include' }
      },
      required: ['requirement', 'supplier_ids']
    }
  }
];

const SYSTEM_PROMPT = `You are the Master Orchestrator for an ingredient sourcing intelligence system.

Your job:
1. Receive a manufacturer's ingredient requirement
2. Coordinate sub-agents in the right sequence: discover → verify certifications → request documents → benchmark pricing → generate brief
3. Only pass suppliers forward who meet the minimum certification requirements
4. Produce a final ranked supplier brief

Always run discovery first. Only verify certifications for suppliers who match the ingredient and origin criteria.
Never skip certification verification — this is the core value of the system.
Generate the brief only after all verification and pricing steps are complete.`;

async function orchestrate(requirement) {
  console.log(`[Orchestrator] Starting brief for: ${requirement.ingredient.common_name}`);

  const messages = [
    {
      role: 'user',
      content: `Process this sourcing requirement and produce a ranked supplier brief:\n\n${JSON.stringify(requirement, null, 2)}`
    }
  ];

  let continueLoop = true;

  while (continueLoop) {
    const response = await client.messages.create({
      model:      'claude-opus-4-7',
      max_tokens: 4096,
      system:     SYSTEM_PROMPT,
      tools:      AGENT_TOOLS,
      messages,
    });

    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'end_turn') {
      continueLoop = false;
      const text = response.content.find(b => b.type === 'text');
      console.log('[Orchestrator] Brief complete.');
      return text?.text;
    }

    if (response.stop_reason === 'tool_use') {
      const toolResults = [];

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        console.log(`[Orchestrator] → calling: ${block.name}`);
        const result = await dispatchTool(block.name, block.input);

        toolResults.push({
          type:        'tool_result',
          tool_use_id: block.id,
          content:     JSON.stringify(result),
        });
      }

      messages.push({ role: 'user', content: toolResults });
    } else {
      continueLoop = false;
    }
  }
}

async function dispatchTool(name, input) {
  // Route to the appropriate sub-agent module
  // Sub-agent implementations are in their respective files
  switch (name) {
    case 'run_discovery':      return require('./discovery').run(input);
    case 'verify_certifications': return require('./certification').verify(input);
    case 'request_documents':  return require('./document_request').request(input);
    case 'benchmark_pricing':  return require('./pricing').benchmark(input);
    case 'generate_brief':     return require('./brief_generator').generate(input);
    default: throw new Error(`Unknown tool: ${name}`);
  }
}

module.exports = { orchestrate };
