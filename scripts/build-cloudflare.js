const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const excluded = new Set([
  '.git',
  '.DS_Store',
  '.wrangler',
  'Videos',
  'backup',
  'CLOUDFLARE_PAGES.md',
  'dist',
  'functions',
  'node_modules',
  'package.json',
  'process-lead.php',
  'scripts',
]);

function shouldSkip(name) {
  return excluded.has(name);
}

function copyDirectory(source, target) {
  fs.mkdirSync(target, {recursive: true});

  for (const entry of fs.readdirSync(source, {withFileTypes: true})) {
    if (shouldSkip(entry.name)) continue;

    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(sourcePath, targetPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

fs.rmSync(dist, {recursive: true, force: true});
copyDirectory(root, dist);

console.log('Cloudflare Pages build ready in dist/.');
