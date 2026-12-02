import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Все файлы проекта лежат в корне (плоско), а код ссылается на ./pages/...,
// ../lib/... и ../components/... — плагин переводит эти пути в корневые файлы.
const flatImports: Plugin = {
  name: 'flat-imports',
  enforce: 'pre',
  resolveId(source, importer) {
    if (!importer) return null;
    const m = source.match(/^(?:\.\.?\/)(?:pages|components|lib)\/(.+)$/);
    return m ? './' + m.group(1) : null;
  },
};

// PWA-файлы лежат в корне, а браузер ищет их по путям /manifest.json и /icons/...
// Плагин копирует их в dist при сборке.
const copyPwaAssets: Plugin = {
  name: 'copy-pwa-assets',
  apply: 'build',
  closeBundle() {
    const out = path.resolve(process.cwd(), 'dist');
    fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
    for (const f of ['manifest.json', 'sw.js']) {
      const s = path.resolve(process.cwd(), f);
      if (fs.existsSync(s)) fs.copyFileSync(s, path.join(out, f));
    }
    for (const f of ['icon-192.png', 'icon-512.png']) {
      const s = path.resolve(process.cwd(), f);
      if (fs.existsSync(s)) fs.copyFileSync(s, path.join(out, 'icons', f));
    }
  },
};

export default defineConfig({
  plugins: [react(), flatImports, copyPwaAssets],
});
