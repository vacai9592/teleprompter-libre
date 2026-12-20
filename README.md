# Teleprompter Libre

Teleprompter **gratis y de código abierto** para el celular. Escribe tu guion, léelo en pantalla grande mientras se desplaza solo, o **grábate con la cámara frontal** con el texto arriba, cerca del lente.

**Sin anuncios · sin pago · sin cuentas · funciona sin internet.**
Tus guiones y tus videos se quedan en tu dispositivo: nada se sube a ningún servidor.

---

## Qué hace

| Función | Detalle |
|---|---|
| **Guiones** | Crear, editar, duplicar y borrar. Se guardan solos en el navegador (IndexedDB). Muestra palabras y duración estimada. |
| **Importar / exportar** | `.txt` y `.json`, de a uno o todos. El `.json` de "Exportar todos" es tu respaldo completo. |
| **Teleprompter** | Texto grande que se desplaza solo. Velocidad, tamaño de letra, interlineado, márgenes, colores, espejo horizontal y vertical, línea guía y cuenta regresiva de 3 s. |
| **Gestos** | **Toca** para pausar o seguir. **Desliza** arriba o abajo para mover el texto. |
| **Grabación** | Cámara frontal a pantalla completa con el guion encima (fondo semitransparente). Graba video con audio y lo descargas o lo guardas en Fotos al terminar. |
| **Sigue mi voz** *(experimental)* | Con la Web Speech API en español (es-CO / es-ES), el texto avanza a tu ritmo mientras lees. Si tu navegador no lo soporta, la opción no aparece. |
| **PWA** | Se instala como app en la pantalla de inicio y abre sin internet. La pantalla no se apaga mientras lees o grabas. |

## Cómo usarla

1. **Instálala** (opcional, recomendado):
   - **iPhone (Safari):** botón Compartir › *Agregar a pantalla de inicio*.
   - **Android (Chrome):** menú ⋮ › *Instalar app* (o *Agregar a la pantalla principal*).
2. Toca **Nuevo guion**, escribe o pega tu texto. Se guarda solo.
3. **Leer** abre el teleprompter. Toca ▶ (o el texto) y empieza tras la cuenta regresiva.
   - `−` / `+` cambian la velocidad. ⚙ abre los ajustes. ⟲ vuelve al inicio.
   - 🎤 activa **Sigue mi voz** (si tu navegador lo soporta).
4. **Grabar** abre la cámara frontal. La app te explica para qué pide **cámara y micrófono** y luego el navegador te pide permiso.
   - El botón rojo graba (con cuenta regresiva) y lo detiene.
   - Al terminar puedes revisar la toma y **Descargar** o **Guardar en Fotos / Compartir**.

> **Consejo:** sube la línea guía y deja el guion arriba, cerca del lente, así parece que miras a la cámara.

### Teclado (computador o control bluetooth)

`Espacio` / `Enter` pausa o sigue · `↑` / `↓` cambian la velocidad · `Esc` vuelve.

### Si la cámara no abre

- La cámara solo funciona en **https** o en **localhost**.
- **iPhone:** Ajustes › Safari › Cámara y Micrófono › *Permitir*. O en Safari toca **aA** › *Ajustes del sitio web*.
- **Android:** toca el candado junto a la dirección › *Permisos* › Cámara y Micrófono.
- Cierra otras apps que estén usando la cámara (videollamadas, Instagram).

### Formatos de video

- **iPhone (Safari):** graba en **MP4**.
- **Android (Chrome):** graba en **MP4** o **WebM**, según la versión. Si sale WebM y tu editor no lo abre, conviértelo (por ejemplo con HandBrake, que es gratis).
- Con el celular **vertical** la app pide video 9:16 (ideal para reels e historias). Con el celular **horizontal**, 16:9.

### Sobre «Sigue mi voz»

Es experimental. Funciona mejor en **Chrome para Android**. En iPhone depende de la versión de iOS, y en algunos navegadores el reconocimiento necesita internet. Si te saltas una frase, desliza el texto a mano y la app sigue desde ahí.

### Tus datos

Todo vive en el almacenamiento del navegador de **ese** dispositivo. Si borras los datos de Safari o Chrome, o desinstalas la app, los guiones se pierden. **Exporta un respaldo `.json` de vez en cuando** (⋯ › *Exportar todos*).

---

## Correrla en local

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install
npm run dev          # desarrollo en http://localhost:5173
npm run build        # compila a dist/
npm run preview      # sirve la versión compilada (con service worker)
```

Para probarla **en tu celular** desde el computador, los dos en la misma red Wi-Fi:

```bash
npm run dev -- --host
```

Abre en el celular la dirección `http://192.168.x.x:5173` que aparece en la terminal. Ojo: sin **https** el celular **no deja usar la cámara**. Para probar la grabación, despliégala (es gratis, ver abajo) o usa un túnel https.

Otros comandos:

```bash
npm run lint         # revisa el código con oxlint
npm run icons        # regenera los íconos PNG desde public/icon.svg
```

---

## Desplegarla gratis

### Opción A: Vercel (la más fácil)

1. Sube el proyecto a un repositorio de GitHub.
2. Entra a [vercel.com](https://vercel.com), *Add New › Project* e importa el repositorio.
3. Vercel detecta Vite solo. Build: `npm run build`, carpeta de salida: `dist`.
4. *Deploy*. Te da una dirección `https://...vercel.app` lista para instalar en el celular.

O desde la terminal: `npx vercel` (vista previa) y `npx vercel --prod` (producción).

### Opción B: GitHub Pages

El repositorio ya trae el workflow `.github/workflows/pages.yml`.

1. Sube el proyecto a GitHub en la rama `main`.
2. En el repositorio: *Settings › Pages › Build and deployment › Source:* **GitHub Actions**.
3. Cada `push` a `main` publica la app en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

El workflow compila con `BASE_PATH=/NOMBRE-DEL-REPO/` para que las rutas funcionen en la subcarpeta. Para compilar así en local:

```bash
BASE_PATH=/nombre-del-repo/ npm run build
```

---

## Cómo está hecha

- **React 19 + Vite + TypeScript + Tailwind CSS v4**
- **vite-plugin-pwa** (manifest + service worker de Workbox, funciona sin internet)
- Sin backend, sin analítica, sin dependencias de pago.

```
src/
├─ App.tsx                    rutas por hash (#/, #/editar/:id, #/prompter/:id, #/grabar/:id)
├─ index.css                  tema oscuro neón (morado + cian)
├─ lib/
│  ├─ db.ts                   IndexedDB
│  ├─ io.ts                   importar / exportar
│  ├─ settings.ts             ajustes (localStorage)
│  ├─ match.ts                emparejamiento voz ↔ guion
│  └─ text.ts                 conteo de palabras, duración, normalización
├─ hooks/
│  ├─ useCamera.ts            getUserMedia + mensajes de error en español
│  ├─ useRecorder.ts          MediaRecorder (MP4 o WebM según el navegador)
│  ├─ useSpeechFollow.ts      Web Speech API
│  ├─ useWakeLock.ts          pantalla encendida
│  ├─ useHashRoute.ts         navegación
│  └─ useScript.ts            carga de un guion
└─ components/
   ├─ PrompterSurface.tsx     motor de desplazamiento, gestos, espejo, línea guía
   ├─ PrompterScreen.tsx      modo teleprompter
   ├─ RecorderScreen.tsx      modo grabación
   ├─ ScriptList.tsx · Editor.tsx · SettingsSheet.tsx · Countdown.tsx · ui.tsx
```

### Formato del respaldo `.json`

```json
{
  "app": "teleprompter-libre",
  "version": 1,
  "scripts": [
    { "id": "…", "title": "Mi guion", "content": "Texto…", "createdAt": 0, "updatedAt": 0 }
  ]
}
```

Al importar también se acepta un solo guion (`{ "title", "content" }`) o una lista. Los guiones importados siempre entran como **nuevos**: nunca pisan los que ya tienes. Un `.txt` con encabezados `### Título` (el formato de *Exportar todos .txt*) se separa en varios guiones.

## Contribuir

Los *issues* y *pull requests* son bienvenidos. Mantén la app sin anuncios, sin cuentas y sin rastreo.

## Licencia

[MIT](LICENSE). Úsala, cópiala y modifícala como quieras.
