import type { Script } from './types'

const DB_NAME = 'teleprompter-libre'
const STORE = 'scripts'

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => {
        dbPromise = null
        reject(req.error)
      }
    })
  }
  return dbPromise
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        const req = fn(tx.objectStore(STORE))
        tx.oncomplete = () => resolve(req.result)
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
      }),
  )
}

export async function getAllScripts(): Promise<Script[]> {
  const all = await run<Script[]>('readonly', (s) => s.getAll() as IDBRequest<Script[]>)
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export function getScript(id: string): Promise<Script | undefined> {
  return run<Script | undefined>('readonly', (s) => s.get(id) as IDBRequest<Script | undefined>)
}

export async function saveScript(script: Script): Promise<void> {
  await run('readwrite', (s) => s.put(script))
}

export async function saveScripts(scripts: Script[]): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    for (const sc of scripts) store.put(sc)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deleteScript(id: string): Promise<void> {
  await run('readwrite', (s) => s.delete(id))
}

/** Pide al navegador que no borre los datos por falta de espacio. */
export function requestPersistence(): void {
  navigator.storage?.persist?.().catch(() => {})
}

export function newId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createScript(title = 'Guion sin título', content = ''): Script {
  const now = Date.now()
  return { id: newId(), title, content, createdAt: now, updatedAt: now }
}
