// Offline check that a copy of this bundle on another machine finds the right
// profile without DSH_PROFILE_DIR: it must pick the profile whose manifest
// depends on this package, not a hardcoded "desktop".
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const home = mkdtempSync(join(tmpdir(), 'plain-desc-home-'));
const profiles = join(home, '.dsh', 'profiles');
const alpha = join(profiles, 'alpha');
const beta = join(profiles, 'beta');
for (const dir of [alpha, beta]) mkdirSync(join(dir, 'node_modules'), { recursive: true });

function addPackage(profile, name, description, zh) {
  const dir = join(profile, 'node_modules', name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, version: '1.0.0', description }), 'utf8');
  if (zh) {
    mkdirSync(join(dir, 'locale'), { recursive: true });
    writeFileSync(join(dir, 'locale', 'zh.json'), JSON.stringify({ meta: { description: zh } }), 'utf8');
  }
}

writeFileSync(join(alpha, 'package.json'), JSON.stringify({
  name: 'alpha-profile',
  dependencies: { 'dsh-plain-plugin-desc': 'link:x', 'some-other-plugin': '1.0.0' },
  dsh: { profile: { bundles: ['dsh-plain-plugin-desc'] } },
}), 'utf8');
writeFileSync(join(beta, 'package.json'), JSON.stringify({ name: 'beta-profile', dependencies: {} }), 'utf8');

addPackage(alpha, 'some-other-plugin', 'A brand new plugin description.', '某个新插件的中文简介。');
addPackage(beta, 'unrelated', 'Should never be scanned.', null);

const saved = { profile: process.env.DSH_PROFILE_DIR, install: process.env.DSH_INSTALL_DIR, user: process.env.USERPROFILE };
delete process.env.DSH_PROFILE_DIR;
delete process.env.DSH_INSTALL_DIR;
process.env.USERPROFILE = home;

const moduleUrl = pathToFileURL(join(import.meta.dirname, '..', 'index.js')).href;
const mod = await import(moduleUrl);

const injections = [];
const disposers = [];
const ctx = {
  effect(fn) {
    const dispose = fn();
    if (typeof dispose === 'function') disposers.push(dispose);
    return dispose;
  },
  on(_event, fn) {
    injections.push(fn);
    return () => {};
  },
  get() {
    return undefined;
  },
};
mod.apply(ctx);

await new Promise((resolve) => setTimeout(resolve, 2600));

const cachePath = join(alpha, 'dsh-plain-plugin-desc-cache.json');
const logPath = join(alpha, 'dsh-plain-plugin-desc.log');
const log = existsSync(logPath) ? readFileSync(logPath, 'utf8') : '';
const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, 'utf8')) : null;
const table = [];
for (const inject of injections) inject(table);
const payload = table.find((row) => row && row.kind === 'global')?.value;

let failures = 0;
function check(label, ok) {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
}

check('profile discovered without DSH_PROFILE_DIR', log.length > 0);
check('log written into the discovered profile', log.includes('scan done'));
check('did not fall back to a sibling profile', !existsSync(join(beta, 'dsh-plain-plugin-desc.log')));
check('cache written into the discovered profile', cache !== null);
check('Chinese description of an unknown package reused', Boolean(cache && cache.dict && cache.dict['A brand new plugin description.'] === '某个新插件的中文简介。'));
check('injected payload carries the dictionary', Boolean(payload && payload.dict && payload.dict['A brand new plugin description.']));

for (const dispose of disposers.reverse()) dispose();

if (saved.profile === undefined) delete process.env.DSH_PROFILE_DIR;
else process.env.DSH_PROFILE_DIR = saved.profile;
if (saved.install !== undefined) process.env.DSH_INSTALL_DIR = saved.install;
process.env.USERPROFILE = saved.user;

console.log(failures === 0 ? '\nALL HOST CHECKS PASSED' : `\n${failures} HOST CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
