const GLib = imports.gi.GLib;
const ByteArray = imports.byteArray;

const ROOT = '/home/sanjay/Development/01-GitHub/wardrobe-manager/frontend/js/';
const HTML_PATH = '/home/sanjay/Development/01-GitHub/wardrobe-manager/frontend/index.html';

function readText(path) {
  const [ok, bytes] = GLib.file_get_contents(path);
  if (!ok) throw new Error('Failed to read ' + path);
  return ByteArray.toString(bytes);
}

const modules = [
  'env-config.js',
  'garments-data.js',
  'dummy.js',
  'animations.js',
  'viewer3d.js',
  'react-ui.js',
  'studio.js',
  'collections.js',
  'cloud-store.js',
  'auth.js',
  'app.js',
];

for (const m of modules) {
  new Function(readText(ROOT + m));
  print('SYNTAX OK: ' + m);
}

// Build DOM harness from frontend/index.html
const htmlSrc = readText(HTML_PATH);

class MockClassList {
  constructor(el) { this.el = el; this._set = new Set(); }
  add(...names) { names.forEach(n => n && this._set.add(n)); this._sync(); }
  remove(...names) { names.forEach(n => this._set.delete(n)); this._sync(); }
  toggle(name, force) {
    if (force === undefined) {
      if (this._set.has(name)) this._set.delete(name);
      else this._set.add(name);
    } else if (force) {
      this._set.add(name);
    } else {
      this._set.delete(name);
    }
    this._sync();
    return this._set.has(name);
  }
  contains(name) { return this._set.has(name); }
  _sync() { this.el._attrs.class = Array.from(this._set).join(' '); }
}

class MockElement {
  constructor(tagName = 'div') {
    this.tagName = String(tagName).toUpperCase();
    this._attrs = {};
    this.dataset = {};
    this.style = {
      setProperty(k, v) { this[k] = v; },
      removeProperty(k) { delete this[k]; }
    };
    this.children = [];
    this.parentElement = null;
    this._listeners = {};
    this.classList = new MockClassList(this);
    this._innerHTML = '';
    this._textContent = '';
    this.value = '';
    this.checked = false;
    this.disabled = false;
    this.open = false;
    this.hidden = false;
    this.id = '';
    this.type = '';
    this.onclick = null;
  }
  set textContent(val) { this._textContent = val == null ? '' : String(val); }
  get textContent() { return this._textContent; }
  set className(val) {
    this.classList._set = new Set(String(val || '').split(/\s+/).filter(Boolean));
    this.classList._sync();
  }
  get className() { return Array.from(this.classList._set).join(' '); }
  set innerHTML(val) {
    this._innerHTML = String(val || '');
    this.children = [];
    if (this._innerHTML.includes('<')) this._parseSimpleHtml(this._innerHTML);
  }
  get innerHTML() { return this._innerHTML; }
  _parseSimpleHtml(html) {
    const tagRe = /<(input|button|div|a|span|label|select|option|article|small|strong)\b([^>]*)>/gi;
    let match;
    while ((match = tagRe.exec(html)) !== null) {
      const child = new MockElement(match[1]);
      const attrRe = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
      let am;
      while ((am = attrRe.exec(match[2])) !== null) {
        const k = am[1];
        const v = am[2] !== undefined ? am[2] : '';
        child.setAttribute(k, v);
        if (k === 'checked') child.checked = true;
        if (k === 'disabled') child.disabled = true;
        if (k === 'value') child.value = v;
        if (k === 'type') child.type = v;
      }
      child.parentElement = this;
      this.children.push(child);
    }
  }
  setAttribute(k, v) {
    this._attrs[k] = String(v);
    if (k === 'id') this.id = String(v);
    if (k === 'class') this.className = String(v);
    if (k === 'value') this.value = String(v);
    if (k === 'type') this.type = String(v);
    if (k === 'hidden') this.hidden = true;
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[camel] = String(v);
    }
  }
  getAttribute(k) {
    if (k === 'id') return this.id || null;
    if (k === 'hidden') return this.hidden ? '' : null;
    return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null;
  }
  hasAttribute(k) {
    if (k === 'hidden') return Boolean(this.hidden);
    if (k === 'open') return Boolean(this.open);
    return Object.prototype.hasOwnProperty.call(this._attrs, k);
  }
  removeAttribute(k) {
    delete this._attrs[k];
    if (k === 'open') this.open = false;
    if (k === 'hidden') this.hidden = false;
  }
  appendChild(child) {
    if (child.parentElement) {
      const idx = child.parentElement.children.indexOf(child);
      if (idx >= 0) child.parentElement.children.splice(idx, 1);
    }
    child.parentElement = this;
    this.children.push(child);
    return child;
  }
  addEventListener(evt, fn) {
    if (!this._listeners[evt]) this._listeners[evt] = [];
    this._listeners[evt].push(fn);
  }
  dispatchEvent(evtObj) {
    const type = typeof evtObj === 'string' ? evtObj : evtObj.type;
    let stopped = false;
    const e = typeof evtObj === 'string'
      ? { type, target: this, currentTarget: this, preventDefault() {}, stopPropagation() { stopped = true; } }
      : evtObj;
    if (!e.target) e.target = this;
    e.preventDefault = e.preventDefault || (() => {});
    const origStop = e.stopPropagation;
    e.stopPropagation = () => { stopped = true; origStop && origStop(); };
    let cur = this;
    while (cur && !stopped) {
      e.currentTarget = cur;
      if (type === 'click' && typeof cur.onclick === 'function') cur.onclick.call(cur, e);
      const list = cur._listeners[type] || [];
      for (const fn of list) fn.call(cur, e);
      if (type === 'submit' || type === 'close') break;
      cur = cur.parentElement;
    }
  }
  click() { this.dispatchEvent('click'); }
  showModal() { this.open = true; this.setAttribute('open', ''); }
  close() {
    if (!this.open && !this.hasAttribute('open')) return;
    this.open = false;
    this.removeAttribute('open');
    this.dispatchEvent('close');
  }
  focus() {}
  select() {}
  reset() {
    this.querySelectorAll('input, textarea').forEach(inp => { inp.value = ''; inp.checked = false; });
  }
  requestSubmit() { this.dispatchEvent('submit'); }
  getBoundingClientRect() { return { width: 800, height: 600, top: 0, left: 0, right: 800, bottom: 600 }; }
  _allDescendants() {
    const out = [];
    for (const c of this.children) {
      out.push(c);
      out.push(...c._allDescendants());
    }
    return out;
  }
  _matchesSingle(sel) {
    if (sel === '*') return true;
    let rem = sel;
    const tagMatch = rem.match(/^([a-zA-Z0-9_-]+)/);
    if (tagMatch) {
      if (this.tagName.toLowerCase() !== tagMatch[1].toLowerCase()) return false;
      rem = rem.slice(tagMatch[1].length);
    }
    while (rem.length > 0) {
      if (rem[0] === '#') {
        const m = rem.match(/^#([a-zA-Z0-9_-]+)/);
        if (!m || this.id !== m[1]) return false;
        rem = rem.slice(m[0].length);
      } else if (rem[0] === '.') {
        const m = rem.match(/^\.([a-zA-Z0-9_-]+)/);
        if (!m || !this.classList.contains(m[1])) return false;
        rem = rem.slice(m[0].length);
      } else if (rem[0] === '[') {
        const m = rem.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]/);
        if (!m) return false;
        const k = m[1], v = m[2];
        if (!this.hasAttribute(k)) return false;
        if (v !== undefined && this.getAttribute(k) !== v) return false;
        rem = rem.slice(m[0].length);
      } else if (rem.startsWith(':checked')) {
        if (!this.checked) return false;
        rem = rem.slice(':checked'.length);
      } else {
        return false;
      }
    }
    return true;
  }
  _matches(selector) {
    const parts = selector.trim().split(/\s+/);
    if (parts.length === 1) return this._matchesSingle(parts[0]);
    if (!this._matchesSingle(parts[parts.length - 1])) return false;
    let cur = this.parentElement;
    for (let i = parts.length - 2; i >= 0; i--) {
      while (cur && !cur._matchesSingle(parts[i])) cur = cur.parentElement;
      if (!cur) return false;
      cur = cur.parentElement;
    }
    return true;
  }
  closest(selector) {
    let cur = this;
    while (cur) {
      if (cur._matches(selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelectorAll(selector) {
    const subSelectors = selector.split(',').map(s => s.trim()).filter(Boolean);
    return this._allDescendants().filter(el => subSelectors.some(s => el._matches(s)));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}

function buildDomFromHtml() {
  const docEl = new MockElement('html');
  const bodyEl = new MockElement('body');
  docEl.appendChild(bodyEl);
  const tagStack = [bodyEl];
  const allTagRe = /<(\/?)([a-zA-Z0-9-]+)\b([^>]*)>/g;
  const voidTags = new Set(['meta', 'link', 'input', 'img', 'br', 'hr', 'source', 'path', 'circle', 'rect', 'line', 'polygon', 'polyline', 'ellipse']);
  let tm;
  while ((tm = allTagRe.exec(htmlSrc)) !== null) {
    const isClose = tm[1] === '/';
    const tag = tm[2].toLowerCase();
    const attrStr = tm[3];
    if (['html', 'head', 'body', 'script', 'title', 'style', '!doctype'].includes(tag)) continue;
    if (isClose) {
      if (tagStack.length > 1 && tagStack[tagStack.length - 1].tagName.toLowerCase() === tag) tagStack.pop();
      continue;
    }
    const el = new MockElement(tag);
    const attrRe = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
    let am;
    while ((am = attrRe.exec(attrStr)) !== null) {
      const k = am[1], v = am[2] !== undefined ? am[2] : '';
      el.setAttribute(k, v);
      if (k === 'checked') el.checked = true;
    }
    if (tag === 'select' && !el.value) el.value = 'Casual';
    tagStack[tagStack.length - 1].appendChild(el);
    if (!attrStr.trim().endsWith('/') && !voidTags.has(tag)) tagStack.push(el);
  }
  return {
    documentElement: docEl,
    body: bodyEl,
    title: 'VestIQ',
    createElement(tag) { return new MockElement(tag); },
    querySelector(sel) { return docEl.querySelector(sel); },
    querySelectorAll(sel) { return docEl.querySelectorAll(sel); },
    getElementById(id) { return docEl.querySelector('#' + id); },
    addEventListener() {}
  };
}

// Shared Supabase backend simulator (enforces strict auth + RLS auth.uid() = user_id)
function createMockSupabasePlatform() {
  const usersByEmail = new Map();
  const rowsByUserId = new Map();
  let activeSession = null;
  let forceNextWriteError = null;
  let forceNextReadError = null;
  let requireEmailConfirmation = true;
  let nextUid = 1;
  const listeners = [];
  const resetEmailsSent = [];
  const resendCalls = [];

  function makeSession(user) {
    return {
      access_token: 'tok-' + user.id,
      refresh_token: 'ref-' + user.id,
      user: {
        id: user.id,
        email: user.email,
        user_metadata: { full_name: user.full_name || '' }
      }
    };
  }

  function notify(event, session) {
    listeners.forEach(cb => cb(event, session));
  }

  return {
    rowsByUserId,
    resetEmailsSent,
    resendCalls,
    setRequireEmailConfirmation(v) { requireEmailConfirmation = v; },
    setForceNextWriteError(msg) { forceNextWriteError = msg; },
    setForceNextReadError(msg) { forceNextReadError = msg; },
    confirmUserEmail(email) {
      const u = usersByEmail.get(email.toLowerCase());
      if (u) u.confirmed = true;
    },
    seedSignedInUser(email, password, fullName = '', workspace = null) {
      const id = 'user-uuid-' + (nextUid++);
      const u = { id, email: email.toLowerCase(), password, full_name: fullName, confirmed: true };
      usersByEmail.set(u.email, u);
      if (workspace) rowsByUserId.set(id, { user_id: id, workspace: JSON.parse(JSON.stringify(workspace)), updated_at: new Date().toISOString() });
      activeSession = makeSession(u);
      return u;
    },
    sdk: {
      createClient(url, key) {
        return {
          auth: {
            async getSession() {
              return { data: { session: activeSession }, error: null };
            },
            onAuthStateChange(cb) {
              listeners.push(cb);
              return { data: { subscription: { unsubscribe() {} } } };
            },
            async signUp({ email, password, options }) {
              const norm = email.toLowerCase();
              if (usersByEmail.has(norm)) {
                return { data: { user: null, session: null }, error: { message: 'User already registered' } };
              }
              const id = 'user-uuid-' + (nextUid++);
              const u = {
                id,
                email: norm,
                password,
                full_name: options?.data?.full_name || '',
                confirmed: !requireEmailConfirmation
              };
              usersByEmail.set(norm, u);
              if (requireEmailConfirmation) {
                return { data: { user: { id, email: norm }, session: null }, error: null };
              }
              activeSession = makeSession(u);
              notify('SIGNED_IN', activeSession);
              return { data: { user: activeSession.user, session: activeSession }, error: null };
            },
            async resend({ type, email }) {
              resendCalls.push({ type, email });
              return { data: {}, error: null };
            },
            async signInWithPassword({ email, password }) {
              const norm = email.toLowerCase();
              const u = usersByEmail.get(norm);
              if (!u || u.password !== password) {
                return { data: { session: null }, error: { message: 'Invalid login credentials' } };
              }
              if (!u.confirmed) {
                return { data: { session: null }, error: { message: 'Email not confirmed' } };
              }
              activeSession = makeSession(u);
              notify('SIGNED_IN', activeSession);
              return { data: { user: activeSession.user, session: activeSession }, error: null };
            },
            async resetPasswordForEmail(email, opts) {
              resetEmailsSent.push({ email, redirectTo: opts?.redirectTo });
              return { data: {}, error: null };
            },
            async updateUser({ password }) {
              if (!activeSession?.user) return { data: null, error: { message: 'Not authenticated' } };
              const u = usersByEmail.get(activeSession.user.email);
              if (u && password) u.password = password;
              return { data: { user: activeSession.user }, error: null };
            },
            async signOut() {
              activeSession = null;
              notify('SIGNED_OUT', null);
              return { error: null };
            }
          },
          from(table) {
            if (table !== 'wardrobe_workspaces') throw new Error('Unexpected table: ' + table);
            return {
              select() {
                return {
                  eq(col, targetUserId) {
                    return {
                      async maybeSingle() {
                        if (forceNextReadError) {
                          const msg = forceNextReadError;
                          forceNextReadError = null;
                          return { data: null, error: { message: msg } };
                        }
                        if (!activeSession || activeSession.user.id !== targetUserId) {
                          return { data: null, error: { message: 'RLS policy violation: auth.uid() != user_id' } };
                        }
                        const row = rowsByUserId.get(targetUserId) || null;
                        return { data: row ? JSON.parse(JSON.stringify(row)) : null, error: null };
                      }
                    };
                  }
                };
              },
              upsert(row) {
                return {
                  select() {
                    return {
                      async single() {
                        if (forceNextWriteError) {
                          const msg = forceNextWriteError;
                          forceNextWriteError = null;
                          return { data: null, error: { message: msg } };
                        }
                        if (!activeSession || activeSession.user.id !== row.user_id) {
                          return { data: null, error: { message: 'RLS policy violation: auth.uid() != user_id' } };
                        }
                        const saved = {
                          user_id: row.user_id,
                          workspace: JSON.parse(JSON.stringify(row.workspace)),
                          updated_at: new Date().toISOString()
                        };
                        rowsByUserId.set(row.user_id, saved);
                        return { data: { updated_at: saved.updated_at }, error: null };
                      }
                    };
                  }
                };
              }
            };
          }
        };
      }
    }
  };
}

function bootEnvironment({ hostname = 'vestiq.vercel.app', envConfig = { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo_key' }, platform = null, legacyIdbData = null, urlSearch = '', urlHash = '' }) {
  const document = buildDomFromHtml();
  const idbStore = {};
  if (legacyIdbData) idbStore['data'] = JSON.parse(JSON.stringify(legacyIdbData));

  const indexedDB = {
    open() {
      const req = {};
      const db = {
        objectStoreNames: { contains: () => true },
        createObjectStore() {},
        transaction() {
          const tx = {
            objectStore() {
              return {
                get(k) {
                  const r = {};
                  Promise.resolve().then(() => { r.result = idbStore[k]; r.onsuccess && r.onsuccess(); });
                  return r;
                },
                put(v, k) {
                  idbStore[k] = JSON.parse(JSON.stringify(v));
                  const r = {};
                  Promise.resolve().then(() => { r.onsuccess && r.onsuccess(); tx.oncomplete && tx.oncomplete(); });
                  return r;
                },
                delete(k) {
                  delete idbStore[k];
                  const r = {};
                  Promise.resolve().then(() => { r.onsuccess && r.onsuccess(); tx.oncomplete && tx.oncomplete(); });
                  return r;
                }
              };
            }
          };
          return tx;
        }
      };
      Promise.resolve().then(() => { req.result = db; req.onsuccess && req.onsuccess(); });
      return req;
    }
  };

  const historyCalls = [];
  globalThis.document = document;
  globalThis.__VESTIQ_ENV__ = envConfig;
  globalThis.supabase = platform ? platform.sdk : undefined;
  globalThis.React = undefined;
  globalThis.ReactDOM = undefined;
  globalThis.gsap = undefined;
  globalThis.THREE = undefined;
  globalThis.indexedDB = indexedDB;
  globalThis.atob = (str) => {
    const raw = GLib.base64_decode(str);
    return ByteArray.toString(raw);
  };
  globalThis.fetch = async (url) => {
    if (url === '/api/config') return { ok: false, status: 404, json: async () => ({}) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  globalThis.location = {
    hostname,
    origin: 'https://' + hostname,
    pathname: '/',
    search: urlSearch,
    hash: urlHash
  };
  globalThis.history = {
    replaceState(s, t, u) { historyCalls.push(u); }
  };
  globalThis.URLSearchParams = class URLSearchParams {
    constructor(str = '') {
      this._map = new Map();
      String(str).replace(/^[?#]/, '').split('&').filter(Boolean).forEach(pair => {
        const [k, ...rest] = pair.split('=');
        this._map.set(decodeURIComponent(k), decodeURIComponent(rest.join('=') || ''));
      });
    }
    get(k) { return this._map.has(k) ? this._map.get(k) : null; }
    has(k) { return this._map.has(k); }
  };
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.confirm = () => true;
  globalThis.setTimeout = (fn) => { return 1; };
  globalThis.clearTimeout = () => {};
  globalThis.requestAnimationFrame = (cb) => cb();

  for (const m of modules) {
    if (m === 'env-config.js') continue; // use supplied envConfig
    (0, eval)(readText(ROOT + m));
  }

  return { document, idbStore, historyCalls };
}

async function tick(ms = 35) {
  await new Promise(resolve => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => { resolve(); return false; }));
}
function assert(cond, msg) {
  if (!cond) throw new Error('Assertion failed: ' + msg);
}

let exitCode = 0;
const loop = GLib.MainLoop.new(null, false);
GLib.timeout_add(GLib.PRIORITY_DEFAULT, 20, () => {
  runAllTests()
    .then(() => { print('ALL AUTH & CLOUD TESTS PASSED!'); loop.quit(); })
    .catch((err) => { printerr('FAILED: ' + err + '\n' + (err?.stack || '')); exitCode = 1; loop.quit(); });
  return false;
});
loop.run();
if (exitCode !== 0) imports.system.exit(exitCode);

async function runAllTests() {
  // TEST 1: Missing configuration in production blocks app & never falls back to IndexedDB/SQLite
  {
    const env1 = bootEnvironment({
      hostname: 'my-vestiq.vercel.app',
      envConfig: { supabaseUrl: '', supabasePublishableKey: '' },
      legacyIdbData: { items: [{ id: 'old-1', name: 'Old Coat', category: 'outerwear', templateType: 'coat' }], outfits: [], collections: [] }
    });
    await tick();
    assert(env1.document.getElementById('auth-gate').hidden === false, 'Auth gate visible when config missing');
    assert(env1.document.getElementById('app-shell').hidden === true, 'App shell remains hidden when config missing');
    assert(env1.document.getElementById('auth-panel-config-error').hidden === false, 'Config error panel shown');
    assert(env1.document.getElementById('auth-use-dev-sqlite').hidden === true, 'Dev SQLite option hidden in production');
    print('PASS: Missing production config shows setup error without fallback');
  }

  // TEST 2: Reject secret / service_role key in browser config
  {
    const header = 'eyJhbGciOiJIUzI1NiJ9';
    const payload = 'eyJyb2xlIjoic2VydmljZV9yb2xlIn0'; // {"role":"service_role"}
    const env2 = bootEnvironment({
      hostname: 'my-vestiq.vercel.app',
      envConfig: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: `${header}.${payload}.sig` }
    });
    await tick();
    assert(env2.document.getElementById('auth-panel-config-error').hidden === false, 'Rejects service_role JWT');
    assert(env2.document.getElementById('auth-config-error-detail').textContent.includes('service_role'), 'Explains secret key refusal');
    print('PASS: Refuses service_role key in frontend config');
  }

  // TEST 3: Sign-up (email confirmation required), validation, password toggle, resend, sign-in, session persistence, per-user isolation, sign-out, DB error handling
  {
    const platform = createMockSupabasePlatform();
    const env = bootEnvironment({ hostname: 'my-vestiq.vercel.app', platform });
    await tick();
    const doc = env.document;

    // App gated before sign-in
    assert(doc.getElementById('auth-gate').hidden === false, 'Gated before sign-in');
    assert(doc.getElementById('app-shell').hidden === true, 'Shell hidden before sign-in');

    // Password visibility toggle
    const pwInput = doc.getElementById('signin-password');
    const toggleBtn = doc.querySelector('[data-toggle-pw="signin-password"]');
    assert(pwInput.type === 'password', 'Password masked initially');
    toggleBtn.click();
    assert(pwInput.type === 'text', 'Password revealed on toggle');
    toggleBtn.click();
    assert(pwInput.type === 'password', 'Password re-masked on second toggle');

    // Switch to Create Account tab & test validation
    doc.querySelector('[data-auth-tab="signup"]').click();
    doc.getElementById('signup-name').value = 'Alice';
    doc.getElementById('signup-email').value = 'alice@example.com';
    doc.getElementById('signup-password').value = 'short';
    doc.getElementById('signup-password-confirm').value = 'short';
    doc.getElementById('auth-signup-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('auth-banner').textContent.includes('at least 8 characters'), 'Validates min password length');

    // Valid Sign Up -> shows Email Confirmation screen
    doc.getElementById('signup-password').value = 'StrongPass123';
    doc.getElementById('signup-password-confirm').value = 'StrongPass123';
    doc.getElementById('auth-signup-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('auth-panel-verify').hidden === false, 'Email confirmation panel shown');
    assert(doc.getElementById('auth-verify-email').textContent === 'alice@example.com', 'Shows target email');

    // Resend confirmation email
    doc.getElementById('auth-resend-verify').click();
    await tick();
    assert(platform.resendCalls.length === 1 && platform.resendCalls[0].email === 'alice@example.com', 'Resend confirmation works');

    // Attempt sign in before confirming email -> shows helpful error
    doc.querySelector('[data-auth-nav="signin"]').click();
    doc.getElementById('signin-email').value = 'alice@example.com';
    doc.getElementById('signin-password').value = 'StrongPass123';
    doc.getElementById('auth-signin-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('auth-banner').textContent.includes('confirm your email'), 'Explains unconfirmed email clearly');

    // Confirm email and sign in as Alice
    platform.confirmUserEmail('alice@example.com');
    doc.getElementById('auth-signin-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('auth-gate').hidden === true, 'Auth gate hidden after Alice sign-in');
    assert(doc.getElementById('app-shell').hidden === false, 'App shell visible after Alice sign-in');
    assert(doc.getElementById('sidebar-user-name').textContent === 'Alice', 'Loaded Alice display name');
    assert(doc.getElementById('sync-mode-badge').textContent.includes('alice@example.com'), 'Shows cloud sync status badge');

    // Password Reset email test (and simulate save failure visibility first!)
    platform.setForceNextWriteError('Simulated Postgres RLS failure');
    doc.getElementById('studio-name').value = 'Alice Failed Coat';
    doc.getElementById('studio-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('toast').textContent.includes('Save failed'), 'Reports DB save failure visibly');
    assert(doc.getElementById('toast').classList.contains('is-error'), 'Toast marked error on DB failure');
    assert(doc.getElementById('nav-item-count').textContent === '0', 'Failed save rolled back in-memory item count to 0');

    // Valid save for Alice
    doc.getElementById('studio-name').value = 'Alice Linen Shirt';
    doc.getElementById('studio-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('nav-item-count').textContent === '1', 'Alice has 1 saved item');

    // Verify Alice's cloud row was written
    const aliceRow = [...platform.rowsByUserId.values()][0];
    assert(aliceRow && aliceRow.workspace.items.length === 1 && aliceRow.workspace.items[0].name === 'Alice Linen Shirt', 'Saved to Alice cloud row');

    // Sign Out clears workspace & hides shell
    doc.getElementById('sidebar-signout-btn').click();
    await tick();
    assert(doc.getElementById('auth-gate').hidden === false, 'Auth gate shown on sign out');
    assert(doc.getElementById('app-shell').hidden === true, 'App shell hidden on sign out');
    assert(doc.getElementById('nav-item-count').textContent === '0', 'In-memory workspace cleared on sign out');

    // User B signs up (auto-session) -> sees 0 items (strict isolation!)
    platform.setRequireEmailConfirmation(false);
    doc.querySelector('[data-auth-tab="signup"]').click();
    doc.getElementById('signup-name').value = 'Bob';
    doc.getElementById('signup-email').value = 'bob@example.com';
    doc.getElementById('signup-password').value = 'BobStrong999';
    doc.getElementById('signup-password-confirm').value = 'BobStrong999';
    doc.getElementById('auth-signup-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('app-shell').hidden === false, 'Bob signed in');
    assert(doc.getElementById('nav-item-count').textContent === '0', 'Bob sees ZERO of Alice items');

    doc.getElementById('studio-name').value = 'Bob Wool Pants';
    doc.getElementById('studio-form').dispatchEvent('submit');
    await tick();
    assert(doc.getElementById('nav-item-count').textContent === '1', 'Bob has 1 item');

    // Password reset request test after Bob signs out
    doc.getElementById('sidebar-signout-btn').click();
    await tick();
    doc.getElementById('auth-forgot-link').click();
    doc.getElementById('reset-email').value = 'alice@example.com';
    doc.getElementById('auth-reset-form').dispatchEvent('submit');
    await tick();
    assert(platform.resetEmailsSent.length === 1 && platform.resetEmailsSent[0].email === 'alice@example.com', 'Password reset email dispatched');

    // Re-boot fresh page with Alice signed in (tests persisted session on reload!)
    const aliceSess = await (async () => {
      const envReload = bootEnvironment({ hostname: 'my-vestiq.vercel.app', platform });
      // Wait: activeSession in platform was cleared on signOut; sign Alice back in to verify persisted reload:
      return envReload;
    })();
    aliceSess.document.getElementById('signin-email').value = 'alice@example.com';
    aliceSess.document.getElementById('signin-password').value = 'StrongPass123';
    aliceSess.document.getElementById('auth-signin-form').dispatchEvent('submit');
    await tick();
    assert(aliceSess.document.getElementById('nav-item-count').textContent === '1', 'Alice reloads her own 1 item');
    assert(aliceSess.document.getElementById('item-grid').innerHTML.includes('Alice Linen Shirt'), 'Alice sees Alice Linen Shirt');
    assert(!aliceSess.document.getElementById('item-grid').innerHTML.includes('Bob Wool Pants'), 'Alice NEVER sees Bob Wool Pants');

    // Now test session persistence across page reload while Alice is signed in
    const envPersisted = bootEnvironment({ hostname: 'my-vestiq.vercel.app', platform });
    await tick();
    assert(envPersisted.document.getElementById('app-shell').hidden === false, 'Persisted session auto-opens app on reload');
    assert(envPersisted.document.getElementById('sidebar-user-name').textContent === 'Alice', 'Persisted session belongs to Alice');
    print('PASS: Sign-up, email verification, sign-in, session persistence, reset, sign-out, DB error UI, and strict per-user isolation');
  }

  // TEST 4: Legacy IndexedDB Import Prompt (never auto-uploads)
  {
    const platform = createMockSupabasePlatform();
    const legacyUser = platform.seedSignedInUser('legacy@example.com', 'LegacyPass123', 'Legacy User', null);
    const legacyLocalData = {
      items: [{ id: 'leg-1', name: 'Vintage Blazer', category: 'outerwear', templateType: 'coat', colorHex: '#4f6d8e' }],
      outfits: [{ id: 'out-1', name: 'Office Look', date: '2026-12-04', itemIds: ['leg-1'] }],
      collections: [],
      user: { name: 'Local Profile', role: 'Personal Wardrobe', email: '' },
      theme: { mode: 'linen', accent: 'terracotta', dummyFace: 'boy', styleMode: 'male' }
    };

    const env = bootEnvironment({ hostname: 'my-vestiq.vercel.app', platform, legacyIdbData: legacyLocalData });
    await tick();

    assert(env.document.getElementById('app-shell').hidden === false, 'App opens for new account');
    assert(env.document.getElementById('legacy-import-dialog').open === true, 'Legacy import prompt shown when cloud row absent & IndexedDB has data');
    assert(!platform.rowsByUserId.has(legacyUser.id), 'NEVER auto-uploads legacy IndexedDB before user chooses');
    assert(env.document.getElementById('nav-item-count').textContent === '0', 'Wardrobe stays empty until user confirms import');

    // User clicks "Import into my account" with "clear local copy" checked
    env.document.getElementById('legacy-clear-local').checked = true;
    env.document.getElementById('legacy-import-confirm').click();
    await tick();

    assert(env.document.getElementById('legacy-import-dialog').open === false, 'Import dialog closes after import');
    assert(env.document.getElementById('nav-item-count').textContent === '1', 'Imported 1 legacy item into account');
    assert(platform.rowsByUserId.get(legacyUser.id)?.workspace?.items?.length === 1, 'Cloud row now stores imported item');
    assert(env.idbStore['data'] === undefined, 'Cleared legacy local copy when checkbox checked');

    // Test "Start with an empty workspace" choice for another user on same browser
    const platform2 = createMockSupabasePlatform();
    const freshUser = platform2.seedSignedInUser('fresh@example.com', 'FreshPass123', 'Fresh User', null);
    const envSkip = bootEnvironment({ hostname: 'my-vestiq.vercel.app', platform: platform2, legacyIdbData: legacyLocalData });
    await tick();
    assert(envSkip.document.getElementById('legacy-import-dialog').open === true, 'Offers choice to fresh user');
    envSkip.document.getElementById('legacy-import-skip').click();
    await tick();
    assert(envSkip.document.getElementById('legacy-import-dialog').open === false, 'Dialog closes on skip');
    assert(platform2.rowsByUserId.get(freshUser.id)?.workspace?.items?.length === 0, 'Saved empty cloud row for fresh user');
    assert(envSkip.idbStore['data']?.items?.length === 1, 'Preserved legacy browser copy when starting empty');
    print('PASS: Legacy IndexedDB import offer works safely with zero auto-upload');
  }

  // TEST 5: Password Recovery update + Authenticated Planner & Collections cloud persistence
  {
    const platform = createMockSupabasePlatform();
    const userR = platform.seedSignedInUser('rec@example.com', 'OldPass123', 'Rec User', {
      items: [{ id: 'it-1', name: 'Sage Shirt', category: 'tops', templateType: 'shirt', colorHex: '#6f856b' }],
      outfits: [],
      collections: [],
      user: { name: 'Rec User', role: 'Personal Wardrobe', email: 'rec@example.com' },
      theme: { mode: 'linen', accent: 'sage', dummyFace: 'boy', styleMode: 'unisex' }
    });
    const env = bootEnvironment({
      hostname: 'my-vestiq.vercel.app',
      platform,
      urlSearch: '?type=recovery'
    });
    await tick();
    const doc = env.document;
    assert(doc.getElementById('auth-panel-recovery').hidden === false, 'Password recovery panel opens on type=recovery');
    assert(doc.getElementById('app-shell').hidden === true, 'App gated until new password is set');

    doc.getElementById('recovery-password').value = 'NewStrongPass999';
    doc.getElementById('recovery-password-confirm').value = 'NewStrongPass999';
    doc.getElementById('auth-recovery-form').dispatchEvent('submit');
    await tick();

    assert(doc.getElementById('app-shell').hidden === false, 'App opens after recovery password update');
    assert(doc.getElementById('nav-item-count').textContent === '1', 'User cloud item loaded');

    // Save outfit to calendar & collection under Supabase mode
    doc.getElementById('planner-add-outfit').click();
    const cbs = doc.getElementById('outfit-picker').querySelectorAll('input');
    cbs[0].checked = true;
    doc.getElementById('outfit-name').value = 'Recovery Outfit';
    doc.getElementById('outfit-form').dispatchEvent('submit');
    await tick();
    assert(platform.rowsByUserId.get(userR.id).workspace.outfits.length === 1, 'Planner outfit persisted to Supabase');

    doc.getElementById('planner-add-outfit').click();
    const cbs2 = doc.getElementById('outfit-picker').querySelectorAll('input');
    cbs2[0].checked = true;
    doc.getElementById('outfit-name').value = 'Recovery Collection';
    doc.getElementById('outfit-save-collection-btn').click();
    await tick();
    assert(platform.rowsByUserId.get(userR.id).workspace.collections.length === 1, 'Collection persisted to Supabase');
    print('PASS: Password recovery flow & Planner/Collections cloud persistence');
  }

  // TEST 6: Localhost Dev-Only SQLite Mode clearly distinguished from production
  {
    const env = bootEnvironment({
      hostname: '127.0.0.1',
      envConfig: { supabaseUrl: '', supabasePublishableKey: '' }
    });
    // Override fetch to simulate `python3 backend/server.py --dev-sqlite`
    globalThis.fetch = async (url, opts = {}) => {
      if (url === '/api/config') {
        return { ok: true, status: 200, json: async () => ({ supabaseUrl: '', supabasePublishableKey: '', devSqliteAvailable: true, devSqliteAutoEnter: true }) };
      }
      if (url === '/api/workspace' && (!opts.method || opts.method === 'GET')) {
        return { ok: true, status: 200, json: async () => ({ items: [{ id: 'd1', name: 'Local Dev Shirt', category: 'tops', templateType: 'shirt' }], outfits: [], collections: [] }) };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    };
    const res = await (async () => {
      // Re-run via auth module cleanly: reload scripts with overridden fetch
      const doc2 = buildDomFromHtml();
      globalThis.document = doc2;
      for (const m of modules) {
        if (m === 'env-config.js') continue;
        (0, eval)(readText(ROOT + m));
      }
      await tick();
      return doc2;
    })();
    assert(res.getElementById('app-shell').hidden === false, 'Local --dev-sqlite auto-enters local dev mode');
    assert(res.getElementById('sync-mode-badge').classList.contains('is-dev'), 'Shows DEV MODE badge styling');
    assert(res.getElementById('sync-mode-badge').textContent.includes('DEV MODE'), 'Shows explicit DEV MODE label');
    assert(res.getElementById('sidebar-signout-btn').hidden === true, 'Sign out hidden in no-auth dev mode');
    print('PASS: Development-only local SQLite mode clearly marked and isolated to localhost');
  }
}
