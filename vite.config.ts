import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import path from 'node:path';

export default defineConfig({
  plugins: [
    {
      name: 'flat-import-fallback',
      enforce: 'pre',
      resolveId(source, importer) {
        if (!importer || !source.startsWith('.')) return null;
        const dir = path.dirname(importer);
        const exts = ['.tsx', '.ts', '.jsx', '.js'];
        const direct = exts.map((e) => path.join(dir, source + e));
        if (direct.some((c) => existsSync(c))) return null;
        const base = path.basename(source);
        for (const e of exts) {
          const candidate = path.join(dir, base + e);
          if (existsSync(candidate)) return candidate;
        }
        return null;
      },
    },
    react(),
  ],
});
