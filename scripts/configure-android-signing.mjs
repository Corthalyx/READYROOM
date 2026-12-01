import fs from 'node:fs';
import path from 'node:path';

export function patchAndroidBuildGradle(gradleSource) {
  if (gradleSource.includes('// READYROOM_RELEASE_SIGNING')) {
    return gradleSource;
  }

  const signingHelper = `// READYROOM_RELEASE_SIGNING
val readyroomKeystorePropertiesFile = rootProject.file("keystore.properties")
val readyroomKeystoreProperties = java.util.Properties()
if (readyroomKeystorePropertiesFile.exists()) {
    readyroomKeystorePropertiesFile.inputStream().use { readyroomKeystoreProperties.load(it) }
}
`;

  let updated = signingHelper + gradleSource;

  const signingConfigsBlock = `    signingConfigs {
        if (readyroomKeystorePropertiesFile.exists()) {
            create("release") {
                val storePath = readyroomKeystoreProperties.getProperty("storeFile")
                if (!storePath.isNullOrBlank()) {
                    storeFile = file(storePath)
                }
                storePassword = readyroomKeystoreProperties.getProperty("storePassword")
                    ?: readyroomKeystoreProperties.getProperty("password")
                keyAlias = readyroomKeystoreProperties.getProperty("keyAlias")
                keyPassword = readyroomKeystoreProperties.getProperty("keyPassword")
                    ?: readyroomKeystoreProperties.getProperty("password")
            }
        }
    }
`;

  if (/buildTypes\s*\{/.test(updated)) {
    updated = updated.replace(/([ \t]*buildTypes\s*\{)/, `${signingConfigsBlock}$1`);
  } else if (/android\s*\{/.test(updated)) {
    updated = updated.replace(/(android\s*\{)/, `$1\n${signingConfigsBlock}`);
  } else {
    throw new Error('Could not locate android { ... } block in build.gradle.kts');
  }

  if (/getByName\("release"\)\s*\{/.test(updated)) {
    updated = updated.replace(
      /(getByName\("release"\)\s*\{)/,
      `$1\n            if (readyroomKeystorePropertiesFile.exists()) {\n                signingConfig = signingConfigs.getByName("release")\n            }`
    );
  } else if (/buildTypes\s*\{/.test(updated)) {
    updated = updated.replace(
      /(buildTypes\s*\{)/,
      `$1\n        getByName("release") {\n            if (readyroomKeystorePropertiesFile.exists()) {\n                signingConfig = signingConfigs.getByName("release")\n            }\n        }`
    );
  }

  return updated;
}

function main() {
  const root = process.cwd();
  const androidGenDir = path.join(root, 'src-tauri', 'gen', 'android');
  const keystorePropsPath = path.join(androidGenDir, 'keystore.properties');
  const gradlePath = path.join(androidGenDir, 'app', 'build.gradle.kts');

  if (!fs.existsSync(keystorePropsPath)) {
    console.log('No src-tauri/gen/android/keystore.properties found; skipping release signing configuration.');
    return;
  }
  if (!fs.existsSync(gradlePath)) {
    throw new Error(`Missing Android Gradle file: ${gradlePath}`);
  }

  const original = fs.readFileSync(gradlePath, 'utf8');
  const patched = patchAndroidBuildGradle(original);
  fs.writeFileSync(gradlePath, patched, 'utf8');
  console.log('Configured Android release signing in src-tauri/gen/android/app/build.gradle.kts (credentials omitted).');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
