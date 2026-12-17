import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function readJson(filePath) {
  const raw = await readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

async function assertExists(filePath) {
  try {
    await access(filePath);
  } catch {
    throw new Error(`Missing expected generated file: ${path.relative(ROOT_DIR, filePath)}`);
  }
}

async function verifyManifest(manifestPath, expectedProduct, runtimeIds, apiDir, apiBaseUrl) {
  const manifest = await readJson(manifestPath);
  if (manifest.schemaVersion !== '1.0') {
    throw new Error(`Unexpected schemaVersion in ${manifestPath}`);
  }
  if (manifest.product !== expectedProduct) {
    throw new Error(`Expected product "${expectedProduct}" in ${manifestPath}`);
  }
  if (!Array.isArray(manifest.releases) || manifest.releases.length === 0) {
    throw new Error(`Manifest ${manifestPath} has no releases`);
  }

  for (const release of manifest.releases) {
    if (typeof release.published !== 'boolean') {
      throw new Error(`Release ${release.tag} is missing boolean "published" field`);
    }
    if (expectedProduct === 'game') {
      if (!release.binPack?.url || !Array.isArray(release.assetPacks) || release.assetPacks.length === 0) {
        throw new Error(`Game release ${release.tag} is missing binPack or assetPacks`);
      }
      for (const pack of release.assetPacks) {
        if (!pack.releaseTag || !pack.url) {
          throw new Error(`Game release ${release.tag} has an assetPack without releaseTag/url`);
        }
      }
    }
    if (release.requiredRuntimeId && !runtimeIds.has(release.requiredRuntimeId)) {
      throw new Error(
        `Release ${release.tag} references unknown runtime "${release.requiredRuntimeId}"`
      );
    }
    for (const [locale, url] of Object.entries(release.changelogs || {})) {
      if (!url.startsWith(apiBaseUrl)) {
        throw new Error(`Changelog URL "${url}" does not match apiBaseUrl "${apiBaseUrl}"`);
      }
      const rel = url.slice(apiBaseUrl.length).replace(/^\//, '');
      await assertExists(path.join(apiDir, rel));
      if (!locale) {
        throw new Error(`Empty locale key in ${release.tag}`);
      }
    }
  }
}

async function main() {
  const targetArgIndex = process.argv.indexOf('--target');
  const targetDirName =
    targetArgIndex !== -1 && process.argv[targetArgIndex + 1]
      ? process.argv[targetArgIndex + 1]
      : 'dist';

  const siteConfig = await readJson(path.join(ROOT_DIR, 'site.config.json'));
  const apiVersion = siteConfig.apiVersion || 'v1';
  const apiBaseUrl = `${siteConfig.siteBaseUrl.replace(/\/$/, '')}/api/${apiVersion}`;
  const apiDir = path.join(ROOT_DIR, targetDirName, 'api', apiVersion);

  const runtimesPath = path.join(apiDir, 'runtimes.json');
  const gameManifestPath = path.join(apiDir, 'game-manifest.json');
  const launcherManifestPath = path.join(apiDir, 'launcher-manifest.json');
  const changelogIndexPath = path.join(apiDir, 'changelogs', 'index.json');

  await assertExists(runtimesPath);
  await assertExists(gameManifestPath);
  await assertExists(launcherManifestPath);
  await assertExists(changelogIndexPath);

  const runtimesDoc = await readJson(runtimesPath);
  if (!Array.isArray(runtimesDoc.runtimes) || runtimesDoc.runtimes.length === 0) {
    throw new Error('runtimes.json must contain at least one runtime');
  }
  const runtimeIds = new Set(runtimesDoc.runtimes.map((r) => r.id));

  await verifyManifest(gameManifestPath, 'game', runtimeIds, apiDir, apiBaseUrl);
  await verifyManifest(launcherManifestPath, 'launcher', runtimeIds, apiDir, apiBaseUrl);

  const changelogIndex = await readJson(changelogIndexPath);
  if (!Array.isArray(changelogIndex.items) || changelogIndex.items.length === 0) {
    throw new Error('changelogs/index.json must contain at least one item');
  }

  console.log(`[verify-api] All /api/${apiVersion}/* artifacts in ${targetDirName}/ are valid.`);
}

main().catch((err) => {
  console.error('[verify-api] Validation failed:', err.message);
  process.exit(1);
});
