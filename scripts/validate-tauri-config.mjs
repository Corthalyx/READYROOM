import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function fail(message) {
  console.error(`VALIDATION ERROR: ${message}`);
  process.exitCode = 1;
}

function assertExists(relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) {
    fail(`Missing required file: ${relPath}`);
    return null;
  }
  return full;
}

// 1. Validate package.json, package-lock.json & tauri.conf.json alignment
const pkgPath = assertExists('package.json');
const lockPath = assertExists('package-lock.json');
const tauriConfPath = assertExists('src-tauri/tauri.conf.json');
const cargoPath = assertExists('src-tauri/Cargo.toml');

if (pkgPath && lockPath) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  if (lock.name !== pkg.name || lock.version !== pkg.version) {
    fail(`package-lock.json (${lock.name}@${lock.version}) is out of sync with package.json (${pkg.name}@${pkg.version}).`);
  }
  const rootEsbuild = lock.packages?.['node_modules/esbuild']?.version;
  if (rootEsbuild && !/^0\.(27|28)\./.test(rootEsbuild)) {
    fail(`Incompatible root esbuild version in package-lock.json: ${rootEsbuild} (Vite 8 requires ^0.27.0 || ^0.28.0).`);
  }
}

if (pkgPath && tauriConfPath) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8'));

  if (!tauriConf.productName || typeof tauriConf.productName !== 'string') {
    fail('tauri.conf.json must define productName.');
  }
  if (!tauriConf.identifier || !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(tauriConf.identifier)) {
    fail(`Invalid Android/desktop reverse-DNS identifier in tauri.conf.json: ${tauriConf.identifier}`);
  }
  if (tauriConf.version !== pkg.version) {
    fail(`Version mismatch: package.json (${pkg.version}) vs tauri.conf.json (${tauriConf.version}).`);
  }
  if (tauriConf.build?.frontendDist !== '../dist') {
    fail(`tauri.conf.json build.frontendDist must be "../dist", got "${tauriConf.build?.frontendDist}".`);
  }
  if (!tauriConf.build?.beforeBuildCommand || !tauriConf.build?.beforeDevCommand) {
    fail('tauri.conf.json must define beforeDevCommand and beforeBuildCommand.');
  }

  for (const iconRel of tauriConf.bundle?.icon ?? []) {
    assertExists(path.join('src-tauri', iconRel));
  }
  assertExists('src-tauri/icons/android/mipmap-xxxhdpi/ic_launcher.png');
}

// 2. Validate Cargo.toml crate types and mobile entry point
if (cargoPath) {
  const cargoText = fs.readFileSync(cargoPath, 'utf8');
  for (const crateType of ['staticlib', 'cdylib', 'rlib']) {
    if (!cargoText.includes(crateType)) {
      fail(`src-tauri/Cargo.toml [lib] crate-type missing "${crateType}".`);
    }
  }
}

const libRsPath = assertExists('src-tauri/src/lib.rs');
if (libRsPath) {
  const libText = fs.readFileSync(libRsPath, 'utf8');
  if (!libText.includes('tauri::mobile_entry_point')) {
    fail('src-tauri/src/lib.rs must annotate entry point with #[cfg_attr(mobile, tauri::mobile_entry_point)].');
  }
}
assertExists('src-tauri/src/main.rs');
assertExists('src-tauri/build.rs');

// 3. Validate capabilities (least-privilege check)
const capFiles = [
  'src-tauri/capabilities/default.json',
  'src-tauri/capabilities/desktop.json',
  'src-tauri/capabilities/mobile.json',
];
for (const capRel of capFiles) {
  const capFull = assertExists(capRel);
  if (capFull) {
    const cap = JSON.parse(fs.readFileSync(capFull, 'utf8'));
    if (!cap.identifier || !Array.isArray(cap.permissions) || cap.permissions.length === 0) {
      fail(`Capability file ${capRel} must declare identifier and permissions.`);
    }
    const serialized = JSON.stringify(cap.permissions);
    if (serialized.includes('shell:allow-execute') || serialized.includes('fs:allow-write-all')) {
      fail(`Excessive wildcard permissions detected in ${capRel}.`);
    }
  }
}

// 4. Validate GitHub Actions workflow files exist and contain required triggers/guards
const workflowChecks = [
  {
    file: '.github/workflows/build-desktop.yml',
    mustContain: ['tauri-apps/tauri-action', 'windows-latest', 'macos-latest', 'ubuntu-22.04', 'releaseDraft: true', 'workflow_dispatch', 'npm ci'],
    mustNotContain: ['npm install'],
  },
  {
    file: '.github/workflows/build-android.yml',
    mustContain: ['actions/setup-java@v4', 'android-actions/setup-android@v3', 'aarch64-linux-android', 'npx tauri android init --ci --skip-targets-install', 'npx tauri android build --apk --aab', 'workflow_dispatch', 'npm ci', 'steps.check_signing.outputs.enabled'],
    mustNotContain: ['npm install', 'if: env.HAS_ANDROID_KEYSTORE'],
  },
  {
    file: '.github/workflows/release.yml',
    mustContain: ['workflow_dispatch', 'build-desktop.yml', 'build-android.yml', 'secrets: inherit'],
    mustNotContain: [],
  },
];

for (const check of workflowChecks) {
  const full = assertExists(check.file);
  if (full) {
    const text = fs.readFileSync(full, 'utf8');
    for (const token of check.mustContain) {
      if (!text.includes(token)) {
        fail(`${check.file} missing expected token: ${token}`);
      }
    }
    for (const forbidden of check.mustNotContain) {
      if (text.includes(forbidden)) {
        fail(`${check.file} contains forbidden token: ${forbidden}`);
      }
    }
  }
}

if (!process.exitCode) {
  console.log('Tauri 2 configuration, package-lock sync, capabilities, icons, and workflow definitions validated successfully.');
}
