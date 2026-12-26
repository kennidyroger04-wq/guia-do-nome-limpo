import { readdir, mkdir, copyFile, lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const files = [];
const allowedText = new Set(['ads.txt', 'robots.txt', 'sitemap.xml']);
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (entry.isFile() && (/^[a-z0-9-]+\.html$/i.test(entry.name) || allowedText.has(entry.name))) files.push(entry.name);
}
for (const folder of ['css','img','js']) {
  const relative = path.join('assets', folder);
  const dir = path.join(root, relative);
  if (!(await lstat(dir)).isDirectory()) throw Error('Missing asset directory: ' + relative);
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw Error('Symbolic link rejected: ' + entry.name);
    if (entry.isFile() && /\.(css|m?js|svg|webp|png|jpe?g|avif|gif|ico|woff2?)$/i.test(entry.name)) files.push(path.join(relative, entry.name));
    else throw Error('Unexpected asset: ' + path.join(relative, entry.name));
  }
}
const required = ['index.html','gestor-financeiro.html','politica-de-privacidade.html','ads.txt','robots.txt','sitemap.xml','google462f216bbce7f548.html'];
for (const file of required) if (!files.includes(file)) throw Error('Missing mandatory file: ' + file);
const ads = (await readFile(path.join(root, 'ads.txt'), 'utf8')).trim();
if (ads !== 'google.com, pub-6681301248838053, DIRECT, f08c47fec0942fa0') throw Error('Unexpected ads.txt');
const verification = (await readFile(path.join(root, 'google462f216bbce7f548.html'), 'utf8')).trim();
if (verification !== 'google-site-verification: google462f216bbce7f548.html') throw Error('Unexpected Google verification');
const gestor = await readFile(path.join(root, 'gestor-financeiro.html'), 'utf8');
if (!gestor.includes("connect-src 'none'") || /<script[^>]+src=["']https?:/i.test(gestor)) throw Error('Gestor external connection or script risk');
await mkdir(out); // fail closed if stale output exists; no deletion
for (const file of files.sort()) {
  const source = path.join(root, file);
  const dest = path.join(out, file);
  if (!(await lstat(source)).isFile()) throw Error('Not regular file: ' + file);
  await mkdir(path.dirname(dest), {recursive:true});
  await copyFile(source, dest);
}
console.log('Static deploy candidate: ' + files.length + ' files');
