import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { execSync } from 'node:child_process';
import firebaseConfig from './firebase-applet-config.json';
import site from './site.config.json';

// Which release a page came from, so an error report says whether it is from an old copy.
const RELEASE = (() => {
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'dev'; }
})();

// Content-Security-Policy for the static production build. It limits where scripts,
// frames and network calls may go, which blunts cross-site scripting. Dev is left
// alone because Vite's hot reload relies on inline scripts.
// (frame-ancestors cannot be set from a <meta> tag; set it as a response header
// wherever the host allows custom headers.)
const cspFor = (mode: string) => [
  "default-src 'self'",
  // Scripts only from this site, Google sign-in (apis.google.com) and the bot check
  // (App Check's reCAPTCHA, served from google.com/recaptcha and gstatic.com/recaptcha).
  "script-src 'self' https://apis.google.com https://www.gstatic.com/recaptcha/ https://www.google.com/recaptcha/",
  // Inline style attributes come from the pre-rendered HTML; styles cannot run code.
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // Staff may paste a picture link from any secure site, and images cannot run code.
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob:",
  // A local test build (`vite build --mode emulator`) may also reach the local emulators.
  `connect-src 'self' https://*.googleapis.com https://api.cloudinary.com${mode === 'emulator' ? ' http://127.0.0.1:8080 http://127.0.0.1:9099' : ''}`,
  `frame-src https://${firebaseConfig.authDomain} https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');

const cspPlugin = (mode: string): Plugin => ({
  name: 'bai-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${cspFor(mode)}" />`),
});

export default defineConfig(({ mode }) => ({
  // Where the site lives (site.config.json): the root of bai.clientdev.co.za.
  base: site.base,
  define: { __RELEASE__: JSON.stringify(RELEASE) },
  plugins: [react(), tailwindcss(), cspPlugin(mode)],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Long-lived vendor chunks: a content change no longer re-downloads Firebase.
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('firebase')) return 'firebase';
          if (id.includes('html5-qrcode')) return 'scanner';
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react';
        },
      },
    },
  },
  server: {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify: file watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
  },
}));
