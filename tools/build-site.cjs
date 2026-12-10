// Stage only version-controlled browser assets. D1 state, correspondence,
// development tools and local build files must never become public downloads.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const output = path.resolve(root, '.site');
const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const publicDirs = new Set(['src', 'images', ...files.filter(file => /^[^/.][^/]*\/index\.html$/.test(file))
  .map(file => file.split('/')[0])]);
const assets = /\.(?:html|css|js|json|lvl|png|jpg|svg|webp|mp3|wav|woff2)$/i;
const licenses = /(?:LICENSE|OFL)\.txt$/i;
const publicFiles = files.filter(file => {
  if (!file.includes('/')) return file.endsWith('.html') || ['_headers', '_redirects', 'ads.txt'].includes(file);
  return publicDirs.has(file.split('/')[0]) && !/(?:^|\/)(?:\.|tools\/)/.test(file) &&
    (assets.test(file) || licenses.test(file));
});
// Only remove stale files inside this dedicated output directory. Do not
// traverse symlinks or junctions in an existing build.
function prune(dir, wanted) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw Error('Unexpected link in site output: ' + target);
    if (entry.isDirectory()) prune(target, wanted);
    else if (!wanted.has(target)) fs.unlinkSync(target);
  }
}
fs.mkdirSync(output, { recursive: true });
if (fs.realpathSync(output) !== output) throw Error('Unexpected site output location');
prune(output, new Set(publicFiles.map(file => path.join(output, file))));
for (const file of publicFiles) {
  const dest = path.join(output, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root, file), dest);
}
console.log('Staged ' + publicFiles.length + ' public files in .site');
