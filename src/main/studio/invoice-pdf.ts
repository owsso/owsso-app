import { app, BrowserWindow } from 'electron'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderInvoiceHtml, type InvoiceTemplateData } from './invoice-template'

export async function printHtmlToPdf(html: string): Promise<Buffer> {
  const win = new BrowserWindow({
    show: false,
    webPreferences: { offscreen: true },
  })
  try {
    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
    const pdf = await win.webContents.printToPDF({
      printBackground: true,
      margins: { marginType: 'custom', top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 },
    })
    return Buffer.from(pdf)
  } finally {
    win.destroy()
  }
}

export async function generateInvoicePdfBuffer(data: InvoiceTemplateData): Promise<Buffer> {
  const html = renderInvoiceHtml(data)
  return printHtmlToPdf(html)
}

export function getLocalInvoicePdfDir(): string {
  const dir = join(app.getPath('userData'), 'data', 'invoices')
  mkdirSync(dir, { recursive: true })
  return dir
}

export function writeLocalInvoicePdf(number: string, buffer: Buffer): string {
  const safeName = number.replace(/[^\w.-]+/g, '_')
  const path = join(getLocalInvoicePdfDir(), `${safeName}.pdf`)
  writeFileSync(path, buffer)
  return path
}

export function resolveDriveInvoicesDir(projectsRoot: string): string {
  const normalized = projectsRoot.replace(/\\/g, '/').replace(/\/$/, '')
  const base = normalized.replace(/\/03-Projects$/i, '')
  return join(base, '00-Admin', 'invoices')
}

export function writeDriveInvoicePdf(projectsRoot: string, number: string, buffer: Buffer): string {
  const dir = resolveDriveInvoicesDir(projectsRoot)
  mkdirSync(dir, { recursive: true })
  const safeName = number.replace(/[^\w.-]+/g, '_')
  const path = join(dir, `${safeName}.pdf`)
  writeFileSync(path, buffer)
  return path
}
