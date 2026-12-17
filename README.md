# Ingredient Sourcing Agent

> AI-powered multi-agent system for B2B ingredient sourcing — built for cosmetics manufacturers, soap makers, fragrance companies, and distributors.

Built by [Chris Mahadeo](https://cmahadeo77.github.io) | Arikina

---

## What It Does

Manufacturers submit a scoped ingredient requirement. The agent orchestrates discovery, certification verification, document collection, and pricing benchmarking — returning a ranked supplier brief ready to act on.

```
Requirements Intake
  └── Ingredient · Volume · Certifications · Origin · Application · Budget

         ▼  Master Orchestrator

  ┌─────────────────────────────────┐
  │  Discovery Agent                │  ← finds matching suppliers
  │  Certification Agent            │  ← verifies active certs
  │  Document Agent                 │  ← requests COA / spec / SDS
  │  Pricing Agent                  │  ← benchmarks against market
  └─────────────────────────────────┘

         ▼

  Ranked Supplier Brief (PDF + JSON)
  Scored on: cert validity · price · origin risk · lead time · doc readiness
```

---

## The Problem

The B2B ingredient sourcing market runs on email threads, trade show contacts, and broker relationships. No tool today:

- Verifies certifications in real time against issuing bodies
- Scopes supplier matching by application type (cosmetics vs. food vs. pharma requirements differ significantly)
- Produces a structured, scored supplier brief automatically

This agent does all three.

---

## Architecture

```
ingredient-sourcing-agent/
├── agents/
│   ├── orchestrator.js       # master agent — routes and coordinates
│   ├── discovery.js          # supplier discovery agent
│   ├── certification.js      # certification verification agent
│   ├── document_request.js   # COA / spec sheet / SDS request agent
│   └── pricing.js            # market benchmark agent
├── schemas/
│   ├── requirements.json     # intake requirement schema
│   ├── supplier_profile.json # standardized supplier record format
│   └── brief_output.json     # ranked brief output schema
├── ui/
│   └── intake_form.html      # manufacturer requirements intake form
├── examples/
│   └── castor_oil_brief.json # example: Organic Castor Oil sourcing brief
└── docs/
    ├── ARCHITECTURE.md
    ├── CERT_BODIES.md        # supported certification bodies
    └── SCORING.md            # scoring dimensions (methodology public, weights private)
```

---

## Supported Certification Bodies

| Certification | Body | Region |
|---|---|---|
| USDA Organic / NOP | USDA AMS | USA |
| Ecocert Organic | Ecocert | EU / Global |
| COSMOS Organic / Natural | COSMOS-standard AISBL | EU / Global |
| NATRUE | NATRUE | EU |
| Halal | Various (IFANCA, HFA, MUI) | Global |
| Kosher | Various (OU, OK, KOF-K) | Global |
| Vegan | Vegan Society | Global |
| Non-GMO Project Verified | Non-GMO Project | North America |
| ISO 22000 | ISO | Global |
| Fair Trade | Fair Trade USA / FLO | Global |

---

## Supplier Scoring Dimensions

Each supplier is scored across five dimensions. Weights are proprietary.

- **Certification Validity** — active cert confirmed against issuing body
- **Price Benchmark** — deviation from current commodity index
- **Origin Risk** — geopolitical, climate, and supply chain stability
- **Lead Time** — stated vs. verified fulfillment window
- **Document Readiness** — COA, GC/MS, SDS, spec sheet availability

---

## Example Output

```json
{
  "brief_id": "CST-2025-001",
  "ingredient": "Organic Castor Oil",
  "inci": "Ricinus Communis (Castor) Seed Oil",
  "requirement": {
    "volume_kg_month": 500,
    "certifications": ["USDA Organic", "Non-GMO", "Vegan"],
    "origin_preference": ["India"],
    "application": "cosmetics",
    "target_price_usd_kg": 3.50
  },
  "suppliers": [
    {
      "rank": 1,
      "name": "[Supplier Name]",
      "score": 91,
      "cert_verified": true,
      "price_usd_kg": 3.20,
      "lead_time_days": 21,
      "docs_available": ["COA", "GC/MS", "SDS", "Spec Sheet"],
      "origin": "Gujarat, India"
    }
  ]
}
```

---

## Status

_Last updated: December 2026_

`[x] Discovery Agent` — built: Brave Search discovery, page fetch and Claude supplier-profile extraction with de-duplication; live test pending
`[ ] Certification Agent` — in development
`[ ] Document Agent` — in development
`[ ] Pricing Agent` — in development
`[ ] Intake UI` — in development
`[ ] Brief Generator` — in development

---

## Stack

`Claude API (Anthropic)` · `Node.js` · `n8n` · `Web scraping` · `REST APIs`

---

## About

Built by Chris Mahadeo — payments strategy veteran (Visa, Mastercard) and founder of [Arikina](https://www.arikina.com), a B2B natural ingredients supplier. This project combines 15+ years of supply chain and partnership experience with AI agent architecture.

> The core certification registry, supplier scoring weights, and supplier network are proprietary and not included in this repository.

---

*© Arikina / Charasmatic Trading & Consulting Company. All rights reserved.*
