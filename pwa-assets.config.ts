import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config'

// Genera los íconos PNG (PWA, maskable, apple-touch, favicon) desde public/icon.svg.
// Uso: npm run icons
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...preset,
    maskable: { ...preset.maskable, padding: 0.1, resizeOptions: { background: '#07060d' } },
    apple: { ...preset.apple, padding: 0.1, resizeOptions: { background: '#07060d' } },
  },
  images: ['public/icon.svg'],
})
