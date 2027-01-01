import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['graphics/v1.js'],
  outfile: 'dist/graphics-v1.bundle.js',
  bundle: true, format: 'iife', minify: true,
  target: ['chrome90'], legalComments: 'linked'
});
await copyFile('index.html','dist/index.html');
console.log('Quartermaster V1 web assets built in dist/');
