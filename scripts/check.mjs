import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';
const html = await readFile('index.html','utf8');
let count=0;
for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
  if (match[1].trim()) { new Script(match[1]); count++; }
}
assert(count > 0);
assert(html.includes("KEY='quartermaster-career-v05'"),'Career save key must remain compatible');
assert(html.includes('QMGraphics') && html.includes('graphics-v1.bundle.js'));
console.log('Game JS parses; V1 graphics bridge and existing save key present.');
