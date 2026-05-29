export type SendChannel = 'email' | 'whatsapp'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmailForMailto(email: string | null | undefined): boolean {
  if (!email?.trim()) return false
  return EMAIL_RE.test(email.trim())
}

export function normalizePhoneForWhatsApp(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null
  const digits = phone.replace(/[^\d+]/g, '')
  if (digits.length < 8) return null
  return digits.startsWith('+') ? digits.slice(1) : digits
}

export function buildMailtoUri(args: {
  email: string
  subject: string
  body: string
}): string {
  const email = args.email.trim()
  if (!isValidEmailForMailto(email)) {
    throw new Error('STUDIO_INVALID_EMAIL')
  }
  const params = new URLSearchParams()
  params.set('subject', args.subject)
  params.set('body', args.body)
  return `mailto:${encodeURIComponent(email)}?${params.toString()}`
}

export function buildWhatsAppUri(args: { phone: string; text: string }): string {
  const normalized = normalizePhoneForWhatsApp(args.phone)
  if (!normalized) throw new Error('STUDIO_INVALID_PHONE')
  return `https://wa.me/${normalized}?text=${encodeURIComponent(args.text)}`
}

export function buildSendNotificationUri(
  channel: SendChannel,
  client: { email?: string | null; phone?: string | null },
  message: { subject: string; body: string }
): string {
  if (channel === 'email') {
    if (!client.email) throw new Error('STUDIO_CLIENT_NO_EMAIL')
    return buildMailtoUri({ email: client.email, subject: message.subject, body: message.body })
  }
  if (!client.phone) throw new Error('STUDIO_CLIENT_NO_PHONE')
  return buildWhatsAppUri({ phone: client.phone, text: `${message.subject}\n\n${message.body}` })
}
