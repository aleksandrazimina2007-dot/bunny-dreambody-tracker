import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import path from 'node:path';

const prefixes = ['./pages/', './components/', './lib/', '../pages/', '../components/'];

export default defineConfig({
  plugins: [
    {
      name: 'flat-import-fallback',
      enforce: 'pre',
      resolveId(source, importer) {
        if (!importer || !source.startsWith('.')) return null;
        if (!prefixes.some((p) => source.startsWith(p))) return null;
        const dir = path.dirname(importer);
        const realPaths = ['.tsx', '.ts', '.jsx', '.js'].map((ext) => path.join(dir, source + ext));
        if (realPaths.some((c) => existsSync(c))) return null;
        const base = source.split('/').pop() as string;
        for (const ext of ['.tsx', '.ts', '.jsx', '.js']) {
          const candidate = path.join(dir, base + ext);
          if (existsSync(candidate)) return candidate;
        }
        return null;
      },
    },
    react(),
  ],
});
