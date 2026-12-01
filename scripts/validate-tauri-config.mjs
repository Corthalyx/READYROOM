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

// 1. Ensure npm standardization (no bun.lock) and validate package/tauri alignment
if (fs.existsSync(path.join(root, 'bun.lock'))) {
  fail('Obsolete bun.lock detected. Repository must remain standardized on npm + package-lock.json.');
}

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
  if (pkg.devDependencies?.typescript !== '5.9.3') {
    fail(`package.json devDependencies.typescript must be pinned to "5.9.3" for cross-platform builds (got "${pkg.devDependencies?.typescript}").`);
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

  // Strict CSP hardening checks
  const csp = tauriConf.app?.security?.csp ?? {};
  if (typeof csp['connect-src'] !== 'string' || csp['connect-src'].includes('https:')) {
    fail('tauri.conf.json CSP connect-src must not permit blanket https: outbound origins.');
  }
  if (typeof csp['media-src'] !== 'string' || csp['media-src'].includes('https:')) {
    fail('tauri.conf.json CSP media-src must not permit blanket https: media origins.');
  }
  if (typeof csp['script-src'] !== 'string' || csp['script-src'].includes("'unsafe-inline'")) {
    fail("tauri.conf.json CSP script-src must not permit 'unsafe-inline'.");
  }
  if (csp['object-src'] !== "'none'" || csp['base-uri'] !== "'self'" || csp['frame-ancestors'] !== "'none'") {
    fail("tauri.conf.json CSP must enforce object-src 'none', base-uri 'self', and frame-ancestors 'none'.");
  }

  for (const iconRel of tauriConf.bundle?.icon ?? []) {
    assertExists(path.join('src-tauri', iconRel));
  }
  assertExists('src-tauri/app-icon.svg');
  assertExists('src-tauri/icons/android/mipmap-xxxhdpi/ic_launcher.png');
}

// 2. Validate Web/PWA public branding assets
for (const pwaAsset of [
  'public/favicon.svg',
  'public/manifest.webmanifest',
  'public/apple-touch-icon.png',
  'public/pwa-192x192.png',
  'public/pwa-512x512.png',
  'public/pwa-maskable-512x512.png',
]) {
  assertExists(pwaAsset);
}

// 3. Validate Cargo.toml crate types and mobile entry point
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

// 4. Validate capabilities (least-privilege check)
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

// 5. Validate GitHub Actions workflow files exist and contain required triggers/guards
assertExists('scripts/configure-android-signing.mjs');
assertExists('scripts/stage-android-assets.mjs');
assertExists('scripts/ensure-tauri-binding.mjs');
assertExists('scripts/stage-desktop-assets.mjs');

const workflowChecks = [
  {
    file: '.github/workflows/build-desktop.yml',
    mustContain: [
      'tauri-apps/tauri-action',
      'windows-latest',
      'macos-latest',
      'ubuntu-22.04',
      'releaseDraft: true',
      'workflow_dispatch',
      'workflow_call',
      'npm ci --include=optional',
      'scripts/ensure-tauri-binding.mjs',
      'scripts/stage-desktop-assets.mjs',
      '@tauri-apps/cli-win32-x64-msvc',
      '@tauri-apps/cli-darwin-arm64',
      '@tauri-apps/cli-darwin-x64',
      '@tauri-apps/cli-linux-x64-gnu',
    ],
    mustNotContain: ['npm install'],
  },
  {
    file: '.github/workflows/build-android.yml',
    mustContain: [
      'actions/setup-java@v4',
      'android-actions/setup-android@v3',
      'aarch64-linux-android',
      'npx tauri android init --ci --skip-targets-install',
      'npx tauri android build --apk',
      'scripts/configure-android-signing.mjs',
      'scripts/stage-android-assets.mjs',
      'scripts/ensure-tauri-binding.mjs',
      'apksigner',
      'jarsigner -verify',
      'workflow_dispatch',
      'workflow_call',
      'npm ci --include=optional',
      'steps.check_signing.outputs.enabled',
    ],
    mustNotContain: ['npm install', 'if: env.HAS_ANDROID_KEYSTORE'],
  },
  {
    file: '.github/workflows/release.yml',
    mustContain: [
      'tags:',
      'workflow_dispatch',
      'build-desktop.yml',
      'build-android.yml',
      'secrets: inherit',
      'create_draft_release: false',
      'draft: true',
      'softprops/action-gh-release@v2',
    ],
    mustNotContain: ['create_draft_release: true'],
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
  console.log('Tauri 2 configuration, CSP hardening, PWA assets, package-lock sync, capabilities, and workflow definitions validated successfully.');
}
