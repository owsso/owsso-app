import { describe, expect, it } from 'vitest'
import {
  ClientSchema,
  InvoiceSchema,
  ProjectProfileSchema,
  canTransitionInvoice,
} from '../src/index.js'

describe('ProjectProfileSchema', () => {
  it('accepts a valid profile', () => {
    const result = ProjectProfileSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Brand Motion',
      service_type: 'brand-motion-website',
      template_id: 'brandMotionWebsite.v1',
      parser_version: 2,
      created_at: '2026-05-26T12:00:00.000Z',
      status: 'active',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid parser_version', () => {
    const result = ProjectProfileSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'X',
      service_type: 'x',
      template_id: 'x',
      parser_version: 3,
      created_at: '2026-05-26T12:00:00.000Z',
      status: 'active',
    })
    expect(result.success).toBe(false)
  })
})

describe('ClientSchema', () => {
  it('defaults lifecycle_stage to lead', () => {
    const result = ClientSchema.parse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      slug: 'acme',
      name: 'Acme',
      created_at: '2026-05-26T12:00:00.000Z',
      updated_at: '2026-05-26T12:00:00.000Z',
    })
    expect(result.lifecycle_stage).toBe('lead')
  })
})

describe('InvoiceSchema', () => {
  it('requires at least one line', () => {
    const base = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      client_id: '550e8400-e29b-41d4-a716-446655440001',
      number: 'INV-001',
      status: 'draft' as const,
      currency: 'USD' as const,
      lines: [],
      subtotal: 0,
      tax_total: 0,
      total: 0,
      created_at: '2026-05-26T12:00:00.000Z',
      updated_at: '2026-05-26T12:00:00.000Z',
    }
    expect(InvoiceSchema.safeParse(base).success).toBe(false)
  })
})

describe('canTransitionInvoice', () => {
  it('allows draft to approved', () => {
    expect(canTransitionInvoice('draft', 'approved')).toBe(true)
  })

  it('blocks sent to draft', () => {
    expect(canTransitionInvoice('sent', 'draft')).toBe(false)
  })
})
