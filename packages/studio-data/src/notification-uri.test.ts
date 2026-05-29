import { describe, it, expect } from 'vitest'
import {
  buildMailtoUri,
  buildWhatsAppUri,
  isValidEmailForMailto,
  buildSendNotificationUri,
} from '../src/notification-uri.js'

describe('notification uri router', () => {
  it('builds mailto with encoded subject and body', () => {
    const uri = buildMailtoUri({
      email: 'client@example.com',
      subject: 'Invoice INV-2026-0001',
      body: 'Please review',
    })
    expect(uri.startsWith('mailto:')).toBe(true)
    expect(uri).toContain('subject=')
    expect(uri).toContain('body=')
  })

  it('rejects invalid email for mailto', () => {
    expect(() =>
      buildMailtoUri({ email: 'not-an-email', subject: 'Hi', body: 'Test' })
    ).toThrow('STUDIO_INVALID_EMAIL')
    expect(isValidEmailForMailto('bad@')).toBe(false)
  })

  it('builds wa.me link from phone digits', () => {
    const uri = buildWhatsAppUri({ phone: '+20 100 123 4567', text: 'Invoice ready' })
    expect(uri).toMatch(/^https:\/\/wa\.me\/201001234567\?text=/)
  })

  it('routes email channel to mailto', () => {
    const uri = buildSendNotificationUri(
      'email',
      { email: 'a@b.co', phone: '+1234567890' },
      { subject: 'Invoice', body: 'Body' }
    )
    expect(uri.startsWith('mailto:')).toBe(true)
  })

  it('throws when whatsapp selected but phone missing', () => {
    expect(() =>
      buildSendNotificationUri('whatsapp', { email: 'a@b.co', phone: null }, { subject: 'X', body: 'Y' })
    ).toThrow('STUDIO_CLIENT_NO_PHONE')
  })
})
