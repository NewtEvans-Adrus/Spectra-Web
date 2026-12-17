import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_LINES = 500;
const CHECKED_EXTENSIONS = new Set(['.ts', '.mjs', '.astro', '.css']);
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.astro', '.git']);

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
    } else if (CHECKED_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

async function main() {
  const files = await collectFiles(ROOT_DIR);
  const violations = [];

  for (const file of files) {
    const buffer = await readFile(file);
    const relPath = path.relative(ROOT_DIR, file);

    if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
      violations.push(`${relPath}: contains UTF-8 BOM`);
    }

    const lines = buffer.toString('utf8').split('\n').length;
    if (lines > MAX_LINES) {
      violations.push(`${relPath}: ${lines} lines (limit is ${MAX_LINES})`);
    }
  }

  if (violations.length > 0) {
    console.error('[check-limits] Violations found:');
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }

  console.log(`[check-limits] Checked ${files.length} source files: all <= ${MAX_LINES} lines, UTF-8 without BOM.`);
}

main().catch((err) => {
  console.error('[check-limits] Failed:', err.message);
  process.exit(1);
});
