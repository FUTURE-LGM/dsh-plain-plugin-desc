// Offline smoke test for client.js: loads the module with stub host objects,
// applies it, and checks the resolveText rewrite, the switch, and cleanup.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '..', 'client.js'), 'utf8');

let captured = null;
const cookieJar = new Map();
const store = new Map();

globalThis.document = {
  get cookie() {
    return Array.from(cookieJar, ([k, v]) => `${k}=${v}`).join('; ');
  },
  set cookie(line) {
    const [pair, ...attrs] = line.split(';');
    const idx = pair.indexOf('=');
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    const expired = attrs.some((a) => /max-age=0\b/i.test(a.trim()));
    if (expired) cookieJar.delete(key);
    else cookieJar.set(key, value);
  },
};

globalThis.window = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  __ModuleLoader__: {
    load(spec) {
      captured = spec;
    },
  },
};

const React = {
  createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
  useState: (v) => [v, () => {}],
  useEffect: () => {},
};

const primitives = { Switch: function Switch() {} };

const mod = (() => {
  // eslint-disable-next-line no-new-func
  const run = new Function('window', 'document', source);
  run(globalThis.window, globalThis.document);
  return captured.factory((name) => {
    if (name === 'react') return React;
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitives;
    throw new Error(`unexpected require: ${name}`);
  });
})();

const disposers = [];
const registrations = [];
const locale = {
  resolveText(text) {
    return typeof text === 'string' ? text : (text && text.en) || '';
  },
  register() {
    return () => {};
  },
  bind() {
    return (key) => key;
  },
};
const ctx = {
  locale,
  effect(fn) {
    const dispose = fn();
    disposers.push(typeof dispose === 'function' ? dispose : () => {});
    return dispose;
  },
  slots: {
    inject(_slot, fn) {
      fn();
    },
    register(options) {
      registrations.push(options);
      return () => {};
    },
  },
};

mod.apply(ctx);

let failures = 0;
function check(label, actual, expected) {
  const ok = actual === expected;
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${ok ? '' : `\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`}`);
}

const KEY = 'Browse, search, and install community plugins for DeepSeek Harness.';
const COOKIE_KEY = 'dsh-plain-plugin-desc:enabled';
const COMBINED = 'Visual plugin market inside DeepSeek Harness — browse, search, and one-click install community plugins. · DSH 可视化插件市场：逛一逛，点一下，装好。';
const CN = '在 DSH 里逛插件市场，一键装插件。';

check('tab registered', registrations[0]?.id, 'plain-plugin-desc');
check('tab name', registrations[0]?.name, 'plugins.tab');
check('tab order', registrations[0]?.order, 40);
check('enabled by default', locale.resolveText(KEY), CN);
check('combined locale string', locale.resolveText(COMBINED), CN);
check('unknown text passes through', locale.resolveText('hello'), 'hello');
check('non-string passes through', locale.resolveText({ en: 'hello' }), 'hello');
check('whitespace variant matches', locale.resolveText(`  ${KEY}  `), CN);

// Runtime dictionary: what the Host injects for plugins installed after the
// curated dictionary was generated.
const RUNTIME_KEY = 'Some brand-new plugin description.';
const RUNTIME_CN = '新插件的中文说明。';
globalThis.window.__PLAIN_PLUGIN_DESC__ = {
  dict: { [RUNTIME_KEY]: RUNTIME_CN },
  translated: 1,
  scanned: 2,
  updatedAt: Date.now(),
};
check('runtime dictionary translates new plugins', locale.resolveText(RUNTIME_KEY), RUNTIME_CN);
check('runtime whitespace variant matches', locale.resolveText(` ${RUNTIME_KEY} `), RUNTIME_CN);
check('curated dictionary still wins', locale.resolveText(KEY), CN);
check('runtime dictionary does not swallow unknown text', locale.resolveText('hello'), 'hello');

// Render the panel through the slot registration and flip its switch.

function findSwitch(node) {
  if (!node || typeof node !== 'object') return null;
  if (node.type === primitives.Switch) return node;
  for (const child of node.props?.children ?? []) {
    const hit = findSwitch(child);
    if (hit) return hit;
  }
  return null;
}

// Re-apply once with a register() that keeps the component, on a fresh locale
// service so the second copy does not stack on the first copy's rewrite.
let panel = null;
const locale2 = {
  resolveText(text) {
    return typeof text === 'string' ? text : (text && text.en) || '';
  },
  register() {
    return () => {};
  },
  bind() {
    return (key) => key;
  },
};
const disposers2 = [];
const ctx2 = {
  locale: locale2,
  effect(fn) {
    const dispose = fn();
    disposers2.push(typeof dispose === 'function' ? dispose : () => {});
    return dispose;
  },
  slots: { inject: (_s, fn) => fn(), register: (options, comp) => { panel = comp; registrations.push(options); return () => {}; } },
};
// Reset module state by reloading a fresh copy.
const captured2 = { spec: null };
globalThis.window.__ModuleLoader__.load = (spec) => { captured2.spec = spec; };
const run2 = new Function('window', 'document', source);
run2(globalThis.window, globalThis.document);
const mod2 = captured2.spec.factory((name) => {
  if (name === 'react') return React;
  if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitives;
  throw new Error(`unexpected require: ${name}`);
});
cookieJar.clear();
store.clear();
mod2.apply(ctx2);
const tree = panel({ t: (k) => k });
const sw = findSwitch(tree);
check('panel renders a switch', sw !== null, true);
check('switch starts checked', sw?.props.checked, true);

sw.props.onChange(false);
check('switch off restores original', locale2.resolveText(KEY), KEY);
check('switch off persisted to cookie', cookieJar.get(COOKIE_KEY), '0');
check('switch off persisted to localStorage', store.get('dsh-plain-plugin-desc:enabled'), '0');

sw.props.onChange(true);
check('switch on translates again', locale2.resolveText(KEY), CN);
check('switch on persisted', cookieJar.get(COOKIE_KEY), '1');

// Unloading the plugin restores the untouched service method.
for (const dispose of disposers2.reverse()) dispose();
check('cleanup restores resolveText', locale2.resolveText(KEY), KEY);

// Live route: a page that was loaded before a plugin was installed learns the
// new description from the Host route without a reload.
const LIVE_KEY = 'A plugin installed while the page stayed open.';
const LIVE_CN = '页面开着时新装的插件说明。';
globalThis.fetch = () => Promise.resolve({
  ok: true,
  json: () => Promise.resolve({
    dict: { [LIVE_KEY]: LIVE_CN },
    updatedAt: 777,
    translated: 1,
    scanned: 1,
  }),
});
globalThis.window.__PLAIN_PLUGIN_DESC__ = undefined;
const captured3 = { spec: null };
globalThis.window.__ModuleLoader__.load = (spec) => { captured3.spec = spec; };
const run3 = new Function('window', 'document', source);
run3(globalThis.window, globalThis.document);
const mod3 = captured3.spec.factory((name) => {
  if (name === 'react') return React;
  if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitives;
  throw new Error(`unexpected require: ${name}`);
});
const disposers3 = [];
const ctx3 = {
  locale: {
    resolveText(text) {
      return typeof text === 'string' ? text : (text && text.en) || '';
    },
    register() {
      return () => {};
    },
    bind() {
      return (key) => key;
    },
  },
  effect(fn) {
    const dispose = fn();
    disposers3.push(typeof dispose === 'function' ? dispose : () => {});
    return dispose;
  },
  slots: { inject: (_s, fn) => fn(), register: (options) => options },
};
mod3.apply(ctx3);
await new Promise((resolve) => setTimeout(resolve, 50));
check('live route translates a plugin installed after load', ctx3.locale.resolveText(LIVE_KEY), LIVE_CN);
for (const dispose of disposers3.reverse()) dispose();

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
