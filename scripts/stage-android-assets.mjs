import fs from 'node:fs';
import path from 'node:path';

function hasExactSegment(segments, target) {
  return segments.includes(target);
}

function hasExactToken(text, token) {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?:^|[-_./])${escaped}(?:[-_./]|$)`);
  return pattern.test(text);
}

function detectAndroidArch(filePath, ext) {
  const normalizedPath = filePath.replace(/\\/g, '/').toLowerCase();
  const segments = normalizedPath.split('/').filter(Boolean);
  const baseName = path.basename(normalizedPath, ext);

  // 1. Match exact path segments first (matches Tauri 2 actual output directories:
  //    apk/arm/release/, apk/arm64/release/, apk/x86/release/, apk/x86_64/release/,
  //    plus legacy Gradle split folders arm64-v8a / armeabi-v7a).
  if (hasExactSegment(segments, 'arm64') || hasExactSegment(segments, 'arm64-v8a')) {
    return 'arm64';
  }
  if (hasExactSegment(segments, 'armeabi-v7a')) {
    return 'armeabi-v7a';
  }
  if (hasExactSegment(segments, 'arm')) {
    return 'arm';
  }
  if (hasExactSegment(segments, 'x86_64')) {
    return 'x86_64';
  }
  if (hasExactSegment(segments, 'x86')) {
    return 'x86';
  }

  // 2. Fallback to exact token matches in filename (never match x86 inside x86_64 or arm inside arm64).
  if (hasExactToken(baseName, 'arm64-v8a') || hasExactToken(baseName, 'arm64')) {
    return 'arm64';
  }
  if (hasExactToken(baseName, 'armeabi-v7a')) {
    return 'armeabi-v7a';
  }
  if (hasExactToken(baseName, 'arm')) {
    return 'arm';
  }
  if (hasExactToken(baseName, 'x86_64')) {
    return 'x86_64';
  }
  if (/(?:^|[-./])x86(?:[-./]|$)/.test(baseName)) {
    return 'x86';
  }

  // 3. Only identify universal outputs when NO ABI-specific segment or token matched.
  if (
    hasExactSegment(segments, 'universal') ||
    hasExactSegment(segments, 'universalrelease') ||
    hasExactToken(baseName, 'universal') ||
    (ext === '.aab' && /(?:^|\/)bundle\/release\/[^/]+\.aab$/.test(normalizedPath))
  ) {
    return 'universal';
  }

  return null;
}

export function mapAndroidAssetName(filePath, version, isSignedRun) {
  const baseName = path.basename(filePath).toLowerCase();
  const ext = path.extname(baseName);

  if (ext !== '.apk' && ext !== '.aab') {
    return null;
  }

  const arch = detectAndroidArch(filePath, ext);
  if (!arch) {
    throw new Error(`Unable to determine exact ABI/architecture for Android output: ${filePath}`);
  }

  const fileMarkedUnsigned = baseName.includes('-unsigned') || !isSignedRun;
  const statusSuffix = fileMarkedUnsigned ? '-unsigned' : '';
  return `READYROOM-Android-${arch}-v${version}${statusSuffix}${ext}`;
}

export function planAndroidStaging(filePaths, version, isSignedRun) {
  const seenTargets = new Map();
  const plan = [];

  for (const srcFile of filePaths) {
    const targetName = mapAndroidAssetName(srcFile, version, isSignedRun);
    if (!targetName) continue;

    const existingSrc = seenTargets.get(targetName);
    if (existingSrc) {
      throw new Error(
        `Duplicate Android output filename detected: ${targetName} (from ${existingSrc} and ${srcFile})`
      );
    }

    seenTargets.set(targetName, srcFile);
    plan.push({ srcFile, targetName });
  }

  return plan;
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function assertValidZipContainer(filePath) {
  const stat = fs.statSync(filePath);
  if (stat.size < 1024) {
    throw new Error(`Android artifact appears suspiciously small (${stat.size} bytes): ${filePath}`);
  }
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(4);
    fs.readSync(fd, header, 0, 4, 0);
    // APK and AAB files are ZIP archives starting with PK\x03\x04
    if (header[0] !== 0x50 || header[1] !== 0x4b || header[2] !== 0x03 || header[3] !== 0x04) {
      throw new Error(`Invalid APK/AAB archive signature (expected PK ZIP header) in ${filePath}`);
    }
  } finally {
    fs.closeSync(fd);
  }
}

function main() {
  const root = process.cwd();
  const tauriConf = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri', 'tauri.conf.json'), 'utf8'));
  const version = tauriConf.version;
  const isSignedRun = process.env.ANDROID_SIGNING_ENABLED === 'true';

  const apkRoot = path.join(root, 'src-tauri', 'gen', 'android', 'app', 'build', 'outputs', 'apk');
  const bundleRoot = path.join(root, 'src-tauri', 'gen', 'android', 'app', 'build', 'outputs', 'bundle');
  const stageDir = path.join(root, 'dist-android');

  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  const candidates = [...walkFiles(apkRoot), ...walkFiles(bundleRoot)].filter((file) => {
    const lower = file.replace(/\\/g, '/').toLowerCase();
    return (lower.endsWith('.apk') || lower.endsWith('.aab')) && !lower.includes('/debug/');
  });

  if (candidates.length === 0) {
    throw new Error('No release APK or AAB outputs were generated by Gradle/Tauri.');
  }

  const plan = planAndroidStaging(candidates, version, isSignedRun);
  if (plan.length === 0) {
    throw new Error('Found Android build files, but none matched releasable APK/AAB outputs.');
  }

  const staged = [];
  for (const { srcFile, targetName } of plan) {
    assertValidZipContainer(srcFile);
    const destFile = path.join(stageDir, targetName);
    fs.copyFileSync(srcFile, destFile);
    staged.push({ targetName, sizeBytes: fs.statSync(destFile).size });
  }

  console.log(`Staged ${staged.length} READYROOM Android artifact(s) (${isSignedRun ? 'signed' : 'unsigned'}):`);
  for (const item of staged) {
    console.log(` - ${item.targetName} (${(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB)`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
