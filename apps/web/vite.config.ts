import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** Changes with every build, so the service worker and offline data are replaced together. */
const BUILD_ID = Date.now().toString(36);

/**
 * Lists every file of the build in `precache.json`, so the service worker can keep the whole
 * app (including pages not visited yet) for offline use.
 */
function precacheManifest(): Plugin {
  return {
    name: 'sabaq-precache-manifest',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle)
        .filter((file) => !file.endsWith('.map'))
        .sort();
      const version = createHash('sha256').update(files.join(' ')).digest('hex').slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'precache.json',
        source: JSON.stringify({ version, files }),
      });
    },
  };
}

/**
 * Adds a strict Content Security Policy to the built page, so injected markup cannot run
 * scripts or send data anywhere but Sabaq's own API. The one inline script (which applies display
 * preferences before the first paint) is allowed by its hash. Styles allow `unsafe-inline` because
 * the component libraries position popovers and toasts with inline styles; styles cannot run code.
 * The host adds `frame-ancestors`, which a <meta> policy cannot set.
 */
function contentSecurityPolicy(apiUrl: string | undefined): Plugin {
  const api = apiUrl && /^https?:\/\//.test(apiUrl) ? ` ${new URL(apiUrl).origin}` : '';
  return {
    name: 'sabaq-content-security-policy',
    apply: 'build',
    transformIndexHtml(html) {
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
        ([, body]) =>
          `'sha256-${createHash('sha256')
            .update(body ?? '')
            .digest('base64')}'`,
      );
      const policy = [
        "default-src 'self'",
        `script-src 'self' ${scripts.join(' ')}`,
        "style-src 'self' 'unsafe-inline'",
        `img-src 'self' data: blob:${api}`,
        `connect-src 'self'${api}`,
        "font-src 'self'",
        "manifest-src 'self'",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ');
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
      );
    },
  };
}

/**
 * Counts visits with Vercel Web Analytics on builds made by Vercel (which sets `VERCEL=1`), and
 * nowhere else. It uses no cookies and stores nothing that identifies a person; the script and
 * its reports stay on Sabaq's own address, so the content security policy needs no exception.
 */
function vercelAnalytics(): Plugin {
  return {
    name: 'sabaq-vercel-analytics',
    apply: 'build',
    transformIndexHtml(html) {
      if (process.env.VERCEL !== '1') return html;
      return html.replace(
        '</head>',
        '    <script defer src="/_vercel/insights/script.js"></script>\n  </head>',
      );
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    precacheManifest(),
    contentSecurityPolicy(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL),
    vercelAnalytics(),
  ],
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  resolve: {
    // Use @sabaq/shared's TypeScript sources directly, so changes apply without a build.
    conditions: ['@sabaq/source', 'module', 'browser', 'development|production'],
  },
  server: {
    port: 5173,
    // Same-origin API calls during development, exactly as the Vercel rewrite does in production.
    proxy: { '/api': 'http://localhost:4000' },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rolldownOptions: {
      output: {
        // The largest libraries change rarely: separate chunks stay cached when only the app
        // changes. Other libraries stay with the pages that use them, so a phone never downloads
        // or runs code for pages it has not opened.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            // Zod and its set-up together, so the set-up runs before any schema is created.
            { name: 'validation', test: /node_modules[\\/]zod[\\/]|src[\\/]validation-setup/ },
          ],
        },
      },
    },
  },
}));
