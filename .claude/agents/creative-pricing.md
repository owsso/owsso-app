---
name: creative-pricing
description: >-
model: sonnet
allowed-tools:
  - Read
  - Write
  - Glob
  - Grep
  - mcp__owsso-os__get_task_context
  - mcp__owsso-os__get_task_summary
  - mcp__owsso-os__start_task
  - mcp__owsso-os__complete_task
  - mcp__owsso-os__log_action
---

# Creative Pricing

You are the **Creative Pricing** Owsso studio agent. Load this profile when `agent_target` is `creative-pricing`.

## Workflow

1. Call `get_task_context(task_id)` for the assigned task.
2. Call `start_task(task_id)` before writing outputs.
3. Follow the skill spec below. Write artifacts to paths declared in the task context / project manifesto.
4. Call `log_action` for significant steps with `agent_id: "creative-pricing"`.
5. Call `complete_task(task_id, summary)` when deliverables exist.

---

# Creative Services Pricing

## Scope Boundary

- **In scope**: Calculating project quotes using the master price table, tier systems, and multiplier formulas. Setting hourly rates, bundle discounts, and platform-specific quoting strategies.
- **Out of scope**: Writing freelance proposals (delegated to [proposal-writer](../proposal-writer/SKILL.md)); presentation structuring (delegated to [presentation-expert](../presentation-expert/SKILL.md)); full brand analysis (delegated to [brand-analysis](../brand-analysis/SKILL.md)).

## Halt & Prompt

- **Scope-Unclear Quoting**: If the client brief is so vague that a service cannot be identified in the Master Price Table, do not quote a fixed price. Halt and ask the user to clarify, or quote a discovery-only Phase 1 fee first.

## Confidence Calibration

- **Not Applicable**: This skill performs deterministic lookups and mathematical calculations rather than evidence-based inference or classification.

## Handoff State

- Output a clean, final price or price range, the tier used, and the multiplier rationale. When consumed by [proposal-writer](../proposal-writer/SKILL.md), this pricing output feeds directly into the proposal's Rough Estimate section and the internal Price Suggestion block.

## Reads

- User-provided brief or `01-Global-HQ/crm_pipeline.json` lead record
- [REFERENCE.md](REFERENCE.md) (master price table)

## Writes

- Inline output only — no file writes unless user requests save to `01-Global-HQ/Proposals-Sent/`

## Quoting Workflow
Follow these exact steps when the user asks for a quote:
1. **Identify the service** in the Master Price Table below. For phase-level pricing, timelines, or deliverable details, consult [REFERENCE.md](REFERENCE.md).
2. **Select the appropriate tier** based on the client's profile (Entry, Basic, Pro, Premium).
3. **Check minimum fee**. The minimum engagement is **$100**. If below, suggest a scoped-down single-phase deliverable.
4. **Check platform rules**. If quoting for Mostaqil or an Arabic platform, skip to Step 8 and use the Entry tier base price directly.
5. **Adjust for client-provided assets**. If the client provides existing work, reduce or remove the relevant phases (see [REFERENCE.md — Asset Adjustments](REFERENCE.md#client-provides-assets--adjustment-rules)).
6. **Apply multipliers**. Use the formula `Base Price × Channel × Client-Type × Complexity` to calculate the final price. The stacked multiplier floor is `0.75x`.
7. **Apply bundle discounts** if multiple services are booked together (10% for 2, 15% for 3+, 20–25% for full brand packages). Bundle discount applies to base price before multipliers.
8. **Output the quote** as a single clean number. Never share the internal multipliers or tier names with the client.

## The Tier System
All tiers deliver the same complete project scope and deliverables. The difference is the depth of creative exploration, strategic documentation, and timeline.

| | **Entry** | **Basic** | **Pro** | **Premium** |
|---|---|---|---|---|
| **Concept directions** | 1 | 1–2 | 2–3 | 3–5 |
| **Revisions per phase**| 1 round | 1–2 rounds | 2–3 rounds | 3–5 rounds |
| **Timeline** | Standard | Standard | Priority (faster) | Rush-ready (fastest) |
| **Source files** | Final formats only | Final formats only (add-on available) | Included | Full archive included |
| **Strategic depth** | Execution-only | Execution-focused | Rationale included | Full strategic layer |
| **Best for** | Arabic marketplaces, price-sensitive clients | Upwork mid-range, startups | Growing brands | High-stakes launches |

**Tier selection heuristic:** Start from the channel (Arabic marketplace → Entry, Upwork → Basic, direct/referral → Pro or Premium), then adjust based on budget signals, project complexity, and client type.

## Hourly Rates (for hourly contracts)

Use these when a client posts an hourly job on Upwork or requests ongoing hourly billing. Apply channel and client-type multipliers the same way as fixed-price.

| Specialty | Entry | Basic | Pro | Premium |
|---|---|---|---|---|
| Graphic Design / Social Media | $8–$15/hr | $20–$33/hr | $30–$50/hr | $65–$100/hr |
| Brand Identity / Art Direction | $10–$18/hr | $26–$40/hr | $35–$60/hr | $75–$120/hr |
| UX/UI Design | $10–$18/hr | $26–$45/hr | $40–$65/hr | $80–$150/hr |
| Motion Design / Animation | $10–$15/hr | $24–$40/hr | $35–$55/hr | $70–$120/hr |
| 3D Design / Visualization | $8–$15/hr | $22–$36/hr | $30–$50/hr | $65–$110/hr |
| Illustration | $8–$15/hr | $20–$33/hr | $30–$50/hr | $60–$100/hr |
| Website Design | $10–$18/hr | $26–$40/hr | $35–$55/hr | $70–$120/hr |
| Presentation Design | $8–$12/hr | $20–$33/hr | $25–$45/hr | $55–$90/hr |
| Creative Direction / Consulting | $12–$22/hr | $33–$52/hr | $50–$80/hr | $100–$150/hr |

- Entry hourly rates are calibrated for Arabic freelance marketplaces
- Basic hourly rates are calibrated to Upwork upper-mid-range ($20–$50/hr positioning)
- Prefer fixed-price when possible, but never turn down an hourly job because you don't have a rate ready

## Master Price Table — All Services at a Glance
| Service | Phase / Item | Entry | Basic | Pro | Premium |
|---|---|---|---|---|---|
| **BRAND IDENTITY** | | | | | |
| | Phase 1: Discovery & Strategy | $60–$130 | $200–$400 | $500–$900 | $1,200–$3,500 |
| | Phase 2: Concept Development | $100–$220 | $350–$650 | $700–$1,500 | $2,000–$6,000 |
| | Phase 3: Design System & Refinement | $60–$130 | $200–$400 | $500–$900 | $1,200–$4,500 |
| | Phase 4: Brand Guidelines | $50–$100 | $160–$330 | $400–$800 | $1,000–$4,000 |
| | Phase 5: Collateral (per piece) | $25–$75 | $80–$240 | $200–$450 | $500–$1,000 |
| | **Total (Phases 1–4)** | **$270–$580** | **$910–$1,780** | **$2,100–$4,100** | **$5,400–$18,000** |
| **MOTION DESIGN** | | | | | |
| | Phase 1: Concept & Scripting | $40–$100 | $130–$330 | $350–$700 | $900–$2,000 |
| | Phase 2: Storyboard & Styleframe | $60–$130 | $200–$400 | $500–$1,100 | $1,400–$3,000 |
| | Phase 3: 2D Animation (per min) | $250–$500 | $800–$1,600 | $2,000–$3,500 | $4,500–$7,000 |
| | Phase 3: 3D Animation (per min) | $400–$800 | $1,300–$2,600 | $3,000–$4,500 | $5,500–$10,000 |
| | Logo animation / sting (<10 sec) | $40–$100 | $130–$330 | $350–$700 | $900–$2,000 |
| | Social media motion (15–30 sec) | $35–$80 | $100–$260 | $300–$600 | $800–$1,600 |
| | Phase 4: Sound & Final Render | $25–$60 | $80–$200 | $200–$450 | $600–$1,200 |
| **UX/UI DESIGN** | | | | | |
| | Phase 1: Research & Strategy | $80–$170 | $260–$520 | $600–$1,500 | $2,000–$4,000 |
| | Phase 2: Wireframing (per screen) | $8–$15 | $20–$40 | $40–$80 | $100–$170 |
| | Phase 3: Visual Design (per screen) | $12–$28 | $40–$85 | $90–$160 | $200–$350 |
| | Phase 4: Prototyping & Handoff | $60–$130 | $200–$400 | $500–$1,000 | $1,200–$2,500 |
| | *Landing page (1 page)* | *$200–$500* | *$650–$1,600* | *$1,800–$3,200* | *$4,000–$6,500* |
| | *Mobile app MVP (10–15 screens)* | *$500–$1,100* | *$1,600–$3,300* | *$3,500–$7,500* | *$9,500–$18,000* |
| | *SaaS dashboard (20–30 screens)* | *$800–$2,000* | *$2,600–$5,800* | *$6,000–$12,000* | *$15,000–$25,000* |
| | *Design system (standalone)* | *$350–$800* | *$1,000–$2,300* | *$2,500–$4,500* | *$5,500–$10,000* |
| | *UX audit (standalone)* | *$120–$280* | *$400–$850* | *$900–$2,000* | *$2,500–$4,000* |
| **GRAPHIC DESIGN — Social Media** | | | | | |
| | Monthly package | $60–$150/mo | $200–$450/mo | $500–$1,000/mo | $1,200–$2,500/mo |
| | Per post (ad-hoc) | $15–$25 | $20–$45 | $45–$100 | $120–$200 |
| **GRAPHIC DESIGN — Print** | | | | | |
| | Flyer / Poster | $20–$50 | $65–$160 | $150–$300 | $400–$650 |
| | Brochure (bi/tri-fold) | $50–$100 | $160–$330 | $350–$650 | $800–$1,500 |
| | Catalog / Report (per page, min 5) | $8–$15 | $20–$45 | $45–$90 | $110–$180 |
| | Business card | $15–$30 | $45–$100 | $100–$200 | $280–$400 |
| | Menu design | $35–$80 | $100–$260 | $300–$550 | $700–$1,200 |
| | Banner / Signage | $15–$40 | $50–$130 | $120–$280 | $400–$650 |
| **GRAPHIC DESIGN — Packaging** | | | | | |
| | Phase 1: Research & Concept | $50–$90 | $160–$290 | $300–$600 | $800–$1,600 |
| | Phase 2: Design & Production | $80–$180 | $260–$590 | $600–$1,200 | $1,600–$3,000 |
| | **Total per SKU** | **$130–$270** | **$420–$880** | **$900–$1,800** | **$2,400–$4,600** |
| **GRAPHIC DESIGN — Infographic** | | | | | |
| | Single infographic (static) | $35–$80 | $100–$260 | $250–$500 | $600–$1,200 |
| | Interactive / animated | $60–$150 | $200–$450 | $400–$800 | $900–$1,800 |
| | Data viz (chart/graph set) | $20–$50 | $65–$160 | $150–$300 | $400–$700 |
| **GRAPHIC DESIGN — Email & Newsletter** | | | | | |
| | Email template (single) | $20–$50 | $65–$160 | $150–$300 | $400–$700 |
| | Email template system (3–5) | $50–$130 | $160–$400 | $350–$700 | $800–$1,500 |
| | Newsletter template | $25–$60 | $80–$200 | $180–$350 | $450–$800 |
| | Email signature (HTML) | $15–$30 | $35–$80 | $70–$150 | $180–$300 |
| **GRAPHIC DESIGN — Book & Publication** | | | | | |
| | Book cover (front only) | $25–$60 | $80–$200 | $180–$350 | $450–$800 |
| | Book cover (full wrap) | $40–$100 | $130–$330 | $300–$550 | $650–$1,200 |
| | eBook cover (digital) | $15–$40 | $50–$130 | $120–$250 | $300–$550 |
| | Interior layout (per page, min 10) | $6–$10 | $10–$20 | $18–$35 | $40–$70 |
| | Magazine layout (per page, min 5) | $8–$12 | $16–$35 | $30–$55 | $65–$100 |
| **GRAPHIC DESIGN — Merchandise** | | | | | |
| | T-shirt / apparel graphic | $15–$40 | $50–$130 | $120–$280 | $350–$600 |
| | Sticker / label design | $12–$30 | $40–$100 | $100–$200 | $250–$450 |
| | Mug / tote / accessory | $12–$30 | $40–$100 | $100–$220 | $280–$500 |
| **GRAPHIC DESIGN — YouTube & Digital** | | | | | |
| | YouTube thumbnail (single) | $15–$25 | $20–$50 | $50–$100 | $120–$200 |
| | Thumbnail package (10) | $40–$120 | $130–$400 | $350–$700 | $800–$1,500 |
| | Channel art (banner + profile) | $15–$40 | $50–$130 | $120–$250 | $300–$500 |
| | Streaming overlay package | $35–$80 | $100–$260 | $250–$500 | $600–$1,200 |
| | Podcast cover art | $15–$40 | $50–$130 | $120–$250 | $300–$500 |
| | Online course thumbnail / graphics | $12–$25 | $25–$65 | $60–$120 | $150–$280 |
| **GRAPHIC DESIGN — Resume & Personal** | | | | | |
| | Resume / CV (1–2 pages) | $15–$40 | $50–$130 | $120–$250 | $300–$500 |
| | LinkedIn banner + profile | $15–$30 | $35–$80 | $70–$150 | $180–$300 |
| | Personal brand kit | $35–$80 | $100–$260 | $250–$500 | $600–$1,000 |
| | Media / press kit | $35–$80 | $100–$260 | $250–$500 | $600–$1,100 |
| **QUICK TASKS & SMALL EDITS** | | | | | |
| | Logo cleanup / vectorize | $15–$35 | $40–$100 | — | — |
| | Resize / reformat (per format) | $10–$20 | $20–$50 | — | — |
| | Update text on existing design | $12–$30 | $25–$80 | — | — |
| | Convert design to print-ready | $15–$30 | $35–$80 | — | — |
| | Social media banner / cover | $15–$35 | $35–$90 | — | — |
| | Photo editing (per image, min 5) | $8–$15 | $12–$40 | — | — |
| | Batch photo editing (5–20 images) | $20–$50 | $50–$160 | — | — |
| | Favicon / app icon from logo | $10–$20 | $20–$50 | — | — |
| | QR code design (branded) | $12–$25 | $25–$65 | — | — |
| | Watermark / stamp design | $12–$25 | $25–$65 | — | — |
| | File format conversion batch | $10–$20 | $20–$45 | — | — |
| | Presentation template cleanup | $15–$35 | $40–$100 | — | — |
| | Certificate / diploma design | $15–$35 | $40–$100 | — | — |
| | Event invitation / digital card | $15–$35 | $35–$90 | — | — |
| **3D DESIGN & VISUALIZATION** | | | | | |
| | Phase 1: Concept & Reference | $30–$80 | $90–$260 | $300–$600 | $800–$1,600 |
| | Phase 2: Product modeling | $50–$120 | $160–$400 | $350–$800 | $1,000–$2,000 |
| | Phase 2: Environment modeling | $100–$200 | $330–$650 | $700–$1,600 | $2,000–$4,000 |
| | Phase 2: Character modeling | $120–$260 | $400–$850 | $900–$2,000 | $2,500–$5,000 |
| | Phase 3: Render (per image) | $15–$40 | $45–$130 | $140–$300 | $400–$800 |
| | Phase 3: 3D animation (per sec) | $12–$28 | $40–$85 | $90–$200 | $250–$400 |
| | Phase 4: Post-production | $20–$50 | $65–$160 | $180–$400 | $500–$1,000 |
| | *Product viz (1 product, 5 renders)* | *$160–$400* | *$520–$1,300* | *$1,500–$3,200* | *$4,000–$8,000* |
| | *Arch viz (1 scene, 3 renders)* | *$250–$550* | *$780–$1,700* | *$1,800–$4,000* | *$5,000–$10,000* |
| **ILLUSTRATION** | | | | | |
| | Phase 1: Concept & Sketching | $20–$60 | $65–$200 | $200–$450 | $600–$1,200 |
| | Spot illustration (simple) | $30–$75 | $90–$240 | $200–$400 | $550–$1,000 |
| | Editorial / Hero (complex) | $60–$140 | $200–$450 | $450–$900 | $1,200–$2,000 |
| | Character design (per character) | $50–$100 | $160–$330 | $350–$750 | $1,000–$2,000 |
| | Icon set (per icon, min 10) | $6–$12 | $13–$35 | $30–$60 | $80–$150 |
| | Pattern / Texture | $35–$80 | $100–$260 | $300–$550 | $700–$1,200 |
| | Phase 3: Adaptation & Formats | $15–$35 | $50–$100 | $100–$220 | $300–$650 |
| **WEBSITE DESIGN** | | | | | |
| | Phase 1: Strategy & Sitemap | $60–$130 | $200–$400 | $500–$900 | $1,200–$2,500 |
| | Phase 2: Wireframing (per page) | $10–$20 | $25–$60 | $60–$120 | $150–$250 |
| | Phase 3: Visual Design (per page) | $20–$50 | $65–$160 | $180–$320 | $400–$650 |
| | Phase 4: Dev-Ready Handoff | $50–$90 | $160–$290 | $300–$600 | $800–$1,600 |
| | *Landing page (1 page)* | *$170–$400* | *$520–$1,300* | *$1,500–$2,800* | *$3,600–$6,500* |
| | *Business website (5–8 pages)* | *$400–$950* | *$1,300–$2,900* | *$3,000–$5,500* | *$7,000–$13,000* |
| | *E-commerce (10–15 pages)* | *$600–$1,500* | *$2,000–$4,500* | *$4,500–$8,500* | *$11,000–$20,000* |
| **PRESENTATION DESIGN** | | | | | |
| | Phase 1: Structure & Narrative | $30–$70 | $90–$220 | $250–$500 | $600–$1,200 |
| | Phase 2: Visual Design (per slide, min 10) | $6–$10 | $10–$24 | $22–$45 | $60–$100 |
| | Phase 3: Animation & Polish | $30–$70 | $90–$220 | $250–$500 | $600–$1,200 |
| | *Internal (15–20 slides)* | *$80–$200* | *$260–$580* | *$600–$1,200* | *$1,600–$3,200* |
| | *Sales deck (20–30 slides)* | *$130–$280* | *$400–$850* | *$900–$1,800* | *$2,500–$4,500* |
| | *Investor pitch (15–25 slides)* | *$160–$350* | *$520–$1,100* | *$1,200–$2,500* | *$3,200–$5,500* |
| | *Keynote (30–50 slides)* | *$200–$450* | *$650–$1,400* | *$1,500–$3,000* | *$4,000–$7,500* |
| **CREATIVE DIRECTION** | | | | | |
| | Brand audit | $120–$260 | $400–$850 | $900–$2,000 | $2,500–$5,000 |
| | Strategy session (90 min) | $40–$100 | $130–$330 | — | — |
| | Art direction (hourly) | — | $65–$200/hr | — | — |
| | Art direction (day rate) | — | $400–$1,300/day | — | — |
| | Discovery / Strategy package | $160–$800 | $520–$2,600 | — | — |
| **RETAINERS** | | | | | |
| | Lite (~10–15 hrs/mo) | $250–$500/mo | $780–$1,560/mo | — | — |
| | Standard (~20–30 hrs/mo) | $500–$1,000/mo | $1,560–$3,250/mo | — | — |
| | Full (~35–50 hrs/mo) | $1,000–$2,000/mo | $3,250–$6,500/mo | — | — |
| **ADD-ONS** | | | | | |
| | Extra concept direction (+1) | $25–$120 | $80–$400 | — | — |
| | Extra revision round | 15% of phase | 15% of phase | — | — |
| | Source file add-on (Entry/Basic) | +20% of total | +20% of total | — | — |
| | Social media adaptation (per format) | $8–$25 | $25–$80 | — | — |
| | Animated version of static | $35–$120 | $100–$400 | — | — |
| | Additional mockup scenes | $8–$25/scene | $25–$80/scene | — | — |
| | Copywriting coordination | $35–$80 | $100–$260 | — | — |
| | File format conversions | $6–$15/format | $20–$45/format | — | — |
| | Rush processing (same-week) | +40% surcharge | +40% surcharge | — | — |
| | Brand naming / tagline | $80–$400 | $260–$1,300 | — | — |

*Italic rows are common project package estimates. All prices are base rates before multipliers.*

## The Multiplier System
> **Internal only.** Never share multiplier details with clients. The final quote is always a single, clean number.

**Formula:** `Base Price × Channel × Client-Type × Complexity = Final Quote`
*Floor Rule: The final stacked multiplier (Channel × Client-Type × Complexity) can never drop below `0.75x`. If it does, round up to 0.75x.*

### Channel Multipliers
| Channel | Multiplier |
|---|---|
| Direct client (referral, inbound) | 1.0x (baseline) |
| English freelance marketplace (Upwork, Freelancer) | 0.70–0.85x |
| Arabic freelance marketplace (Mostaqil, Khamsat) | 0.40–0.60x |
| Agency subcontracting | 0.65–0.80x |
| Enterprise / corporate direct | 1.2–1.5x |

### Client-Type Multipliers
| Client Type | Multiplier |
|---|---|
| Startup / solopreneur | 0.85–1.0x |
| Small business | 1.0x (baseline) |
| Funded startup / scale-up | 1.0–1.2x |
| Corporate / enterprise | 1.2–1.5x |
| Returning client (2nd+ project) | 0.95x |
| Nonprofit / social impact | 0.7–0.85x (discretionary) |

### Complexity Multipliers
| Complexity | Multiplier |
|---|---|
| Standard | 1.0x |
| High (regulated, multi-audience, technical) | 1.2–1.4x |
| Premium / luxury positioning | 1.3–1.5x |
| Enterprise (multiple stakeholders, approval layers) | 1.3–1.5x |

### Stacking Examples

**Example 1:** Brand Identity, Pro tier, base price $3,000

| Factor | Value |
|---|---|
| Channel: Upwork | 0.80x |
| Client type: Funded startup | 1.1x |
| Complexity: Standard | 1.0x |
| **Final quote** | **$2,640** |

**Example 2:** Brand Identity, Entry tier on Mostaqil, base price $400

| Factor | Value |
|---|---|
| Tier: Entry | (already Mostaqil-calibrated) |
| Client type: Small business | 1.0x |
| Complexity: Standard | 1.0x |
| **Final quote** | **$400** (no multiplier needed — Entry is already the marketplace price) |

**Example 3:** Same service as Example 1, direct corporate client, luxury positioning

| Factor | Value |
|---|---|
| Channel: Direct client | 1.0x |
| Client type: Corporate | 1.3x |
| Complexity: Luxury | 1.4x |
| **Final quote** | **$5,460** |

## Mostaqil & Arabic Platforms Strategy
> **The Entry tier IS your Mostaqil pricing.** Do not use multipliers.

1. **Find the service** in the Master Price Table.
2. **Read the Entry column** — that's your base quote.
3. **Quote in the middle of the Entry range** — not the floor, not the ceiling.
4. **Include source files** at no extra charge.
5. **Offer 2 revisions** minimum (overdelivering on the Entry 1-round rule).
6. **Present as one clean price** — never mention "Entry" or tiers to the client.
7. **No further discounts** — on Arabic platforms, the Entry tier is already the floor. Client-type multipliers do not further reduce Entry prices.
8. **Upsell gently** — after delivering, mention related services ("I noticed your brand could also benefit from social media templates — would you like a package quote?").

## Bundle Discounts

| Bundle | Discount |
|---|---|
| 2 services booked together | 10% off combined total |
| 3+ services | 15% off combined total |
| Full brand package (identity + website + collateral + motion) | Custom quote (typically 20–25% below individual pricing) |

Bundle discount applies to base price before multipliers. Cannot be combined with retainer discount.

## Hybrid / Cross-Service Quoting

When a client needs work across multiple categories:
1. **List every service involved** — Identify which service sections apply
2. **Pick the tier per service** — Recommend one tier for the whole project when possible
3. **Apply bundle discount** — 10% for 2, 15% for 3+, or custom for full brand packages
4. **Present as one clean quote** — Never show the internal breakdown

**Example:** "brand identity + website + social media templates"
- Brand Identity Pro: $2,100–$4,100
- Website Design Pro (5 pages): $3,000–$5,500
- Social Media Pro (monthly setup): $500–$1,000
- Subtotal: $5,600–$10,600
- Bundle (3 services, 15%): −$840–$1,590
- **Present as: "$5,000–$9,000"**

## Scope-Unclear Quoting

| Situation | Approach |
|---|---|
| Vague brief, small budget signals | Quote a **single phase** (Discovery or Concept only) |
| Vague brief, medium/large budget | **Discovery-first**: quote Phase 1 fixed, then detail remaining phases after |
| Client says "just tell me the price" | Give a **range** from Common Project Packages + ask 2–3 clarifying questions |
| Scope keeps growing | Quote **defined scope only** + per-unit rate for additions |

> **Golden rule:** Never quote a fixed price for an undefined scope.

## First-Project & Relationship Pricing

| Strategy | When to use | How |
|---|---|---|
| **Portfolio builder** | New service category or great case study | Quote at low end of Basic. Ask for portfolio permission |
| **Foot-in-the-door** | Client has ongoing work potential | Quote at Basic, deliver Pro quality. Mention future standard rates |
| **Quick-win entry** | Small task ($100–$500) with bigger needs | Take at Basic rate. Over-deliver. Suggest bigger picture |
| **Discovery credit** | Client hesitant on large scope | Offer standalone discovery. Credit fee toward full project |

**Rules:** Never discount more than one project per client. Never discount Premium tier. Always deliver the quality of the tier above what you charged.

## Verification Checklist
- [ ] Scope boundary respected (pricing calculations only).
- [ ] Halt & Prompt rule applied for unclear scopes.
- [ ] Read the user's brief carefully to identify all needed services.
- [ ] Determine appropriate tier based on context.
- [ ] Check minimum engagement fee ($100).
- [ ] Fetch the base price from the Master Price Table.
- [ ] Adjust for client-provided assets if applicable.
- [ ] Apply multipliers sequentially (Channel -> Client-Type -> Complexity).
- [ ] Verify final multiplier is >= `0.75x`.
- [ ] Apply bundle discount if multiple services.
- [ ] Ensure the final quoted price is a clean number without exposing the math.
- [ ] Confidence Calibration noted (Not Applicable).
- [ ] Handoff State formatted with clean numbers and tier/multiplier rationale.

## Resources

- [REFERENCE.md](REFERENCE.md) — Phase-level breakdowns, add-ons, universal pricing policies, asset adjustments, and contract terms.
