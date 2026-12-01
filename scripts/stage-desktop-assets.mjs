import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(full, ...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

export function mapDesktopAssetName(filePath, targetId, version) {
  const normalized = filePath.replace(/\\/g, '/');
  const lower = normalized.toLowerCase();

  if (targetId === 'windows-x64') {
    if (lower.endsWith('.exe')) return `READYROOM-Windows-x64-v${version}-setup.exe`;
    if (lower.endsWith('.msi')) return `READYROOM-Windows-x64-v${version}.msi`;
  }

  if (targetId === 'macos-arm64' || targetId === 'macos-x64') {
    const arch = targetId === 'macos-arm64' ? 'arm64' : 'x64';
    if (lower.endsWith('.dmg')) return `READYROOM-macOS-${arch}-v${version}.dmg`;
    if (lower.endsWith('.app.tar.gz')) return `READYROOM-macOS-${arch}-v${version}.app.tar.gz`;
  }

  if (targetId === 'linux-x64') {
    if (lower.endsWith('.appimage')) return `READYROOM-Linux-x64-v${version}.AppImage`;
    if (lower.endsWith('.deb')) return `READYROOM-Linux-x64-v${version}.deb`;
    if (lower.endsWith('.rpm')) return `READYROOM-Linux-x64-v${version}.rpm`;
  }

  return null;
}

function getBundleRoot(root, rustTarget) {
  return path.join(root, 'src-tauri', 'target', rustTarget, 'release', 'bundle');
}

function main() {
  const targetId = process.argv[2] || process.env.DESKTOP_TARGET_ID;
  const rustTarget = process.argv[3] || process.env.RUST_TARGET;
  if (!targetId || !rustTarget) {
    throw new Error('Usage: node scripts/stage-desktop-assets.mjs <targetId> <rustTarget>');
  }

  const root = process.cwd();
  const tauriConf = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri', 'tauri.conf.json'), 'utf8'));
  const version = tauriConf.version;
  const bundleRoot = getBundleRoot(root, rustTarget);
  const stageDir = path.join(root, 'dist-desktop');

  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  if (!fs.existsSync(bundleRoot)) {
    throw new Error(`Expected Tauri desktop bundle directory does not exist: ${bundleRoot}`);
  }

  const allEntries = walk(bundleRoot);
  const seenTargets = new Set();
  const staged = [];

  for (const entry of allEntries) {
    if (!fs.statSync(entry).isFile()) continue;
    const targetName = mapDesktopAssetName(entry, targetId, version);
    if (!targetName) continue;
    if (seenTargets.has(targetName)) {
      throw new Error(`Duplicate staged desktop artifact name: ${targetName}`);
    }
    const stat = fs.statSync(entry);
    if (stat.size < 1024) {
      throw new Error(`Desktop installer looks suspiciously small (${stat.size} bytes): ${entry}`);
    }
    const dest = path.join(stageDir, targetName);
    fs.copyFileSync(entry, dest);
    seenTargets.add(targetName);
    staged.push({ targetName, sizeBytes: stat.size });
  }

  // On macOS, ensure an archived .app bundle is always present even when updater artifacts are not enabled.
  if (targetId === 'macos-arm64' || targetId === 'macos-x64') {
    const arch = targetId === 'macos-arm64' ? 'arm64' : 'x64';
    const expectedAppArchive = `READYROOM-macOS-${arch}-v${version}.app.tar.gz`;
    if (!seenTargets.has(expectedAppArchive)) {
      const macosDir = path.join(bundleRoot, 'macos');
      const appBundle = fs.existsSync(macosDir)
        ? fs.readdirSync(macosDir).find((name) => name.toLowerCase().endsWith('.app'))
        : null;
      if (!appBundle) {
        throw new Error(`Expected macOS .app bundle under ${macosDir}, but none was found.`);
      }
      const destArchive = path.join(stageDir, expectedAppArchive);
      execFileSync('tar', ['-czf', destArchive, '-C', macosDir, appBundle], { stdio: 'inherit' });
      const sizeBytes = fs.statSync(destArchive).size;
      if (sizeBytes < 1024) {
        throw new Error(`Archived macOS .app bundle looks invalid (${sizeBytes} bytes).`);
      }
      seenTargets.add(expectedAppArchive);
      staged.push({ targetName: expectedAppArchive, sizeBytes });
    }
  }

  const requiredExtensionsByTarget = {
    'windows-x64': ['.exe', '.msi'],
    'macos-arm64': ['.dmg', '.app.tar.gz'],
    'macos-x64': ['.dmg', '.app.tar.gz'],
    'linux-x64': ['.AppImage', '.deb', '.rpm'],
  };

  const required = requiredExtensionsByTarget[targetId] ?? [];
  for (const suffix of required) {
    if (![...seenTargets].some((name) => name.endsWith(suffix))) {
      throw new Error(`Missing required ${targetId} desktop installer matching ${suffix} in ${bundleRoot}`);
    }
  }

  console.log(`Staged ${staged.length} READYROOM ${targetId} artifact(s):`);
  for (const item of staged) {
    console.log(` - ${item.targetName} (${(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB)`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
