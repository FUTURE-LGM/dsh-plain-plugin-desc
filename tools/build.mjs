/**
 * Builds client.js: resolves every summary in tools/summaries.mjs against the
 * real packages on this machine, collects the exact description strings the
 * Plugins page will hand to `ctx.locale.resolveText`, and embeds the resulting
 * dictionary plus the UI dictionaries into tools/client.template.js.
 *
 * Run with: ELECTRON_RUN_AS_NODE=1 <dsh node> tools/build.mjs
 * Requires DSH_PROFILE_DIR and DSH_INSTALL_DIR (exported by DSH itself).
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUMMARIES } from './summaries.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');
const ownName = JSON.parse(stripBom(readFileSync(join(pkgRoot, 'package.json'), 'utf8'))).name;
const profileDir = process.env.DSH_PROFILE_DIR;
const installDir = process.env.DSH_INSTALL_DIR;
if (!profileDir || !installDir) {
  throw new Error('DSH_PROFILE_DIR and DSH_INSTALL_DIR must be set in the environment');
}

const dict = Object.create(null);
const missing = [];

for (const [name, summary] of Object.entries(SUMMARIES)) {
  const dir = locate(name);
  if (dir === null) {
    missing.push(name + ' (package not found)');
    continue;
  }
  const keys = collectKeys(dir);
  if (keys.length === 0) {
    missing.push(name + ' (no description found)');
    continue;
  }
  for (const key of keys) addKey(key, summary);
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function locate(name) {
  if (name === ownName) return pkgRoot;
  const candidates = [
    join(profileDir, 'node_modules', name),
    join(installDir, 'node_modules', name),
    // DSH_INSTALL_DIR is the dsh package itself; its sibling built-ins sit in
    // the enclosing node_modules/@deepseek-ai directory.
    join(installDir, '..', '..', name),
  ];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, 'package.json'))) return candidate;
  }
  return null;
}

function collectKeys(dir) {
  const keys = [];
  try {
    const pkg = JSON.parse(stripBom(readFileSync(join(dir, 'package.json'), 'utf8')));
    if (typeof pkg.description === 'string') keys.push(pkg.description);
  } catch (error) {
    // A broken package.json cannot contribute keys; the plugin is skipped below.
  }
  const localeDir = join(dir, 'locale');
  if (existsSync(localeDir)) {
    for (const file of readdirSync(localeDir)) {
      if (!file.endsWith('.json')) continue;
      try {
        const data = JSON.parse(stripBom(readFileSync(join(localeDir, file), 'utf8')));
        const text = data?.meta?.description;
        if (typeof text === 'string' && text.trim() !== '') keys.push(text);
      } catch (error) {
        // Ignore malformed locale files; others still contribute.
      }
    }
  }
  return keys;
}

function addKey(raw, summary) {
  if (typeof raw !== 'string' || raw.trim() === '') return;
  dict[raw] = summary;
  const trimmed = raw.trim();
  dict[trimmed] = summary;
  const collapsed = trimmed.replace(/\s+/g, ' ');
  dict[collapsed] = summary;
}

// --- package the client module ------------------------------------------------
const read = (file) => stripBom(readFileSync(join(pkgRoot, file), 'utf8'));
const template = read('tools/client.template.js');
const uiZh = stripMeta(JSON.parse(read('locale/zh.json')));
const uiEn = stripMeta(JSON.parse(read('locale/en.json')));

function stripMeta(dictionary) {
  const copy = { ...dictionary };
  delete copy.meta;
  return copy;
}

const sortedDict = Object.fromEntries(
  Object.keys(dict).sort().map((key) => [key, dict[key]]),
);

const output = template
  .split('__PACKAGE_NAME__').join(ownName)
  .split('__DICT_JSON__').join(JSON.stringify(sortedDict, null, 2))
  .split('__ZH_JSON__').join(JSON.stringify(uiZh, null, 2))
  .split('__EN_JSON__').join(JSON.stringify(uiEn, null, 2));

writeFileSync(join(pkgRoot, 'client.js'), output, 'utf8');

console.log(`[plain-plugin-desc] ${Object.keys(sortedDict).length} description keys -> client.js`);
if (missing.length > 0) {
  console.warn('[plain-plugin-desc] not covered (original text will show as-is):');
  for (const item of missing) console.warn('  - ' + item);
}
