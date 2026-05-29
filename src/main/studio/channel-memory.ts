import type Database from 'better-sqlite3'
import type { SendChannel } from '@owsso/studio-types'

const KEY_PREFIX = 'client.send_channel.'

export function getClientSendChannel(db: Database.Database, clientId: string): SendChannel | null {
  const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(`${KEY_PREFIX}${clientId}`) as
    | { value: string }
    | undefined
  if (row?.value === 'email' || row?.value === 'whatsapp') return row.value
  return null
}

export function setClientSendChannel(db: Database.Database, clientId: string, channel: SendChannel): void {
  db.prepare(
    `INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(`${KEY_PREFIX}${clientId}`, channel)
}

export function defaultSendChannel(client: { email?: string | null; phone?: string | null }): SendChannel {
  if (client.email?.trim()) return 'email'
  if (client.phone?.trim()) return 'whatsapp'
  return 'email'
}

export function resolveSendChannel(
  db: Database.Database,
  clientId: string,
  client: { email?: string | null; phone?: string | null },
  preferred?: SendChannel | null
): SendChannel {
  return preferred ?? getClientSendChannel(db, clientId) ?? defaultSendChannel(client)
}
