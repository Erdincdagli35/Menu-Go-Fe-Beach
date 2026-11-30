const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function resolveCommit() {
  const configured = process.env.RAILWAY_GIT_COMMIT_SHA || process.env.GITHUB_SHA || process.env.SOURCE_VERSION;
  if (configured) return configured;
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); }
  catch { return 'local'; }
}

const commit = resolveCommit();
const builtAt = new Date().toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
const version = '1.0.0';
const output = [
  '// Generated automatically before each production build. Do not edit by hand.',
  'export const BUILD_INFO = {',
  `  version: '${version}',`,
  `  builtAt: '${builtAt}',`,
  `  commit: '${commit.slice(0, 7)}'`,
  '};',
  ''
].join('\n');

fs.writeFileSync(path.join(__dirname, '../src/app/build-info.ts'), output);
console.log(`TerasOtelBeach v${version} | ${builtAt} | ${commit.slice(0, 7)}`);
