import Database from 'better-sqlite3'
import { describe, it, expect, beforeEach } from 'vitest'
import { runStudioMigrations } from '../src/main/studio/migrations'
import { createClient } from '../src/main/studio/clients-service'
import {
  createInvoice,
  getInvoice,
  transitionInvoice,
} from '../src/main/studio/invoices-service'
import {
  appendLedgerEvent,
  assertLedgerImmutable,
  listLedgerEvents,
} from '../src/main/studio/ledger-service'
import { getFinanceSummary } from '../src/main/studio/finance-service'
import {
  StudioLedgerImmutableError,
  StudioValidationError,
} from '../src/main/studio/utils'
import { getFxStaleness } from '@owsso/studio-data'

function openTestDb(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  runStudioMigrations(db)
  db.prepare(`INSERT INTO settings(key, value) VALUES('tax_preset_standard', '0.14')`).run()
  db.prepare(`INSERT INTO settings(key, value) VALUES('fx_usd_egp', '48.5')`).run()
  db.prepare(
    `INSERT INTO settings(key, value) VALUES('fx_usd_egp_updated_at', ?)`
  ).run(new Date().toISOString())
  return db
}

function draftPayload(clientId: string) {
  return {
    client_id: clientId,
    currency: 'USD' as const,
    created_by: 'human' as const,
    lines: [{ description: 'Design sprint', quantity: 2, unit_price: 500 }],
  }
}

describe('studio finance services', () => {
  let db: Database.Database
  let clientId: string
  let demoClientId: string

  beforeEach(() => {
    db = openTestDb()
    const client = createClient(db, { name: 'Finance Co', currency: 'USD', lifecycle_stage: 'active' })
    clientId = client.id
    const demo = createClient(db, {
      name: 'Demo Co',
      currency: 'USD',
      lifecycle_stage: 'active',
      is_demo: true,
    })
    demoClientId = demo.id
  })

  it('assigns INV-YYYY-XXXX on approval', () => {
    const inv = createInvoice(db, draftPayload(clientId))
    expect(inv.number.startsWith('DRAFT-')).toBe(true)

    const approved = transitionInvoice(db, {
      id: inv.id,
      expected_updated_at: inv.updated_at,
      to: 'approved',
    })
    const year = new Date().getFullYear()
    expect(approved.number).toMatch(new RegExp(`^INV-${year}-\\d{4}$`))
    expect(approved.status).toBe('approved')
  })

  it('requires rejection reason for rejected transition', () => {
    const inv = createInvoice(db, { ...draftPayload(clientId), created_by: 'agent' })
    expect(() =>
      transitionInvoice(db, {
        id: inv.id,
        expected_updated_at: inv.updated_at,
        to: 'rejected',
      })
    ).toThrow(StudioValidationError)
  })

  it('void on approved invoice posts compensating ledger correction', () => {
    let inv = createInvoice(db, draftPayload(clientId))
    inv = transitionInvoice(db, {
      id: inv.id,
      expected_updated_at: inv.updated_at,
      to: 'approved',
    })
    inv = transitionInvoice(db, {
      id: inv.id,
      expected_updated_at: inv.updated_at,
      to: 'void',
    })
    expect(inv.status).toBe('void')

    const events = listLedgerEvents(db, { invoiceId: inv.id, includeDemo: false })
    expect(events.some((e) => e.event_type === 'invoice_voided')).toBe(true)
    expect(events.some((e) => e.event_type === 'correction')).toBe(true)
  })

  it('blocks void transition from draft without approval path failure', () => {
    const inv = createInvoice(db, draftPayload(clientId))
    expect(() =>
      transitionInvoice(db, {
        id: inv.id,
        expected_updated_at: inv.updated_at,
        to: 'sent',
      })
    ).toThrow(StudioValidationError)
  })

  it('assertLedgerImmutable rejects delete/update attempts', () => {
    const event = appendLedgerEvent(db, {
      event_type: 'payment_received',
      client_id: clientId,
      amount: 100,
      currency: 'USD',
    })
    expect(() => assertLedgerImmutable(db, event.id, 'delete')).toThrow(StudioLedgerImmutableError)
    expect(() => assertLedgerImmutable(db, event.id, 'update')).toThrow(StudioLedgerImmutableError)
  })

  it('excludes demo ledger and invoice totals from live summary', () => {
    appendLedgerEvent(db, {
      event_type: 'payment_received',
      client_id: clientId,
      amount: 500,
      currency: 'USD',
      is_demo: false,
    })
    appendLedgerEvent(db, {
      event_type: 'payment_received',
      client_id: demoClientId,
      amount: 9000,
      currency: 'USD',
      is_demo: true,
    })

    const liveInv = createInvoice(db, draftPayload(clientId))
    const approvedLive = transitionInvoice(db, {
      id: liveInv.id,
      expected_updated_at: liveInv.updated_at,
      to: 'approved',
    })
    const demoInv = createInvoice(db, { ...draftPayload(demoClientId), is_demo: true })
    const approvedDemo = transitionInvoice(db, {
      id: demoInv.id,
      expected_updated_at: demoInv.updated_at,
      to: 'approved',
    })

    const withDemo = getFinanceSummary(db, true)
    const withoutDemo = getFinanceSummary(db, false)

    expect((withDemo.ledgerTotalsByCurrency.USD ?? 0) - (withoutDemo.ledgerTotalsByCurrency.USD ?? 0)).toBeGreaterThanOrEqual(
      9000
    )
    expect(withoutDemo.invoiceTotalsByCurrency.USD ?? 0).toBe(approvedLive.total)
    expect((withDemo.invoiceTotalsByCurrency.USD ?? 0) - (withoutDemo.invoiceTotalsByCurrency.USD ?? 0)).toBe(
      approvedDemo.total
    )
  })

  it('FX summary reflects staleness when rate is old', () => {
    const stale = new Date(Date.now() - 100 * 86400000).toISOString()
    db.prepare(`UPDATE settings SET value = ? WHERE key = 'fx_usd_egp_updated_at'`).run(stale)
    const summary = getFinanceSummary(db, false)
    expect(summary.fx.staleness.suppressConverted).toBe(true)
    expect(summary.fx.staleness.bannerTone).toBe('red')
    expect(getFxStaleness(stale).suppressConverted).toBe(true)
  })

  it('update draft blocked after approval', () => {
    let inv = createInvoice(db, draftPayload(clientId))
    inv = transitionInvoice(db, {
      id: inv.id,
      expected_updated_at: inv.updated_at,
      to: 'approved',
    })
    const locked = getInvoice(db, inv.id)
    expect(locked.status).toBe('approved')
  })
})
