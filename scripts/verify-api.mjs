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

function assertNoDoubleSlashes(url, label) {
  const withoutProtocol = url.replace(/^https?:\/\//, '');
  if (withoutProtocol.includes('//')) {
    throw new Error(`URL "${url}" (${label}) contains unexpected double slashes`);
  }
}

async function verifyManifest(
  manifestPath,
  expectedProduct,
  expectedRepo,
  expectedDownloadBase,
  runtimeIds,
  apiDir,
  apiBaseUrl
) {
  const manifest = await readJson(manifestPath);
  if (manifest.schemaVersion !== '1.0') {
    throw new Error(`Unexpected schemaVersion in ${manifestPath}`);
  }
  if (manifest.product !== expectedProduct) {
    throw new Error(`Expected product "${expectedProduct}" in ${manifestPath}`);
  }
  if (manifest.releasesRepo !== expectedRepo) {
    throw new Error(
      `Expected releasesRepo "${expectedRepo}" in ${manifestPath}, got "${manifest.releasesRepo}"`
    );
  }
  if (!Array.isArray(manifest.releases) || manifest.releases.length === 0) {
    throw new Error(`Manifest ${manifestPath} has no releases`);
  }

  const normalizedDownloadBase = `${expectedDownloadBase.replace(/\/$/, '')}/`;

  for (const release of manifest.releases) {
    if (typeof release.published !== 'boolean') {
      throw new Error(`Release ${release.tag} is missing boolean "published" field`);
    }
    if (expectedProduct === 'game') {
      if (!release.binPack?.url || !Array.isArray(release.assetPacks) || release.assetPacks.length === 0) {
        throw new Error(`Game release ${release.tag} is missing binPack or assetPacks`);
      }
      if (!release.binPack.url.startsWith(normalizedDownloadBase)) {
        throw new Error(
          `Game release ${release.tag} binPack.url "${release.binPack.url}" must start with "${normalizedDownloadBase}"`
        );
      }
      for (const pack of release.assetPacks) {
        if (!pack.releaseTag || !pack.url) {
          throw new Error(`Game release ${release.tag} has an assetPack without releaseTag/url`);
        }
        if (!pack.url.startsWith(normalizedDownloadBase)) {
          throw new Error(
            `Game release ${release.tag} assetPack "${pack.fileName}" URL must start with "${normalizedDownloadBase}"`
          );
        }
      }
      if (release.assetIndex?.url && !release.assetIndex.url.startsWith(normalizedDownloadBase)) {
        throw new Error(
          `Game release ${release.tag} assetIndex.url must start with "${normalizedDownloadBase}"`
        );
      }
    } else {
      if (!Array.isArray(release.artifacts) || release.artifacts.length === 0) {
        throw new Error(`Launcher release ${release.tag} has no artifacts`);
      }
      for (const artifact of release.artifacts) {
        if (!artifact.url || !artifact.url.startsWith(normalizedDownloadBase)) {
          throw new Error(
            `Launcher release ${release.tag} artifact "${artifact.fileName}" URL must start with "${normalizedDownloadBase}"`
          );
        }
      }
      if (release.installer) {
        const inst = release.installer;
        if (!inst.fileName || !inst.sha256 || typeof inst.sizeBytes !== 'number' || typeof inst.placeholder !== 'boolean') {
          throw new Error(`Launcher release ${release.tag} has invalid installer metadata`);
        }
        assertNoDoubleSlashes(inst.url || '', `${release.tag}.installer.url`);
        if (!inst.url || !inst.url.startsWith(normalizedDownloadBase)) {
          throw new Error(
            `Launcher release ${release.tag} installer "${inst.fileName}" URL must start with "${normalizedDownloadBase}"`
          );
        }
      }
    }
    if (release.requiredRuntimeId && !runtimeIds.has(release.requiredRuntimeId)) {
      throw new Error(
        `Release ${release.tag} references unknown runtime "${release.requiredRuntimeId}"`
      );
    }
    for (const [locale, url] of Object.entries(release.changelogs || {})) {
      assertNoDoubleSlashes(url, `${release.tag}.changelogs.${locale}`);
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
  const apiBaseUrl = `${siteConfig.siteBaseUrl.replace(/\/+$/, '')}/api/${apiVersion}`;
  assertNoDoubleSlashes(apiBaseUrl, 'apiBaseUrl');
  const apiDir = path.join(ROOT_DIR, targetDirName, 'api', apiVersion);

  const runtimesPath = path.join(apiDir, 'runtimes.json');
  const gameManifestPath = path.join(apiDir, 'game-manifest.json');
  const launcherManifestPath = path.join(apiDir, 'launcher-manifest.json');
  const changelogIndexPath = path.join(apiDir, 'changelogs', 'index.json');
  const catalogPath = path.join(apiDir, 'catalog.json');

  await assertExists(runtimesPath);
  await assertExists(gameManifestPath);
  await assertExists(launcherManifestPath);
  await assertExists(changelogIndexPath);
  await assertExists(catalogPath);

  const runtimesDoc = await readJson(runtimesPath);
  if (!Array.isArray(runtimesDoc.runtimes) || runtimesDoc.runtimes.length === 0) {
    throw new Error('runtimes.json must contain at least one runtime');
  }
  const launcherDownloadBase = `${siteConfig.launcherReleasesDownloadBase.replace(/\/$/, '')}/`;
  for (const rt of runtimesDoc.runtimes) {
    if (!rt.downloadUrl || !rt.downloadUrl.startsWith(launcherDownloadBase)) {
      throw new Error(
        `Runtime "${rt.id}" downloadUrl "${rt.downloadUrl}" must start with "${launcherDownloadBase}"`
      );
    }
  }
  const runtimeIds = new Set(runtimesDoc.runtimes.map((r) => r.id));

  await verifyManifest(
    gameManifestPath,
    'game',
    siteConfig.gameReleasesRepo,
    siteConfig.gameReleasesDownloadBase,
    runtimeIds,
    apiDir,
    apiBaseUrl
  );
  await verifyManifest(
    launcherManifestPath,
    'launcher',
    siteConfig.launcherReleasesRepo,
    siteConfig.launcherReleasesDownloadBase,
    runtimeIds,
    apiDir,
    apiBaseUrl
  );

  const changelogIndex = await readJson(changelogIndexPath);
  if (!Array.isArray(changelogIndex.items) || changelogIndex.items.length === 0) {
    throw new Error('changelogs/index.json must contain at least one item');
  }
  for (const item of changelogIndex.items) {
    if (!item.product || !item.tag || !item.locales) {
      throw new Error(`Invalid item in changelogs/index.json: ${JSON.stringify(item)}`);
    }
    for (const [locale, url] of Object.entries(item.locales)) {
      assertNoDoubleSlashes(url, `changelogs.index.${item.product}.${item.tag}.${locale}`);
      if (!url.startsWith(apiBaseUrl)) {
        throw new Error(`Index changelog URL "${url}" does not match apiBaseUrl "${apiBaseUrl}"`);
      }
      const rel = url.slice(apiBaseUrl.length).replace(/^\//, '');
      await assertExists(path.join(apiDir, rel));
    }
  }

  const catalog = await readJson(catalogPath);
  if (catalog.schemaVersion !== '1.0') {
    throw new Error(`Unexpected schemaVersion in ${catalogPath}`);
  }
  if (!Array.isArray(catalog.projects) || catalog.projects.length === 0) {
    throw new Error('catalog.json must contain at least one project');
  }
  const siteBaseUrl = siteConfig.siteBaseUrl.replace(/\/+$/, '');
  const seenSlugs = new Set();
  for (const project of catalog.projects) {
    if (!project.slug || seenSlugs.has(project.slug)) {
      throw new Error(`Invalid or duplicate project slug in catalog.json: "${project.slug}"`);
    }
    seenSlugs.add(project.slug);
    if (!['game', 'app'].includes(project.type)) {
      throw new Error(`Invalid project type "${project.type}" for "${project.slug}"`);
    }
    if (!project.manifestUrl || !project.manifestUrl.startsWith(`${siteBaseUrl}/`)) {
      throw new Error(
        `Project "${project.slug}" manifestUrl "${project.manifestUrl}" must start with "${siteBaseUrl}/"`
      );
    }
    assertNoDoubleSlashes(project.manifestUrl, `catalog.${project.slug}.manifestUrl`);
    if (project.pageUrl) {
      assertNoDoubleSlashes(project.pageUrl, `catalog.${project.slug}.pageUrl`);
    }
  }

  console.log(`[verify-api] All /api/${apiVersion}/* artifacts in ${targetDirName}/ are valid.`);
}

main().catch((err) => {
  console.error('[verify-api] Validation failed:', err.message);
  process.exit(1);
});
