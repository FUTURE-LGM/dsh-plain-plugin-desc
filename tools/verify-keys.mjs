// Verify that the real description strings the host resolves for the installed
// bundles are all present in the generated client dictionary.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const profileDir = 'C:/Users/FUTURE MAX/.dsh/profiles/desktop';
const installDir = 'D:/AI/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh';
const metaLib = 'D:/AI/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-app-boot/lib/package-meta.js';

const mod = await import(pathToFileURL(metaLib).href);
console.log('exports:', Object.keys(mod));

const profile = JSON.parse(readFileSync(profileDir + '/package.json', 'utf8'));
const bundles = profile.dsh.profile.bundles;

const src = readFileSync('C:/Users/FUTURE MAX/Documents/deepseek-harness/default-workspace/dsh-plain-plugin-desc/client.js', 'utf8');
const start = src.indexOf('const DICT = {');
const end = src.indexOf('\n};', start);
const body = src.slice(start + 'const DICT = {'.length, end).trim().replace(/,$/, '');
const DICT = JSON.parse('{' + body + '}');
const keys = new Set(Object.keys(DICT));
console.log('dict keys:', keys.size);

function locate(name) {
  const candidates = [profileDir + '/node_modules/' + name, installDir + '/node_modules/' + name, installDir + '/../../' + name];
  for (const dir of candidates) {
    try {
      readFileSync(dir + '/package.json');
      return dir;
    } catch {}
  }
  return null;
}

const readPluginMeta = mod.readPluginMeta;
if (typeof readPluginMeta !== 'function') {
  console.error('readPluginMeta not exported');
  process.exit(2);
}

let missing = 0;
for (const name of bundles) {
  const dir = locate(name);
  if (!dir) {
    console.log('SKIP (not found):', name);
    continue;
  }
  const meta = await readPluginMeta(name, pathToFileURL(dir + '/package.json').href);
  const values = typeof meta.description === 'string'
    ? [meta.description]
    : Object.values(meta.description ?? {}).filter((v) => typeof v === 'string');
  const uncovered = [...new Set(values)].filter((v) => !keys.has(v) && !keys.has(v.trim()));
  if (uncovered.length > 0) {
    missing += 1;
    console.log(`MISSING ${name}:`);
    for (const v of uncovered) console.log('   ', JSON.stringify(v.slice(0, 160)));
  } else {
    console.log(`OK ${name} (${values.length} locale string(s))`);
  }
}
console.log(missing === 0 ? '\nALL REAL DESCRIPTIONS COVERED' : `\n${missing} bundle(s) with uncovered descriptions`);
process.exit(missing === 0 ? 0 : 1);
