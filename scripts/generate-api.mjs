import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT_DIR, 'content');
const OUTPUT_API_ROOT = path.join(ROOT_DIR, 'public', 'api');
const CHANNELS = ['alpha', 'beta', 'stable'];
const PROJECT_TYPES = ['game', 'app'];
const PROJECT_STATUSES = ['alpha', 'beta', 'released', 'planned'];

function normalizeLf(text) {
  return text.replace(/\r\n/g, '\n');
}

async function readJson(filePath) {
  const raw = await readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

function assertString(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid or missing string field: ${label}`);
  }
}

function sortReleasesDesc(a, b) {
  const timeDiff = Date.parse(b.publishedAtUtc) - Date.parse(a.publishedAtUtc);
  if (Number.isFinite(timeDiff) && timeDiff !== 0) {
    return timeDiff;
  }
  return b.version.localeCompare(a.version, 'en', { numeric: true });
}

function resolvePack(pack, defaultTag, releasesDownloadBase, label) {
  assertString(pack.fileName, `${label}.fileName`);
  assertString(pack.sha256, `${label}.sha256`);

  const releaseTag =
    typeof pack.releaseTag === 'string' && pack.releaseTag.trim()
      ? pack.releaseTag.trim()
      : defaultTag;
  const size = Number(pack.size ?? pack.sizeBytes ?? 0);

  return {
    ...(pack.id ? { id: pack.id } : {}),
    ...(pack.rid ? { rid: pack.rid } : {}),
    releaseTag,
    fileName: pack.fileName,
    url: pack.url || `${releasesDownloadBase}/${releaseTag}/${pack.fileName}`,
    size,
    sizeBytes: size,
    sha256: pack.sha256,
    ...(pack.entryPoint ? { entryPoint: pack.entryPoint } : {}),
  };
}

async function loadRuntimes(siteConfig) {
  const dir = path.join(CONTENT_DIR, 'runtimes');
  const entries = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  const runtimes = [];
  const launcherDownloadBase = siteConfig.launcherReleasesDownloadBase.replace(/\/$/, '');

  for (const file of entries) {
    const data = await readJson(path.join(dir, file));
    assertString(data.id, `runtimes/${file}.id`);
    assertString(data.name, `runtimes/${file}.name`);
    assertString(data.version, `runtimes/${file}.version`);
    assertString(data.rid, `runtimes/${file}.rid`);

    const releaseTag =
      typeof data.releaseTag === 'string' && data.releaseTag.trim()
        ? data.releaseTag.trim()
        : null;
    const fileName =
      typeof data.fileName === 'string' && data.fileName.trim() ? data.fileName.trim() : null;
    const downloadUrl =
      data.downloadUrl ||
      (releaseTag && fileName ? `${launcherDownloadBase}/${releaseTag}/${fileName}` : '');

    assertString(downloadUrl, `runtimes/${file}.downloadUrl`);
    runtimes.push({
      ...data,
      ...(releaseTag ? { releaseTag } : {}),
      ...(fileName ? { fileName } : {}),
      downloadUrl,
    });
  }

  return runtimes;
}

async function loadProjects(siteConfig) {
  const dir = path.join(CONTENT_DIR, 'projects');
  const entries = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  const siteBaseUrl = siteConfig.siteBaseUrl.replace(/\/+$/, '');
  const projects = [];

  for (const file of entries) {
    const data = await readJson(path.join(dir, file));
    assertString(data.slug, `projects/${file}.slug`);
    assertString(data.type, `projects/${file}.type`);
    assertString(data.status, `projects/${file}.status`);
    assertString(data.releasesRepo, `projects/${file}.releasesRepo`);
    assertString(data.manifestPath, `projects/${file}.manifestPath`);

    if (!PROJECT_TYPES.includes(data.type)) {
      throw new Error(`Unsupported project type "${data.type}" in projects/${file}`);
    }
    if (!PROJECT_STATUSES.includes(data.status)) {
      throw new Error(`Unsupported project status "${data.status}" in projects/${file}`);
    }
    if (!Array.isArray(data.platforms) || data.platforms.length === 0) {
      throw new Error(`Project projects/${file} must define a non-empty "platforms" array`);
    }

    const cleanManifestPath = `/${data.manifestPath.replace(/^\/+/, '')}`;
    const cleanSlug = data.slug.trim();

    projects.push({
      slug: cleanSlug,
      type: data.type,
      status: data.status,
      featured: Boolean(data.featured),
      order: Number.isFinite(Number(data.order)) ? Number(data.order) : 999,
      releasesRepo: data.releasesRepo.trim(),
      manifestPath: cleanManifestPath,
      manifestUrl: `${siteBaseUrl}${cleanManifestPath}`,
      pageUrl: `${siteBaseUrl}/projects/${cleanSlug}`,
      platforms: data.platforms,
      encyclopediaEnabled: Boolean(data.encyclopediaEnabled),
      ru: data.ru,
      en: data.en,
    });
  }

  return projects.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug, 'en'));
}

async function loadProductReleases(product, siteConfig, runtimeIds, apiBaseUrl, outChangelogsDir) {
  const dir = path.join(CONTENT_DIR, 'releases', product);
  const entries = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  const releases = [];
  const changelogItems = [];

  const productChangelogsDir = path.join(outChangelogsDir, product);
  await mkdir(productChangelogsDir, { recursive: true });

  for (const file of entries) {
    const source = await readJson(path.join(dir, file));
    assertString(source.version, `${product}/${file}.version`);
    assertString(source.tag, `${product}/${file}.tag`);
    assertString(source.channel, `${product}/${file}.channel`);
    assertString(source.publishedAtUtc, `${product}/${file}.publishedAtUtc`);

    if (!CHANNELS.includes(source.channel)) {
      throw new Error(`Unsupported channel "${source.channel}" in ${product}/${file}`);
    }

    if (source.requiredRuntimeId && !runtimeIds.has(source.requiredRuntimeId)) {
      throw new Error(
        `Unknown requiredRuntimeId "${source.requiredRuntimeId}" in ${product}/${file}`
      );
    }

    const changelogs = {};
    for (const locale of siteConfig.supportedLocales) {
      const mdName = `${source.tag}.${locale}.md`;
      const mdSourcePath = path.join(dir, mdName);
      const mdContent = normalizeLf(await readFile(mdSourcePath, 'utf8'));
      await writeFile(path.join(productChangelogsDir, mdName), mdContent, 'utf8');
      changelogs[locale] = `${apiBaseUrl}/changelogs/${product}/${mdName}`;
    }

    const entry = {
      version: source.version,
      tag: source.tag,
      channel: source.channel,
      published: Boolean(source.published),
      publishedAtUtc: source.publishedAtUtc,
      requiredRuntimeId: source.requiredRuntimeId ?? null,
      title: source.title ?? { ru: source.tag, en: source.tag },
      summary: source.summary ?? { ru: '', en: '' },
      changelogs,
    };

    if (product === 'game') {
      const gameDownloadBase = siteConfig.gameReleasesDownloadBase.replace(/\/$/, '');
      if (!source.binPack) {
        throw new Error(`Game release ${file} must define "binPack"`);
      }
      if (!Array.isArray(source.assetPacks) || source.assetPacks.length === 0) {
        throw new Error(`Game release ${file} must define a non-empty "assetPacks" array`);
      }

      entry.minLauncherVersion = source.minLauncherVersion ?? null;
      entry.binPack = resolvePack(
        source.binPack,
        source.tag,
        gameDownloadBase,
        `game/${file}.binPack`
      );
      entry.assetPacks = source.assetPacks.map((pack, idx) =>
        resolvePack(
          pack,
          source.tag,
          gameDownloadBase,
          `game/${file}.assetPacks[${idx}]`
        )
      );
      entry.assetIndex = source.assetIndex
        ? resolvePack(
            source.assetIndex,
            source.tag,
            gameDownloadBase,
            `game/${file}.assetIndex`
          )
        : null;
    } else {
      const launcherDownloadBase = siteConfig.launcherReleasesDownloadBase.replace(/\/$/, '');
      if (!Array.isArray(source.artifacts) || source.artifacts.length === 0) {
        throw new Error(`Launcher release ${file} must define at least one artifact`);
      }
      entry.mandatory = Boolean(source.mandatory);
      entry.minSupportedVersion = source.minSupportedVersion ?? null;
      entry.artifacts = source.artifacts.map((artifact, idx) => {
        assertString(artifact.rid, `launcher/${file}.artifacts[${idx}].rid`);
        assertString(artifact.fileName, `launcher/${file}.artifacts[${idx}].fileName`);
        assertString(artifact.sha256, `launcher/${file}.artifacts[${idx}].sha256`);

        const releaseTag = artifact.releaseTag || source.tag;
        const size = Number(artifact.size ?? artifact.sizeBytes ?? 0);

        return {
          rid: artifact.rid,
          releaseTag,
          fileName: artifact.fileName,
          url:
            artifact.url ||
            `${launcherDownloadBase}/${releaseTag}/${artifact.fileName}`,
          sha256: artifact.sha256,
          size,
          sizeBytes: size,
          archiveFormat: artifact.archiveFormat ?? 'zip',
          entryPoint: artifact.entryPoint ?? null,
          placeholder: Boolean(artifact.placeholder ?? !source.published),
        };
      });
      if (source.installer) {
        assertString(source.installer.fileName, `launcher/${file}.installer.fileName`);
        assertString(source.installer.sha256, `launcher/${file}.installer.sha256`);
        const instTag = source.installer.releaseTag || source.tag;
        const instSize = Number(source.installer.sizeBytes ?? source.installer.size ?? 0);
        entry.installer = {
          fileName: source.installer.fileName,
          url:
            source.installer.url ||
            `${launcherDownloadBase}/${instTag}/${source.installer.fileName}`,
          sha256: source.installer.sha256,
          sizeBytes: instSize,
          placeholder: Boolean(source.installer.placeholder ?? !source.published),
        };
      }
    }

    releases.push(entry);
    changelogItems.push({
      product,
      version: source.version,
      tag: source.tag,
      channel: source.channel,
      published: Boolean(source.published),
      publishedAtUtc: source.publishedAtUtc,
      locales: changelogs,
    });
  }

  releases.sort(sortReleasesDesc);
  changelogItems.sort(sortReleasesDesc);

  const channels = { alpha: null, beta: null, stable: null };
  for (const ch of CHANNELS) {
    const publishedMatch = releases.find((r) => r.channel === ch && r.published);
    const anyMatch = releases.find((r) => r.channel === ch);
    channels[ch] = publishedMatch ? publishedMatch.version : anyMatch ? anyMatch.version : null;
  }

  return { releases, channels, changelogItems };
}

function inferChannel(versionOrTag) {
  const lower = versionOrTag.toLowerCase();
  if (lower.includes('-alpha')) return 'alpha';
  if (lower.includes('-beta') || /-rc(?:\d|[.\-+]|$)/.test(lower)) return 'beta';
  return 'stable';
}

function normalizeCanonicalProduct(product) {
  const lower = String(product || '').trim().toLowerCase();
  if (lower === 'launcher' || lower === 'spectrahub' || lower === 'spectra_hub') {
    return 'spectrahub';
  }
  if (lower === 'game' || lower === 'voxelevolution' || lower === 'voxel_evolution') {
    return 'voxelevolution';
  }
  return lower;
}

function normalizeVersionKey(version, tag) {
  return String(version || tag || '').trim().replace(/^v/i, '').toLowerCase();
}

function mergeChangelogItems(releaseItems, devlogItems) {
  const byKey = new Map();
  for (const item of [...releaseItems, ...devlogItems]) {
    const key = `${normalizeCanonicalProduct(item.product)}::${normalizeVersionKey(item.version, item.tag)}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        ...item,
        locales: { ...(item.locales || {}) },
      });
      continue;
    }
    existing.locales = { ...(item.locales || {}), ...(existing.locales || {}) };
  }
  return [...byKey.values()].sort(sortReleasesDesc);
}

function extractPublishedAtUtc(markdown) {
  const match = markdown.match(/\*\*(?:Дата|Date):\*\*\s*(\d{4}-\d{2}-\d{2})/);
  return match ? `${match[1]}T00:00:00Z` : '2026-12-19T00:00:00Z';
}

async function copyAndIndexDevlogs(siteConfig, apiBaseUrl, outDevlogsDir) {
  const sourceRoot = path.join(CONTENT_DIR, 'devlogs');
  const byAppAndTag = new Map();

  for (const locale of siteConfig.supportedLocales) {
    const localeSrc = path.join(sourceRoot, locale);
    let appEntries = [];
    try {
      appEntries = await readdir(localeSrc, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const appEntry of appEntries) {
      if (!appEntry.isDirectory()) continue;
      const appId = appEntry.name;
      const appSrcDir = path.join(localeSrc, appId);
      const appOutDir = path.join(outDevlogsDir, locale, appId);
      await mkdir(appOutDir, { recursive: true });

      const files = (await readdir(appSrcDir)).sort();
      for (const file of files) {
        const srcFile = path.join(appSrcDir, file);
        const outFile = path.join(appOutDir, file);
        if (file === '.gitkeep') {
          await writeFile(outFile, '', 'utf8');
          continue;
        }
        if (!file.endsWith('.md')) continue;

        const mdContent = normalizeLf(await readFile(srcFile, 'utf8'));
        await writeFile(outFile, mdContent, 'utf8');

        const tag = file.slice(0, -3);
        const version = tag.replace(/^v/i, '');
        const key = `${appId}::${tag}`;
        const existing = byAppAndTag.get(key) ?? {
          product: appId,
          version,
          tag,
          channel: inferChannel(tag),
          published: true,
          publishedAtUtc: extractPublishedAtUtc(mdContent),
          locales: {},
        };
        existing.locales[locale] = `${apiBaseUrl}/devlogs/${locale}/${appId}/${file}`;
        byAppAndTag.set(key, existing);
      }
    }
  }

  return [...byAppAndTag.values()].sort(sortReleasesDesc);
}

async function writeJson(filePath, data) {
  const json = `${JSON.stringify(data, null, 2)}\n`;
  await writeFile(filePath, json, 'utf8');
}

async function main() {
  const siteConfig = await readJson(path.join(ROOT_DIR, 'site.config.json'));
  const apiVersion = siteConfig.apiVersion || 'v1';
  const apiBaseUrl = `${siteConfig.siteBaseUrl.replace(/\/+$/, '')}/api/${apiVersion}`;
  const outDir = path.join(OUTPUT_API_ROOT, apiVersion);
  const outChangelogsDir = path.join(outDir, 'changelogs');
  const outDevlogsDir = path.join(outDir, 'devlogs');
  const generatedAtUtc = new Date().toISOString();

  await rm(OUTPUT_API_ROOT, { recursive: true, force: true });
  await mkdir(outChangelogsDir, { recursive: true });
  await mkdir(outDevlogsDir, { recursive: true });

  const runtimes = await loadRuntimes(siteConfig);
  const runtimeIds = new Set(runtimes.map((r) => r.id));
  const projects = await loadProjects(siteConfig);

  const game = await loadProductReleases(
    'game',
    siteConfig,
    runtimeIds,
    apiBaseUrl,
    outChangelogsDir
  );
  const launcher = await loadProductReleases(
    'launcher',
    siteConfig,
    runtimeIds,
    apiBaseUrl,
    outChangelogsDir
  );
  const devlogItems = await copyAndIndexDevlogs(siteConfig, apiBaseUrl, outDevlogsDir);

  await writeJson(path.join(outDir, 'runtimes.json'), {
    schemaVersion: '1.0',
    generatedAtUtc,
    releasesRepo: siteConfig.launcherReleasesRepo,
    runtimes,
  });

  await writeJson(path.join(outDir, 'game-manifest.json'), {
    schemaVersion: '1.0',
    product: 'game',
    generatedAtUtc,
    apiBaseUrl,
    releasesRepo: siteConfig.gameReleasesRepo,
    channels: game.channels,
    releases: game.releases,
  });

  await writeJson(path.join(outDir, 'launcher-manifest.json'), {
    schemaVersion: '1.0',
    product: 'launcher',
    generatedAtUtc,
    apiBaseUrl,
    releasesRepo: siteConfig.launcherReleasesRepo,
    channels: launcher.channels,
    releases: launcher.releases,
  });

  await writeJson(path.join(outChangelogsDir, 'index.json'), {
    schemaVersion: '1.0',
    generatedAtUtc,
    items: mergeChangelogItems([...game.changelogItems, ...launcher.changelogItems], devlogItems),
  });

  await writeJson(path.join(outDir, 'catalog.json'), {
    schemaVersion: '1.0',
    generatedAtUtc,
    siteBaseUrl: siteConfig.siteBaseUrl.replace(/\/+$/, ''),
    projects,
  });

  console.log(
    `[generate-api] Generated /api/${apiVersion}/*: ` +
      `${game.releases.length} game release(s), ` +
      `${launcher.releases.length} launcher release(s), ` +
      `${devlogItems.length} devlog(s), ` +
      `${runtimes.length} runtime(s), ` +
      `${projects.length} project(s).`
  );
}

main().catch((err) => {
  console.error('[generate-api] Failed:', err.message);
  process.exit(1);
});
