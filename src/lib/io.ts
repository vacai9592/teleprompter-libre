import { createScript, newId } from './db'
import type { Script } from './types'
import { slugify } from './text'

const APP = 'teleprompter-libre'
const VERSION = 1

/** Descarga un Blob como archivo. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function stamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function exportScriptTxt(s: Script): void {
  downloadBlob(new Blob([s.content], { type: 'text/plain;charset=utf-8' }), `${slugify(s.title)}.txt`)
}

export function exportScriptJson(s: Script): void {
  const data = { app: APP, version: VERSION, scripts: [s] }
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${slugify(s.title)}.json`)
}

export function exportAllJson(scripts: Script[]): void {
  const data = { app: APP, version: VERSION, exportedAt: new Date().toISOString(), scripts }
  downloadBlob(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    `guiones-${stamp()}.json`,
  )
}

export function exportAllTxt(scripts: Script[]): void {
  const body = scripts.map((s) => `### ${s.title}\n\n${s.content.trim()}\n`).join('\n')
  downloadBlob(new Blob([body], { type: 'text/plain;charset=utf-8' }), `guiones-${stamp()}.txt`)
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

function toScript(v: unknown): Script | null {
  if (!isRecord(v)) return null
  const content = typeof v.content === 'string' ? v.content : typeof v.text === 'string' ? v.text : null
  if (content === null) return null
  const title = typeof v.title === 'string' && v.title.trim() ? v.title.trim() : 'Guion importado'
  const now = Date.now()
  return {
    id: newId(), // siempre id nuevo: importar nunca pisa un guion existente
    title,
    content,
    createdAt: typeof v.createdAt === 'number' ? v.createdAt : now,
    updatedAt: now,
  }
}

/**
 * Lee archivos .txt o .json y devuelve los guiones encontrados.
 * - .txt: un guion; el título es el nombre del archivo. Si tiene encabezados
 *   "### Título" (formato de "Exportar todos .txt"), se separa en varios.
 * - .json: un guion, una lista de guiones o un respaldo { scripts: [...] }.
 */
export async function importFiles(files: FileList | File[]): Promise<{ scripts: Script[]; errors: string[] }> {
  const scripts: Script[] = []
  const errors: string[] = []

  for (const file of Array.from(files)) {
    const name = file.name
    const lower = name.toLowerCase()
    try {
      const text = await file.text()
      if (lower.endsWith('.json')) {
        const data: unknown = JSON.parse(text)
        const list = Array.isArray(data) ? data : isRecord(data) && Array.isArray(data.scripts) ? data.scripts : [data]
        const parsed = list.map(toScript).filter((s): s is Script => s !== null)
        if (!parsed.length) errors.push(`${name}: no tiene guiones válidos`)
        scripts.push(...parsed)
      } else if (lower.endsWith('.txt') || file.type.startsWith('text/')) {
        scripts.push(...parseTxt(text, name.replace(/\.[^.]+$/, '')))
      } else {
        errors.push(`${name}: solo se aceptan .txt o .json`)
      }
    } catch {
      errors.push(`${name}: no se pudo leer`)
    }
  }
  return { scripts, errors }
}

function parseTxt(text: string, fallbackTitle: string): Script[] {
  const clean = text.replace(/\r\n?/g, '\n')
  if (/^### .+$/m.test(clean) && clean.trimStart().startsWith('### ')) {
    const parts = clean.split(/^### (.+)$/m).slice(1)
    const out: Script[] = []
    for (let i = 0; i < parts.length; i += 2) {
      out.push(createScript(parts[i].trim() || fallbackTitle, (parts[i + 1] ?? '').trim()))
    }
    if (out.length) return out
  }
  return [createScript(fallbackTitle || 'Guion importado', clean.trim())]
}
