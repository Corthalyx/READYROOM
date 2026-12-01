import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

export const TAURI_NATIVE_BINDINGS = Object.freeze({
  'win32:x64': '@tauri-apps/cli-win32-x64-msvc',
  'darwin:arm64': '@tauri-apps/cli-darwin-arm64',
  'darwin:x64': '@tauri-apps/cli-darwin-x64',
  'linux:x64': '@tauri-apps/cli-linux-x64-gnu',
});

export function resolveTauriNativeBindingPackage(platform, arch) {
  const key = `${platform}:${arch}`;
  const pkg = TAURI_NATIVE_BINDINGS[key];
  if (!pkg) {
    throw new Error(`Unsupported runner platform/architecture for Tauri CLI native binding: ${key}`);
  }
  return pkg;
}

export function resolveTauriTargetBindingPackage(targetId) {
  switch (targetId) {
    case 'windows-x64':
      return resolveTauriNativeBindingPackage('win32', 'x64');
    case 'macos-arm64':
      return resolveTauriNativeBindingPackage('darwin', 'arm64');
    case 'macos-x64':
      return resolveTauriNativeBindingPackage('darwin', 'x64');
    case 'linux-x64':
      return resolveTauriNativeBindingPackage('linux', 'x64');
    default:
      throw new Error(`Unknown desktop matrix target: ${targetId}`);
  }
}

function getInstalledPackageVersion(pkgName) {
  try {
    const pkgJsonPath = require.resolve(`${pkgName}/package.json`, { paths: [process.cwd()] });
    const parsed = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    return { installed: true, version: parsed.version, pkgJsonPath };
  } catch {
    return { installed: false, version: null, pkgJsonPath: null };
  }
}

function runCommand(cmd, args) {
  const useShell = process.platform === 'win32';
  return execFileSync(cmd, args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: useShell,
  });
}

function main() {
  const cliInfo = getInstalledPackageVersion('@tauri-apps/cli');
  if (!cliInfo.installed || !cliInfo.version) {
    throw new Error('@tauri-apps/cli is not installed in node_modules. Run `npm ci --include=optional` first.');
  }

  const hostPkg = resolveTauriNativeBindingPackage(process.platform, process.arch);
  const expectedTargetBinding = process.env.EXPECTED_TAURI_BINDING;

  if (expectedTargetBinding) {
    const validBindings = new Set(Object.values(TAURI_NATIVE_BINDINGS));
    if (!validBindings.has(expectedTargetBinding)) {
      throw new Error(`Invalid EXPECTED_TAURI_BINDING value: ${expectedTargetBinding}`);
    }
    if (
      expectedTargetBinding !== hostPkg &&
      !(process.platform === 'darwin' && process.arch === 'arm64' && expectedTargetBinding === '@tauri-apps/cli-darwin-x64')
    ) {
      throw new Error(
        `Host binding mismatch: runner (${process.platform}:${process.arch}) requires ${hostPkg}, but EXPECTED_TAURI_BINDING is ${expectedTargetBinding}`
      );
    }
  }

  let bindingInfo = getInstalledPackageVersion(hostPkg);
  if (!bindingInfo.installed || bindingInfo.version !== cliInfo.version) {
    console.log(`Installing missing/mismatched Tauri native binding ${hostPkg}@${cliInfo.version} (--no-save)...`);
    runCommand('npm', ['install', '--no-save', '--include=optional', `${hostPkg}@${cliInfo.version}`]);
    bindingInfo = getInstalledPackageVersion(hostPkg);
  }

  if (!bindingInfo.installed || bindingInfo.version !== cliInfo.version) {
    throw new Error(
      `Failed to verify Tauri native binding ${hostPkg}@${cliInfo.version}. Found: ${bindingInfo.version ?? 'missing'}`
    );
  }

  const pkgDir = path.dirname(bindingInfo.pkgJsonPath);
  const hasNativeBinary = fs.readdirSync(pkgDir).some((file) => file.endsWith('.node'));
  if (!hasNativeBinary) {
    throw new Error(`Resolved ${hostPkg} at ${pkgDir}, but no .node native binary was found.`);
  }

  const cliEntry = path.join(path.dirname(cliInfo.pkgJsonPath), 'tauri.js');
  const versionOutput = execFileSync(process.execPath, [cliEntry, '--version'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

  console.log(`Verified ${hostPkg}@${bindingInfo.version} -> ${versionOutput}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
