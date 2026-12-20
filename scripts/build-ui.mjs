import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('static/app/build', { recursive: true });
await build({ entryPoints: ['static/app/src/main.js'], bundle: true, minify: true,
  outfile: 'static/app/build/bundle.js', platform: 'browser', format: 'iife' });
copyFileSync('static/app/src/index.html', 'static/app/build/index.html');
copyFileSync('static/app/src/styles.css', 'static/app/build/styles.css');
console.log('UI built -> static/app/build');
