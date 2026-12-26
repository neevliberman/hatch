import { cpSync, mkdirSync } from 'node:fs';
import { defineConfig } from 'vite';

// The prairie (prairie.html) on its own, while it is a private trial: npx vite build --config vite.prairie.config.ts -> dist-prairie/.
// The live site's build (vite.config.ts) does not know this page yet.
const OUT = 'dist-prairie';
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [{
    name: 'prairie-pictures',
    closeBundle() {
      cpSync('public/prairie', `${OUT}/prairie`, { recursive: true });
      mkdirSync(`${OUT}/journal/view`, { recursive: true });
      for (const s of ['spring', 'summer', 'autumn', 'bare', 'winter']) for (const size of ['', '-mid']) cpSync(`public/journal/view/${s}${size}.webp`, `${OUT}/journal/view/${s}${size}.webp`);
    },
  }],
  build: { outDir: OUT, target: 'es2022', rollupOptions: { input: 'prairie.html' } },
});
