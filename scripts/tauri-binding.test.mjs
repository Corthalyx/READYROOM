import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveTauriNativeBindingPackage,
  resolveTauriTargetBindingPackage,
} from './ensure-tauri-binding.mjs';

test('resolveTauriNativeBindingPackage maps all desktop runners accurately', () => {
  assert.equal(resolveTauriNativeBindingPackage('win32', 'x64'), '@tauri-apps/cli-win32-x64-msvc');
  assert.equal(resolveTauriNativeBindingPackage('darwin', 'arm64'), '@tauri-apps/cli-darwin-arm64');
  assert.equal(resolveTauriNativeBindingPackage('darwin', 'x64'), '@tauri-apps/cli-darwin-x64');
  assert.equal(resolveTauriNativeBindingPackage('linux', 'x64'), '@tauri-apps/cli-linux-x64-gnu');

  assert.throws(() => resolveTauriNativeBindingPackage('freebsd', 'x64'), /Unsupported runner platform/);
});

test('resolveTauriTargetBindingPackage maps matrix IDs to expected native CLI packages', () => {
  assert.equal(resolveTauriTargetBindingPackage('windows-x64'), '@tauri-apps/cli-win32-x64-msvc');
  assert.equal(resolveTauriTargetBindingPackage('macos-arm64'), '@tauri-apps/cli-darwin-arm64');
  assert.equal(resolveTauriTargetBindingPackage('macos-x64'), '@tauri-apps/cli-darwin-x64');
  assert.equal(resolveTauriTargetBindingPackage('linux-x64'), '@tauri-apps/cli-linux-x64-gnu');
});
