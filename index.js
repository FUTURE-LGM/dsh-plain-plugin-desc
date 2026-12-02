// Host half of dsh-plain-plugin-desc (插件功能精简翻译).
//
// Why this half exists: the Installed list only hands the client the raw
// description string. Plugins installed *after* this bundle was built are not
// in the static dictionary, so the client alone can never translate them.
//
// This half therefore:
//   1. reads the profile's installed package list from disk,
//   2. collects every description string a card could show (en/other locale
//      meta descriptions and package.json description),
//   3. reuses a Chinese description bundled by the plugin itself when one
//      exists, otherwise machine-translates it once,
//   4. caches translations on disk, and
//   5. publishes { dict } to the page through an index injection, so the
//      client reads window.__PLAIN_PLUGIN_DESC__ with no network or CORS.
//
// Made by 老干妈-未来. Copyright © 2026. All rights reserved.

import { existsSync } from 'node:fs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PACKAGE = 'dsh-plain-plugin-desc';
const GLOBAL_KEY = '__PLAIN_PLUGIN_DESC__';
const REFRESH_MS = 5 * 60 * 1000;
const MAX_PER_SCAN = 40;
const TRANSLATE_TIMEOUT_MS = 9000;
const CACHE_LIMIT = 600;

const CJK = /[\u3400-\u9fff]/;

function profileDir() {
  return process.env.DSH_PROFILE_DIR || join(homedir(), '.dsh', 'profiles', 'desktop');
}

function installDir() {
  return process.env.DSH_INSTALL_DIR || '';
}

function cachePath() {
  return join(profileDir(), PACKAGE + '-cache.json');
}

function logPath() {
  return join(profileDir(), PACKAGE + '.log');
}

async function appendLog(line) {
  try {
    const text = new Date().toISOString() + ' ' + line + '\n';
    await writeFile(logPath(), text, { flag: 'a' });
  } catch {
    // Logging is diagnostic only.
  }
}

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return undefined;
  }
}

async function writeJson(path, value) {
  try {
    await writeFile(path, JSON.stringify(value), 'utf8');
  } catch (error) {
    await appendLog('cache write failed: ' + String(error && error.message));
  }
}

function metaDescription(meta) {
  if (typeof meta === 'string') return meta;
  if (meta && typeof meta === 'object') {
    for (const key of ['en', 'zh', 'zh-CN', 'zh-Hans']) {
      if (typeof meta[key] === 'string' && meta[key].trim()) return meta[key];
    }
  }
  return undefined;
}

/** Every description string a card could render for this package. */
async function descriptionsOf(dir) {
  const out = new Set();
  const pkg = await readJson(join(dir, 'package.json'));
  if (pkg && typeof pkg.description === 'string' && pkg.description.trim()) out.add(pkg.description.trim());
  let files = [];
  try {
    files = (await readdir(join(dir, 'locale'))).filter((name) => name.endsWith('.json'));
  } catch {
    files = [];
  }
  let chinese;
  for (const name of files) {
    const dict = await readJson(join(dir, 'locale', name));
    const text = dict && dict.meta ? metaDescription(dict.meta.description) : undefined;
    if (!text) continue;
    if (name.toLowerCase().startsWith('zh') && CJK.test(text)) chinese = chinese || text;
    out.add(text.trim());
  }
  return { texts: [...out], chinese };
}

function resolvePackageDir(name, profile, install) {
  const candidates = [];
  if (profile) candidates.push(join(profile, 'node_modules', name));
  if (install) {
    candidates.push(join(install, 'node_modules', name));
    // Built-in bundles live as siblings of the dsh package under @deepseek-ai.
    candidates.push(join(install, '..', name));
  }
  for (const dir of candidates) {
    if (dir && existsSync(join(dir, 'package.json'))) return dir;
  }
  return undefined;
}

async function installedNames(profile) {
  const names = new Set();
  const pkg = await readJson(join(profile, 'package.json'));
  if (pkg) {
    for (const name of Object.keys(pkg.dependencies || {})) names.add(name);
    const bundles = pkg.dsh && pkg.dsh.profile ? pkg.dsh.profile.bundles : undefined;
    if (Array.isArray(bundles)) for (const name of bundles) names.add(name);
  }
  return [...names];
}

// Machine-translation routes, tried in order. Google's public gtx endpoint is
// the better translator but is frequently unreachable from mainland China;
// MyMemory is keyless and answers from here, so it goes first with a short
// budget and Google remains the fallback.
const GLOSSARY = [
  ['客服代表', '智能体'],
  ['代理人', '智能体'],
  ['智能代理', '智能体'],
  ['经纪人', '智能体'],
  ['代理', '智能体'],
  ['代币', 'Token'],
  ['令牌', 'Token'],
  ['凭据', '凭证'],
];

function condense(text) {
  let out = text.replace(/\s+/g, ' ').trim();
  out = out.replace(/^["'“”「」]+|["'“”「」]+$/g, '').trim();
  for (const [from, to] of GLOSSARY) out = out.split(from).join(to);
  // Keep one readable sentence: plugin cards are small and the point is a
  // summary, not a full translation of the marketing copy.
  const sentence = out.split(/(?<=[。！？])/)[0];
  if (sentence && sentence.length >= 4) out = sentence;
  if (out.length > 80) {
    const head = out.slice(0, 80);
    const cut = Math.max(head.lastIndexOf('，'), head.lastIndexOf('；'), head.lastIndexOf('。'), head.lastIndexOf('、'));
    out = (cut >= 30 ? head.slice(0, cut) : head).replace(/[，、,;；\s]+$/, '') + '…';
  }
  return out;
}

async function requestJson(url, timeoutMs) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'user-agent': 'Mozilla/5.0 (dsh-plain-plugin-desc)' },
  });
  if (!response.ok) throw new Error('http ' + response.status);
  return response.json();
}

async function translateViaMyMemory(text) {
  const q = encodeURIComponent(text.slice(0, 480));
  const data = await requestJson(
    'https://api.mymemory.translated.net/get?q=' + q + '&langpair=en|zh-CN',
    8000,
  );
  if (!data || data.responseStatus !== 200) throw new Error('mymemory status ' + (data && data.responseStatus));
  const translated = data.responseData && data.responseData.translatedText;
  if (!translated || !CJK.test(translated)) throw new Error('mymemory empty');
  return condense(translated);
}

async function translateViaGoogle(text) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q='
    + encodeURIComponent(text.slice(0, 1200));
  const data = await requestJson(url, 4500);
  const segments = Array.isArray(data) && Array.isArray(data[0]) ? data[0] : [];
  const joined = segments.map((seg) => (Array.isArray(seg) ? String(seg[0] || '') : '')).join('');
  if (!CJK.test(joined)) throw new Error('google empty');
  return condense(joined);
}

async function translate(text) {
  const errors = [];
  for (const attempt of [translateViaMyMemory, translateViaGoogle]) {
    try {
      return await attempt(text);
    } catch (error) {
      errors.push(attempt.name + ': ' + String(error && error.message));
    }
  }
  throw new Error(errors.join(' | '));
}

export function apply(ctx) {
  const state = {
    dict: {},
    updatedAt: 0,
    translated: 0,
    reused: 0,
    failed: 0,
    scanned: 0,
    running: false,
  };

  // The client reads this at apply() time; the row is rebuilt on every page
  // render, so a reload always sees the latest scan.
  ctx.effect(() => {
    const off = ctx.on('webserver/index-inject', (table) => {
      table.push({
        kind: 'global',
        name: GLOBAL_KEY,
        value: {
          dict: state.dict,
          updatedAt: state.updatedAt,
          translated: state.translated,
          reused: state.reused,
          failed: state.failed,
          scanned: state.scanned,
        },
      });
    });
    return () => {
      if (typeof off === 'function') off();
    };
  });

  let cache = {};
  let cacheLoaded = false;

  async function loadCache() {
    if (cacheLoaded) return;
    cacheLoaded = true;
    const saved = await readJson(cachePath());
    if (saved && saved.dict && typeof saved.dict === 'object') {
      cache = saved.dict;
      // Seed the page with the last known translations before the first scan.
      state.dict = { ...cache };
      state.updatedAt = typeof saved.updatedAt === 'number' ? saved.updatedAt : 0;
    }
  }

  async function saveCache() {
    const keys = Object.keys(cache);
    if (keys.length > CACHE_LIMIT) {
      for (const key of keys.slice(0, keys.length - CACHE_LIMIT)) delete cache[key];
    }
    await writeJson(cachePath(), { updatedAt: Date.now(), dict: cache });
  }

  async function scan() {
    if (state.running) return;
    state.running = true;
    try {
      await loadCache();
      const profile = profileDir();
      const install = installDir();
      const names = await installedNames(profile);
      const next = {};
      let translated = 0;
      let reused = 0;
      let failed = 0;
      let scanned = 0;
      let consecutiveFailures = 0;

      for (const name of names) {
        const dir = resolvePackageDir(name, profile, install);
        if (!dir) continue;
        const { texts, chinese } = await descriptionsOf(dir);
        if (texts.length === 0) continue;
        scanned += 1;

        // A Chinese description shipped by the package itself is authoritative
        // for every language variant of that same description.
        if (chinese) {
          const latin = texts.filter((text) => !CJK.test(text));
          for (const text of latin) next[text] = chinese;
          reused += 1;
          continue;
        }

        for (const text of texts) {
          if (CJK.test(text)) continue;
          if (next[text]) continue;
          const cached = cache[text];
          if (cached) {
            next[text] = cached;
            reused += 1;
            continue;
          }
          if (translated >= MAX_PER_SCAN || consecutiveFailures >= 3) continue;
          try {
            const zh = await translate(text);
            if (!zh) throw new Error('empty translation');
            next[text] = zh;
            cache[text] = zh;
            translated += 1;
            consecutiveFailures = 0;
          } catch (error) {
            failed += 1;
            consecutiveFailures += 1;
            await appendLog('translate failed for ' + name + ': ' + String(error && error.message));
          }
        }
      }

      state.dict = next;
      state.updatedAt = Date.now();
      state.translated = translated;
      state.reused = reused;
      state.failed = failed;
      state.scanned = scanned;
      await saveCache();
      await appendLog(
        'scan done: packages=' + scanned + ' translated=' + translated + ' reused=' + reused
        + ' failed=' + failed + ' dict=' + Object.keys(next).length,
      );
    } catch (error) {
      await appendLog('scan crashed: ' + String(error && error.stack ? error.stack : error));
    } finally {
      state.running = false;
    }
  }

  // Do not block activation: the first scan runs shortly after startup, then
  // every five minutes so a plugin installed later is picked up.
  ctx.effect(() => {
    const first = setTimeout(() => {
      void scan();
    }, 1200);
    const timer = setInterval(() => {
      void scan();
    }, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  });
}
