import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config'

// Genera los íconos PNG (PWA, maskable, apple-touch, favicon) desde public/icon.svg.
// Uso: npm run icons
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...preset,
    maskable: { ...preset.maskable, padding: 0.1, resizeOptions: { background: '#dfe5ec' } },
    apple: { ...preset.apple, padding: 0.1, resizeOptions: { background: '#dfe5ec' } },
  },
  images: ['public/icon.svg'],
})
