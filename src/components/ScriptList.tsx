import { useCallback, useEffect, useRef, useState } from 'react'
import type { Route } from '../hooks/useHashRoute'
import { createScript, deleteScript, getAllScripts, saveScript, saveScripts } from '../lib/db'
import { exportAllJson, exportAllTxt, exportScriptJson, exportScriptTxt, importFiles } from '../lib/io'
import { countWords, estimateDuration, formatDate } from '../lib/text'
import type { Script } from '../lib/types'
import { Button, ConfirmDialog, Icon, IconButton, Sheet, SheetItem, useToast } from './ui'

const EXAMPLE = `Hola, bienvenido a Teleprompter Libre.

Este es un guion de ejemplo para que pruebes cómo funciona.

Toca la pantalla para pausar o seguir. Desliza hacia arriba o hacia abajo para mover el texto.

Con los botones de más y menos cambias la velocidad. En ajustes puedes cambiar el tamaño de la letra, los colores y activar el modo espejo.

Cuando estés listo, entra al modo grabación: verás tu cámara frontal y el guion arriba, cerca del lente, para que mires a la cámara mientras lees.

Todo se guarda solo en tu celular. Sin cuentas, sin anuncios y sin pagar.`

export function ScriptList({ navigate }: { navigate: (r: Route) => void }) {
  const [scripts, setScripts] = useState<Script[] | null>(null)
  const [menuFor, setMenuFor] = useState<Script | null>(null)
  const [toDelete, setToDelete] = useState<Script | null>(null)
  const [ioOpen, setIoOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  const reload = useCallback(() => {
    getAllScripts()
      .then(setScripts)
      .catch(() => {
        setScripts([])
        toast('No se pudo abrir el almacenamiento del navegador.')
      })
  }, [toast])

  useEffect(reload, [reload])

  const create = async (title?: string, content?: string) => {
    const s = createScript(title, content)
    await saveScript(s)
    navigate({ name: 'edit', id: s.id })
  }

  const duplicate = async (s: Script) => {
    const copy = createScript(`${s.title} (copia)`, s.content)
    await saveScript(copy)
    setMenuFor(null)
    toast('Guion duplicado')
    reload()
  }

  const remove = async (s: Script) => {
    await deleteScript(s.id)
    setToDelete(null)
    toast('Guion borrado')
    reload()
  }

  const onImport = async (files: FileList | null) => {
    if (!files?.length) return
    const { scripts: found, errors } = await importFiles(files)
    if (found.length) await saveScripts(found)
    if (fileRef.current) fileRef.current.value = ''
    setIoOpen(false)
    reload()
    if (found.length) {
      toast(`${found.length} ${found.length === 1 ? 'guion importado' : 'guiones importados'}${errors.length ? ` · ${errors.length} con error` : ''}`)
    } else {
      toast(errors[0] ?? 'No se encontró ningún guion')
    }
  }

  return (
    <div className="app-bg min-h-dvh px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <header className="mx-auto mb-6 flex max-w-xl items-center justify-between">
        <div>
          <h1 className="neon-text text-3xl font-black tracking-tight">Teleprompter</h1>
          <p className="text-sm text-white/50">Libre · sin anuncios · sin cuentas</p>
        </div>
        <IconButton icon="dots" label="Importar y exportar" onClick={() => setIoOpen(true)} />
      </header>

      <main className="mx-auto max-w-xl">
        {scripts === null ? null : scripts.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <div className="mb-5 flex size-20 items-center justify-center rounded-3xl bg-neon-purple/15 text-neon-cyan ring-1 ring-neon-purple/40">
              <Icon name="text" className="size-10" />
            </div>
            <h2 className="text-xl font-bold">Aún no tienes guiones</h2>
            <p className="mt-2 max-w-xs text-white/60">Crea el primero o prueba con uno de ejemplo.</p>
            <div className="mt-6 grid w-full max-w-xs gap-3">
              <Button variant="secondary" onClick={() => create('Guion de ejemplo', EXAMPLE)}>
                Probar con un ejemplo
              </Button>
              <Button variant="ghost" icon="upload" onClick={() => fileRef.current?.click()}>
                Importar .txt o .json
              </Button>
            </div>
          </div>
        ) : (
          <ul className="grid gap-3">
            {scripts.map((s) => (
              <li
                key={s.id}
                className="rounded-3xl border border-white/8 bg-card/80 p-4 shadow-[0_0_40px_-24px_var(--color-neon-purple)]"
              >
                <button
                  type="button"
                  className="block w-full text-left"
                  onClick={() => navigate({ name: 'edit', id: s.id })}
                >
                  <h2 className="truncate text-lg font-bold">{s.title || 'Sin título'}</h2>
                  <p className="mt-0.5 text-xs text-white/50">
                    {countWords(s.content)} palabras · ~{estimateDuration(s.content)} · {formatDate(s.updatedAt)}
                  </p>
                  {s.content.trim() && <p className="mt-2 line-clamp-2 text-sm text-white/65">{s.content}</p>}
                </button>
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    variant="primary"
                    icon="play"
                    className="min-h-11 flex-1 px-3 text-sm"
                    onClick={() => navigate({ name: 'prompter', id: s.id })}
                  >
                    Leer
                  </Button>
                  <Button
                    variant="cyan"
                    icon="camera"
                    className="min-h-11 flex-1 px-3 text-sm"
                    onClick={() => navigate({ name: 'record', id: s.id })}
                  >
                    Grabar
                  </Button>
                  <IconButton icon="dots" label={`Más opciones de ${s.title}`} onClick={() => setMenuFor(s)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/90 to-transparent px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button variant="primary" icon="plus" className="mx-auto flex min-h-14 w-full max-w-xl text-lg" onClick={() => create()}>
          Nuevo guion
        </Button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".txt,.json,text/plain,application/json"
        multiple
        hidden
        onChange={(e) => onImport(e.target.files)}
      />

      <Sheet open={!!menuFor} onClose={() => setMenuFor(null)} title={menuFor?.title}>
        {menuFor && (
          <div className="grid gap-1">
            <SheetItem icon="edit" onClick={() => navigate({ name: 'edit', id: menuFor.id })}>
              Editar
            </SheetItem>
            <SheetItem icon="copy" onClick={() => duplicate(menuFor)}>
              Duplicar
            </SheetItem>
            <SheetItem icon="download" onClick={() => exportScriptTxt(menuFor)}>
              Exportar como .txt
            </SheetItem>
            <SheetItem icon="download" onClick={() => exportScriptJson(menuFor)}>
              Exportar como .json
            </SheetItem>
            <SheetItem
              icon="trash"
              danger
              onClick={() => {
                setToDelete(menuFor)
                setMenuFor(null)
              }}
            >
              Borrar
            </SheetItem>
          </div>
        )}
      </Sheet>

      <Sheet open={ioOpen} onClose={() => setIoOpen(false)} title="Importar y exportar">
        <div className="grid gap-1">
          <SheetItem icon="upload" onClick={() => fileRef.current?.click()}>
            Importar guiones (.txt o .json)
          </SheetItem>
          <SheetItem
            icon="download"
            onClick={() => (scripts?.length ? exportAllJson(scripts) : toast('No hay guiones para exportar'))}
          >
            Exportar todos (.json, respaldo completo)
          </SheetItem>
          <SheetItem
            icon="download"
            onClick={() => (scripts?.length ? exportAllTxt(scripts) : toast('No hay guiones para exportar'))}
          >
            Exportar todos (.txt)
          </SheetItem>
        </div>
        <p className="mt-4 text-xs text-white/45">
          Tus guiones viven solo en este navegador. Exporta un respaldo .json de vez en cuando: si borras los datos del
          navegador, se pierden.
        </p>
      </Sheet>

      <ConfirmDialog
        open={!!toDelete}
        title="¿Borrar este guion?"
        message={toDelete ? `«${toDelete.title}» se borrará para siempre.` : ''}
        confirmLabel="Borrar"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && remove(toDelete)}
      />
    </div>
  )
}
