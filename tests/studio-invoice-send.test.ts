import Database from 'better-sqlite3'
import { describe, it, expect, beforeEach } from 'vitest'
import { runStudioMigrations } from '../src/main/studio/migrations'
import { createClient } from '../src/main/studio/clients-service'
import { createInvoice, transitionInvoice } from '../src/main/studio/invoices-service'
import {
  markInvoicePaid,
  sendInvoiceNotification,
  StudioNotificationError,
} from '../src/main/studio/invoice-send-service'
import { setClientSendChannel, getClientSendChannel } from '../src/main/studio/channel-memory'
import { exportStudioSnapshot } from '../src/main/studio/snapshot-export'
import { buildAgentContextPack, AGENT_CONTEXT_PACK_TOKEN_CAP } from '@owsso/studio-data'
import { renderInvoiceHtml } from '../src/main/studio/invoice-template'

function openTestDb(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  runStudioMigrations(db)
  db.prepare(`INSERT INTO settings(key, value) VALUES('tax_preset_standard', '0.14')`).run()
  db.prepare(`INSERT INTO settings(key, value) VALUES('legal_entity_name', 'Owsso Studio LLC')`).run()
  return db
}

describe('studio invoice send (Phase G)', () => {
  let db: Database.Database
  let clientId: string

  beforeEach(() => {
    db = openTestDb()
    const client = createClient(db, {
      name: 'Send Co',
      currency: 'USD',
      lifecycle_stage: 'active',
      email: 'billing@sendco.test',
      phone: '+201001234567',
    })
    clientId = client.id
  })

  it('HTML template includes invoice number with readable contrast structure', () => {
    const html = renderInvoiceHtml({
      number: 'INV-2026-0001',
      status: 'approved',
      issued_at: new Date().toISOString(),
      client_name: 'Send Co',
      legal_entity_name: 'Owsso Studio LLC',
      legal_entity_trn: null,
      currency: 'USD',
      subtotal: 1000,
      tax_total: 140,
      total: 1140,
      tax_rate: 0.14,
      lines: [
        {
          id: '00000000-0000-4000-8000-000000000001',
          description: 'Design',
          quantity: 1,
          unit_price: 1000,
          tax_rate: null,
          currency: 'USD',
        },
      ],
      notes: null,
    })
    expect(html).toContain('INV-2026-0001')
    expect(html).toContain('#111827')
    expect(html).toContain('Owsso Studio LLC')
  })

  it('send flow transitions to sent and remembers channel', async () => {
    let inv = createInvoice(db, {
      client_id: clientId,
      currency: 'USD',
      created_by: 'human',
      lines: [{ description: 'Work', quantity: 1, unit_price: 500 }],
    })
    inv = transitionInvoice(db, { id: inv.id, expected_updated_at: inv.updated_at, to: 'approved' })

    const fakePdf = Buffer.from('%PDF-test')
    const result = await sendInvoiceNotification(db, {
      invoiceId: inv.id,
      expected_updated_at: inv.updated_at,
      channel: 'email',
      openExternal: async () => {},
      pdfDeps: {
        generateBuffer: async () => fakePdf,
        writeLocal: () => '/tmp/local.pdf',
        writeDrive: () => '/tmp/drive.pdf',
      },
    })

    expect(result.invoice.status).toBe('sent')
    expect(result.channel).toBe('email')
    expect(getClientSendChannel(db, clientId)).toBe('email')
  })

  it('send fails with invalid email on mailto channel', async () => {
    db.prepare(`UPDATE clients SET email = 'invalid' WHERE id = ?`).run(clientId)
    let inv = createInvoice(db, {
      client_id: clientId,
      currency: 'USD',
      created_by: 'human',
      lines: [{ description: 'Work', quantity: 1, unit_price: 500 }],
    })
    inv = transitionInvoice(db, { id: inv.id, expected_updated_at: inv.updated_at, to: 'approved' })

    await expect(
      sendInvoiceNotification(db, {
        invoiceId: inv.id,
        expected_updated_at: inv.updated_at,
        channel: 'email',
        openExternal: async () => {},
        pdfDeps: {
          generateBuffer: async () => Buffer.from('pdf'),
          writeLocal: () => '/tmp/x.pdf',
        },
      })
    ).rejects.toThrow(StudioNotificationError)
  })

  it('local PDF write failure surfaces STUDIO_PDF_LOCAL_FAILED', async () => {
    let inv = createInvoice(db, {
      client_id: clientId,
      currency: 'USD',
      created_by: 'human',
      lines: [{ description: 'Work', quantity: 1, unit_price: 500 }],
    })
    inv = transitionInvoice(db, { id: inv.id, expected_updated_at: inv.updated_at, to: 'approved' })

    await expect(
      sendInvoiceNotification(db, {
        invoiceId: inv.id,
        expected_updated_at: inv.updated_at,
        channel: 'email',
        openExternal: async () => {},
        pdfDeps: {
          generateBuffer: async () => Buffer.from('pdf'),
          writeLocal: () => {
            throw new Error('EACCES')
          },
        },
      })
    ).rejects.toThrow(/STUDIO_PDF_LOCAL_FAILED/)
  })

  it('completes billing loop through paid', () => {
    let inv = createInvoice(db, {
      client_id: clientId,
      currency: 'USD',
      created_by: 'agent',
      lines: [{ description: 'Agent work', quantity: 2, unit_price: 400 }],
    })
    inv = transitionInvoice(db, { id: inv.id, expected_updated_at: inv.updated_at, to: 'approved' })
    inv = transitionInvoice(db, { id: inv.id, expected_updated_at: inv.updated_at, to: 'sent' })
    const paid = markInvoicePaid(db, { id: inv.id, expected_updated_at: inv.updated_at })
    expect(paid.invoice.status).toBe('paid')
    expect(paid.celebrate).toBe(true)
  })

  it('snapshot export redacts PII by default', () => {
    createInvoice(db, {
      client_id: clientId,
      currency: 'USD',
      created_by: 'human',
      lines: [{ description: 'Work', quantity: 1, unit_price: 100 }],
    })
    const snap = exportStudioSnapshot(db, false)
    const client = (snap.clients as Record<string, unknown>[])[0]
    expect(client.name).toBe('[redacted]')
    setClientSendChannel(db, clientId, 'whatsapp')
    const verbose = exportStudioSnapshot(db, true)
    expect((verbose.clients as Record<string, unknown>[])[0].name).not.toBe('[redacted]')
  })
})

describe('agent context pack token budget', () => {
  it('stays within 8k tokens with large roadmap excerpt', () => {
    const db = openTestDb()
    const client = createClient(db, { name: 'Ctx Co', currency: 'USD', lifecycle_stage: 'active' })
    const projectId = crypto.randomUUID()
    db.prepare(
      `INSERT INTO projects (id, client_id, name, slug, status, is_demo, is_personal, folder_missing, created_at, updated_at)
       VALUES (?, ?, 'Ctx Project', 'ctx', 'active', 0, 0, 0, datetime('now'), datetime('now'))`
    ).run(projectId, client.id)

    const huge = 'Roadmap line.\n'.repeat(20000)
    const pack = buildAgentContextPack(db, {
      project_id: projectId,
      tracker_summary: 'Tracker summary',
      roadmap_excerpt: huge,
      manifesto_excerpt: huge,
    })
    expect(pack.token_estimate).toBeLessThanOrEqual(AGENT_CONTEXT_PACK_TOKEN_CAP)
    expect(pack.truncated).toBe(true)
  })
})
