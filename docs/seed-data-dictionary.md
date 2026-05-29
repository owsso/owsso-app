# Seed Data Dictionary (IMP-S-04)

> Demo fixture: `fixtures/studio-demo-seed.json` · Scripts: `npm run seed:studio`, `seed:compliance`

## Clients (10)

| Slug | Name | Lifecycle | Currency | Notes |
| ---- | ---- | --------- | -------- | ----- |
| helio-apps | Helio Apps | active | USD | Real Drive path (when root set) |
| nova-coffee | Nova Coffee | active | EGP | `name_ar` subtitle demo |
| lumen-tea | Lumen Tea Co. | active | USD | Real Drive path |
| arcadia-group | Arcadia Group | proposal | USD | Virtual |
| northwind | Northwind Studio | active | USD | Virtual |
| atlas-creative | Atlas Creative | nurture | EGP | Virtual |
| meridian-hotel | Meridian Hotel | qualified | EGP | Virtual |
| personal | Personal | active | USD | Personal projects bucket |
| sandbox-demo | Sandbox (Demo) | active | USD | Purple sandbox |
| studio-internal | Owsso Internal | active | USD | Dogfood |

## Projects (10)

| Slug | Client | Status | Personal | Drive link |
| ---- | ------ | ------ | -------- | ---------- |
| helio-command-panel | Helio Apps | active | no | **Real** |
| nova-rebrand | Nova Coffee | active | no | **Real** |
| lumen-motion | Lumen Tea | active | no | **Real** |
| arcadia-pitch | Arcadia | lead | no | Virtual |
| northwind-brand-app | Northwind | active | no | Virtual |
| atlas-delivery | Atlas | paused | no | Virtual |
| meridian-refresh | Meridian | lead | no | Virtual |
| motion-reel | Personal | active | yes | Virtual |
| side-brand-lab | Personal | active | yes | Virtual |
| sandbox | Sandbox | active | yes | Virtual · `is_sandbox` |

## Compliance settings (`seed:compliance`)

| Key | Purpose |
| --- | ------- |
| legal_entity_name | Operator legal name |
| legal_entity_trn | Masked TRN placeholder |
| tax_preset_standard | 14% flat preset |
| fx_usd_egp | Manual FX rate |
| show_demo_data | Home master toggle default |
| font_family | UI font picker default |

## Re-run behavior

- `seed:studio` wipes **only** `is_demo=1` rows before insert.
- Live (non-demo) rows are never deleted.
- `--scale=N` duplicates projects for perf fixtures (IMP-S-01 / IMP-R-02).
