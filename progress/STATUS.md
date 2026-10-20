# Status - ingredient-sourcing-agent

_Last reviewed: 2026-10-20_

Multi-agent system that turns a scoped ingredient requirement into a ranked supplier brief (discovery, cert verification, document collection, pricing).

## Components

| Component | State | Notes |
|---|---|---|
| orchestrator.js | Built | Routes to sub-agents via Claude tool use |
| discovery.js + tools/search.js + tools/extractor.js | Built, awaiting live test | Needs `BRAVE_SEARCH_API_KEY` to run `node run_example.js` |
| schemas/requirements.json, supplier_profile.json | Done | 19-field intake schema |
| certification.js | Not started | USDA Organic / Ecocert verification |
| document_request.js | Not started | COA / spec / SDS requests |
| pricing.js | Not started | Commodity benchmark |
| Brief output (PDF + JSON) + intake UI | Not started | `brief_output.json`, `ui/intake_form.html` referenced in README |

## Known gaps

- README architecture lists `certification.js`, `document_request.js`, `pricing.js`, `schemas/brief_output.json`, `ui/intake_form.html`, and docs (`ARCHITECTURE.md`, `CERT_BODIES.md`, `SCORING.md`) that are not built yet.
- Blocked: live discovery test needs a Brave Search API key.

## Next up

See **M1 - Live discovery test** in [ROADMAP.md](ROADMAP.md).
