import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['graphics/v1.js'],
  outfile: 'dist/graphics-v1.bundle.js',
  bundle: true, format: 'iife', minify: true,
  target: ['chrome90'], legalComments: 'linked'
});
const version=JSON.parse(await readFile('package.json','utf8')).version;
await writeFile('dist/index.html',(await readFile('index.html','utf8')).replace('graphics-v1.bundle.js"','graphics-v1.bundle.js?v='+version+'"'));
console.log('Quartermaster V1 web assets built in dist/');
