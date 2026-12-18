import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'offline-precache',
    closeBundle() {
      const root = path.resolve('dist');
      const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const file = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(file) : [path.relative(root, file)];
      });
      const files = walk(root).filter(file => file !== 'sw.js' && !path.basename(file).startsWith('_')).map(file => './' + file);
      const hash = crypto.createHash('sha256');
      files.forEach(file => hash.update(fs.readFileSync(path.join(root, file))));
      const sw = fs.readFileSync('public/sw.js', 'utf8').replace('/* PRECACHE */ []', JSON.stringify(files)).replace('little-exploration-v1', `little-exploration-${hash.digest('hex').slice(0,12)}`);
      fs.writeFileSync(path.join(root, 'sw.js'), sw);
    },
  }],
});
