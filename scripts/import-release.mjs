import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME_RELEASES_DIR = path.join(ROOT_DIR, 'content', 'releases', 'game');
const ALLOWED_CHANNELS = new Set(['alpha', 'beta', 'stable']);
const EXPECTED_ASSET_PACK_IDS = ['assets-data', 'assets-textures', 'assets-audio'];

function printUsage() {
  console.error(
    'Usage: npm run import-release -- <path_to_release-manifest-entry.json> [--channel alpha|beta|stable] [--published]'
  );
}

function parseArgs(argv) {
  let inputPath = null;
  let channel = null;
  let published = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--channel') {
      channel = argv[i + 1] ?? null;
      i += 1;
    } else if (arg === '--published') {
      published = true;
    } else if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    } else if (!arg.startsWith('--') && !inputPath) {
      inputPath = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!inputPath) {
    printUsage();
    throw new Error('Missing path to release-manifest-entry.json');
  }

  if (channel && !ALLOWED_CHANNELS.has(channel)) {
    throw new Error(`Invalid channel "${channel}". Expected: alpha, beta, or stable.`);
  }

  return { inputPath, channel, published };
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function normalizePack(pack, fallbackTag, fallbackId) {
  if (!pack || typeof pack !== 'object') {
    throw new Error(`Missing or invalid pack object (${fallbackId})`);
  }
  if (typeof pack.fileName !== 'string' || !pack.fileName.trim()) {
    throw new Error(`Pack "${fallbackId}" is missing fileName`);
  }
  if (typeof pack.sha256 !== 'string' || !pack.sha256.trim()) {
    throw new Error(`Pack "${fallbackId}" is missing sha256`);
  }

  const normalized = {
    releaseTag:
      typeof pack.releaseTag === 'string' && pack.releaseTag.trim()
        ? pack.releaseTag.trim()
        : fallbackTag,
    fileName: pack.fileName.trim(),
    size: Number(pack.size ?? pack.sizeBytes ?? 0),
    sha256: pack.sha256.trim().toLowerCase(),
  };

  const resolvedId = pack.id ?? pack.packId ?? fallbackId;
  if (resolvedId) {
    normalized.id = String(resolvedId);
  }
  if (pack.rid) {
    normalized.rid = String(pack.rid);
  }
  if (pack.entryPoint) {
    normalized.entryPoint = String(pack.entryPoint);
  }
  return normalized;
}

function inferChannel(version, explicitChannel) {
  if (explicitChannel) {
    return explicitChannel;
  }
  const lower = version.toLowerCase();
  if (lower.includes('alpha')) return 'alpha';
  if (lower.includes('beta')) return 'beta';
  return 'stable';
}

async function ensureChangelogTemplate(filePath, content) {
  if (await fileExists(filePath)) {
    return false;
  }
  await writeFile(filePath, content, 'utf8');
  return true;
}

async function main() {
  const { inputPath, channel, published } = parseArgs(process.argv.slice(2));
  const resolvedInput = path.resolve(process.cwd(), inputPath);
  const raw = JSON.parse(await readFile(resolvedInput, 'utf8'));

  if (typeof raw.version !== 'string' || !raw.version.trim()) {
    throw new Error('Input JSON is missing a valid "version" field.');
  }

  const cleanVersion = raw.version.trim().replace(/^v/i, '');
  const tag =
    typeof raw.tag === 'string' && raw.tag.trim()
      ? raw.tag.trim()
      : `v${cleanVersion}`;

  await mkdir(GAME_RELEASES_DIR, { recursive: true });
  const targetJsonPath = path.join(GAME_RELEASES_DIR, `${tag}.json`);

  let existing = null;
  if (await fileExists(targetJsonPath)) {
    existing = JSON.parse(await readFile(targetJsonPath, 'utf8'));
  }

  const binPack = normalizePack(raw.binPack, tag, 'bin-win-x64');
  if (!binPack.rid) {
    binPack.rid = 'win-x64';
  }
  if (!binPack.entryPoint) {
    binPack.entryPoint = 'VoxelEvolution.exe';
  }

  if (!Array.isArray(raw.assetPacks) || raw.assetPacks.length === 0) {
    throw new Error('Input JSON must define a non-empty "assetPacks" array.');
  }
  const assetPacks = raw.assetPacks.map((pack, idx) =>
    normalizePack(
      pack,
      tag,
      pack.id || pack.packId || EXPECTED_ASSET_PACK_IDS[idx] || `assets-${idx + 1}`
    )
  );
  const foundPackIds = new Set(assetPacks.map((pack) => pack.id));
  const missingStandardPacks = EXPECTED_ASSET_PACK_IDS.filter((id) => !foundPackIds.has(id));
  if (missingStandardPacks.length > 0) {
    console.warn(
      `[import-release] Notice: standard asset pack(s) not present: ${missingStandardPacks.join(', ')}`
    );
  }

  const assetIndex = raw.assetIndex
    ? (() => {
        const idx = normalizePack(raw.assetIndex, tag, '');
        delete idx.id;
        return idx;
      })()
    : null;

  const merged = {
    version: cleanVersion,
    tag,
    channel: inferChannel(cleanVersion, channel ?? existing?.channel ?? raw.channel),
    published: published || Boolean(raw.published),
    publishedAtUtc:
      raw.publishedAtUtc ?? existing?.publishedAtUtc ?? new Date().toISOString(),
    requiredRuntimeId:
      raw.requiredRuntimeId ?? existing?.requiredRuntimeId ?? 'dotnet-10.0-win-x64',
    minLauncherVersion:
      raw.minLauncherVersion ?? existing?.minLauncherVersion ?? '0.1.0.0.0.0-alpha',
    title: existing?.title ?? {
      ru: `VoxelEvolution ${cleanVersion}`,
      en: `VoxelEvolution ${cleanVersion}`,
    },
    summary: existing?.summary ?? {
      ru: `Релиз VoxelEvolution ${cleanVersion}.`,
      en: `VoxelEvolution ${cleanVersion} release.`,
    },
    binPack,
    assetPacks,
    assetIndex,
  };

  await writeFile(targetJsonPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');

  const ruCreated = await ensureChangelogTemplate(
    path.join(GAME_RELEASES_DIR, `${tag}.ru.md`),
    `# VoxelEvolution ${tag}\n\n## Основные изменения\n- TODO: опишите ключевые изменения релиза.\n`
  );
  const enCreated = await ensureChangelogTemplate(
    path.join(GAME_RELEASES_DIR, `${tag}.en.md`),
    `# VoxelEvolution ${tag}\n\n## Highlights\n- TODO: describe key changes in this release.\n`
  );

  console.log(
    `[import-release] ${existing ? 'Updated' : 'Created'} ${path.relative(ROOT_DIR, targetJsonPath)} ` +
      `(channel=${merged.channel}, published=${merged.published}, assetPacks=${assetPacks.length})`
  );
  console.log(
    `[import-release] Changelogs: ru=${ruCreated ? 'created' : 'preserved'}, en=${enCreated ? 'created' : 'preserved'}`
  );
}

main().catch((err) => {
  console.error('[import-release] Failed:', err.message);
  process.exit(1);
});
