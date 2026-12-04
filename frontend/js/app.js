(() => {
  'use strict';

  const G = window.WardrobeGarments;

  const CATEGORIES = [
    { id: 'dresses', label: 'Dresses', bg: '#fbe5eb', fg: '#b64363' },
    { id: 'tops', label: 'Tops', bg: '#e1f2e6', fg: '#2f6e47' },
    { id: 'bottoms', label: 'Bottoms', bg: '#e2ecfa', fg: '#2f5b96' },
    { id: 'outerwear', label: 'Outerwear', bg: '#ede4f7', fg: '#684291' },
    { id: 'shoes', label: 'Shoes', bg: '#fcefdb', fg: '#9e6616' },
    { id: 'bags', label: 'Bags', bg: '#fbe5de', fg: '#a84730' },
    { id: 'accessories', label: 'Accessories', bg: '#dff3f1', fg: '#1d716b' }
  ];

  // Crisp mini garment SVG icons for the left sidebar category list
  const CATEGORY_MINI_SVGS = {
    dresses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M9 4h6l1 4 4 11H4L8 8z"/><path d="M8.5 8.5h7"/></svg>',
    tops: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 01-8 0z"/></svg>',
    bottoms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M7 4h10l2 16h-4.5L12 10.5 9.5 20H5z"/><path d="M7 7.5h10"/></svg>',
    outerwear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M9 4L4 7l-1 11 3 .5L8 11v9h8v-9l2 7.5 3-.5L20 7l-5-3-3 5z"/><path d="M12 9v11"/></svg>',
    shoes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3 16c3 0 5-2 7-6l3 2c2 2 5 3 8 3v3H3z"/><path d="M3 18.5h18"/></svg>',
    bags: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 9h14l1 11H4z"/><path d="M9 9V7a3 3 0 016 0v2"/></svg>',
    accessories: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3" y="9" width="7.5" height="6" rx="2"/><rect x="13.5" y="9" width="7.5" height="6" rx="2"/><path d="M10.5 11.5h3"/></svg>'
  };

  const DB_NAME = 'closet-companion';
  const DB_VERSION = 1;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const newId = () => globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  const DEFAULT_USER = { name: 'Member', role: 'Personal Wardrobe', email: '' };
  const DEFAULT_THEME = { mode: 'linen', accent: 'sage', dummyFace: 'boy', styleMode: 'unisex' };

  function buildInitialStudioState(styleMode = 'unisex') {
    return {
      editingId: null,
      styleMode,
      renderMode: '2d',
      category: 'dresses',
      templateType: 'dress',
      zones: G.buildDefaultZones('dress'),
      activeZone: 'primary',
      applyAll: false,
      hasCustomEdits: false,
      zoom: 1,
      showGrid: true,
      customSketch: null,
      name: '',
      notes: ''
    };
  }

  const state = {
    items: [],
    outfits: [],
    collections: [],
    user: { ...DEFAULT_USER },
    theme: { ...DEFAULT_THEME },
    storageMode: 'unauthenticated',
    activeUserId: null,
    activeUserEmail: '',
    backendAvailable: false,
    db: null,
    filter: 'all',
    collectionFilter: 'All',
    reusingCollectionId: null,
    search: '',
    sort: 'recent',
    calendarView: 'week',
    cursor: startOfWeek(new Date()),
    selectedDate: null,
    selectedDayOutfitId: null,
    dummyDim: '2d',
    toastTimer: null,
    studio: buildInitialStudioState('unisex')
  };

  function startOfWeek(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }

  function dateKey(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function fromKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d, 12);
  }

  function todayKey() {
    return dateKey(new Date());
  }

  function dateLabel(key, opts = { weekday: 'long', month: 'long', day: 'numeric' }) {
    return fromKey(key).toLocaleDateString(undefined, opts);
  }

  function safe(text) {
    return String(text ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function categoryName(id) {
    return CATEGORIES.find(c => c.id === id)?.label || 'Other';
  }

  function toast(message, isError = false) {
    const el = $('#toast');
    const openDialog = document.querySelector('dialog[open]');
    const host = openDialog || document.body;
    if (el.parentElement !== host) host.appendChild(el);

    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
    el.classList.add('show');
    window.VestIQAnim?.animateToast(el, true);
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.classList.remove('show');
      el.classList.remove('is-error');
      window.VestIQAnim?.animateToast(el, false);
    }, isError ? 4200 : 2600);
  }

  function updateSyncBadge(errorMsg = '') {
    const badge = $('#sync-mode-badge');
    const sbSignout = $('#sidebar-signout-btn');
    const tbSignout = $('#topbar-signout-btn');
    const isAuthed = state.storageMode === 'supabase' && Boolean(state.activeUserId);

    if (sbSignout) sbSignout.hidden = !isAuthed;
    if (tbSignout) tbSignout.hidden = !isAuthed;

    if (!badge) return;
    if (errorMsg) {
      badge.hidden = false;
      badge.className = 'sync-mode-badge is-error';
      badge.textContent = `⚠ ${errorMsg}`;
      return;
    }
    if (state.storageMode === 'supabase') {
      badge.hidden = false;
      badge.className = 'sync-mode-badge';
      badge.textContent = state.activeUserEmail
        ? `☁ Cloud synced · ${state.activeUserEmail}`
        : '☁ Cloud synced';
      return;
    }
    if (state.storageMode === 'dev-sqlite') {
      badge.hidden = false;
      badge.className = 'sync-mode-badge is-dev';
      badge.textContent = '⚠ DEV MODE · Local SQLite (No Auth)';
      return;
    }
    badge.hidden = true;
    badge.textContent = '';
  }

  function resetInMemoryWorkspace() {
    $$('dialog[open]').forEach(dlg => {
      try { dlg.close(); } catch { /* ignore */ }
    });
    const toastEl = $('#toast');
    if (toastEl && toastEl.parentElement !== document.body) {
      document.body.appendChild(toastEl);
    }

    state.items = [];
    state.outfits = [];
    state.collections = [];
    state.user = { ...DEFAULT_USER };
    state.theme = { ...DEFAULT_THEME };
    state.storageMode = 'unauthenticated';
    state.activeUserId = null;
    state.activeUserEmail = '';
    state.backendAvailable = false;
    state.filter = 'all';
    state.collectionFilter = 'All';
    state.reusingCollectionId = null;
    state.search = '';
    state.sort = 'recent';
    state.selectedDate = null;
    state.selectedDayOutfitId = null;
    state.studio = buildInitialStudioState('unisex');

    if ($('#search-input')) $('#search-input').value = '';
    if ($('#sort-select')) $('#sort-select').value = 'recent';
    if ($('#studio-form')) $('#studio-form').reset();

    updateSyncBadge();
    applyTheme();
    renderUserProfile();
    render();
    renderCalendar();
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB is unavailable'));
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('workspace')) {
          request.result.createObjectStore('workspace');
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local database'));
    });
  }

  function readWorkspace(db) {
    return new Promise((resolve, reject) => {
      const req = db.transaction('workspace').objectStore('workspace').get('data');
      req.onsuccess = () => resolve(req.result || {
        items: [], outfits: [], collections: [], user: DEFAULT_USER, theme: DEFAULT_THEME
      });
      req.onerror = () => reject(req.error);
    });
  }

  function saveIndexedDb() {
    if (!state.db) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const tx = state.db.transaction('workspace', 'readwrite');
      tx.objectStore('workspace').put({
        items: state.items,
        outfits: state.outfits,
        collections: state.collections,
        user: state.user,
        theme: state.theme
      }, 'data');
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  async function syncDevBackendWorkspace() {
    if (!state.backendAvailable) {
      throw new Error('Local SQLite development server is unavailable.');
    }
    const res = await fetch('/api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: state.items,
        outfits: state.outfits,
        collections: state.collections,
        user: state.user,
        theme: state.theme
      })
    });
    if (!res.ok) {
      let msg = `Local server error (${res.status})`;
      try {
        const body = await res.json();
        if (body?.error) msg = body.error;
      } catch { /* ignore */ }
      throw new Error(msg);
    }
  }

  const cloudStore = window.createVestIQCloudStore ? window.createVestIQCloudStore() : null;

  async function saveWorkspace() {
    if (state.storageMode === 'supabase') {
      if (!cloudStore || !auth || !state.activeUserId) {
        throw new Error('You must be signed in to save to your cloud wardrobe.');
      }
      const payload = {
        items: state.items,
        outfits: state.outfits,
        collections: state.collections,
        user: state.user,
        theme: state.theme
      };
      const result = await cloudStore.saveWorkspace(
        auth.getClient(),
        state.activeUserId,
        payload,
        { user: DEFAULT_USER, theme: DEFAULT_THEME }
      );
      state.user = result.workspace.user;
      state.theme = result.workspace.theme;
      return;
    }

    if (state.storageMode === 'dev-sqlite') {
      await saveIndexedDb();
      await syncDevBackendWorkspace();
      return;
    }

    throw new Error('Sign in is required before saving wardrobe data.');
  }

  async function saveProfileSettings() {
    state.theme.styleMode = state.studio.styleMode;
    if (state.storageMode === 'supabase') {
      try {
        await saveWorkspace();
        updateSyncBadge();
        return true;
      } catch (err) {
        updateSyncBadge('Save failed');
        toast(`Could not save settings: ${err?.message || 'Database error.'}`, true);
        throw err;
      }
    }

    if (state.storageMode === 'dev-sqlite') {
      await saveIndexedDb();
      if (!state.backendAvailable) return true;
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: state.user, theme: state.theme })
      });
      if (!res.ok) {
        toast('Could not save settings to local SQLite backend.', true);
        throw new Error('Failed to save profile settings to local SQLite backend.');
      }
      return true;
    }

    throw new Error('Sign in is required before updating settings.');
  }

  function persist(message) {
    return saveWorkspace()
      .then(() => {
        updateSyncBadge();
        render();
        if (message) toast(message);
        return true;
      })
      .catch(err => {
        const msg = err?.message || 'Could not save your changes.';
        updateSyncBadge('Save failed');
        toast(`Save failed: ${msg}`, true);
        return false;
      });
  }

  function applyTheme() {
    const mode = state.theme?.mode || 'linen';
    const accent = state.theme?.accent || 'sage';
    document.documentElement.dataset.themeMode = mode;
    document.documentElement.dataset.themeAccent = accent;
    $$('.theme-mode-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    $$('.theme-accent-dot').forEach(dot => dot.classList.toggle('active', dot.dataset.accent === accent));
    syncDummyFaceButtons();
    syncDummyDimButtons();
  }

  function getDummyFace() {
    return state.theme?.dummyFace === 'girl' ? 'girl' : 'boy';
  }

  function syncDummyFaceButtons() {
    const face = getDummyFace();
    $$('[data-dummy-face]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dummyFace === face);
    });
  }

  function syncDummyDimButtons() {
    $$('[data-dummy-dim]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dummyDim === state.dummyDim);
    });
  }

  function setDummyFace(face) {
    state.theme.dummyFace = face === 'girl' ? 'girl' : 'boy';
    syncDummyFaceButtons();
    saveProfileSettings().catch(() => { });
    if ($('#outfit-dialog').open) updatePickedCount(true);
    if ($('#day-dialog').open) renderDayOutfits(true);
  }

  function setDummyDim(dim) {
    state.dummyDim = dim === '3d' ? '3d' : '2d';
    syncDummyDimButtons();
    if ($('#outfit-dialog').open) updatePickedCount(true);
    if ($('#day-dialog').open) renderDayOutfits(true);
  }

  function renderUserProfile() {
    const fallbackName = state.storageMode === 'dev-sqlite' ? 'Local Dev' : 'Member';
    const name = (state.user?.name || fallbackName).trim() || fallbackName;
    const role = (state.user?.role || state.user?.email || state.activeUserEmail || 'Personal Wardrobe').trim();
    const initial = name.charAt(0).toUpperCase() || 'M';
    $('#sidebar-user-name').textContent = name;
    $('#sidebar-user-meta').textContent = role;
    $('#sidebar-user-avatar').textContent = initial;
    $('#topbar-avatar').textContent = initial;
  }

  function openProfileDialog() {
    $('#profile-name-input').value = state.user?.name || '';
    $('#profile-role-input').value = state.user?.role || '';
    $('#profile-email-input').value = state.user?.email || '';
    const dlg = $('#profile-dialog');
    dlg.showModal();
    window.VestIQAnim?.animateModalOpen(dlg);
    $('#profile-name-input').focus();
  }

  function open3DShowcase({ title, subtitle, item = null, items = null, isDummy = false }) {
    $('#quickview-eyebrow').textContent = subtitle || '3D LOOK SHOWCASE';
    $('#quickview-title').textContent = title || '3D Preview';

    const stage = $('#quickview-stage');
    const svg = isDummy
      ? G.renderDummyOutfitSvg(items || [], { face: getDummyFace() })
      : G.renderGarmentSvg(item);

    if (window.VestIQ3D) {
      window.VestIQ3D.mount3DStage(stage, svg, { isDummy, autoSpin: true });
    } else {
      stage.innerHTML = svg;
    }

    const meta = $('#quickview-meta');
    const actionBtn = $('#quickview-action-btn');
    if (item) {
      const tplLabel = G.GARMENT_TEMPLATES[item.templateType]?.label || categoryName(item.category);
      const patLabel = G.PATTERN_LABELS[item.pattern || 'solid'] || 'Solid';
      meta.innerHTML = `
        <span class="qv-pill">${safe(tplLabel)}</span>
        <span class="qv-pill">${safe(item.color || G.nearestColorName(itemPrimaryHex(item)))}</span>
        <span class="qv-pill">${safe(patLabel)}</span>
        ${item.notes ? `<p class="qv-notes">${safe(item.notes)}</p>` : ''}
      `;
      actionBtn.textContent = 'Edit in Studio';
      actionBtn.onclick = () => {
        $('#quickview-dialog').close();
        studio.openStudio(item);
      };
    } else {
      const list = items || [];
      meta.innerHTML = list.map(p => `<span class="qv-pill">${safe(p.name)}</span>`).join('');
      actionBtn.textContent = 'Schedule to a Day';
      actionBtn.onclick = () => {
        $('#quickview-dialog').close();
        openOutfitDialog(todayKey(), list.map(p => p.id));
      };
    }

    const qvDlg = $('#quickview-dialog');
    qvDlg.showModal();
    window.VestIQAnim?.animateModalOpen(qvDlg);
  }

  function switchView(name) {
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `${name}-view`));
    $$('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    const labels = {
      wardrobe: 'MY WARDROBE',
      studio: '2D / 3D STUDIO',
      planner: 'OUTFIT PLANNER',
      collections: 'COLLECTIONS'
    };
    $('#breadcrumb-current').textContent = labels[name] || 'MY WARDROBE';
    if (name === 'planner') renderCalendar();
    if (name === 'studio') studio.renderStudio();
    if (name === 'collections') collections.renderCollections();
    const activeView = $(`#${name}-view`);
    window.VestIQAnim?.animateViewEnter(activeView);
    $('.sidebar').classList.remove('open');
  }

  const studio = window.createVestIQStudio({
    G, CATEGORIES, state, $, $$, safe, clone, toast,
    switchView, persist, saveProfileSettings, newId
  });

  const collections = window.createVestIQCollections({
    G, state, $, $$, safe, toast,
    persist, switchView, newId, todayKey, dateLabel, startOfWeek, fromKey,
    getDummyFace, openOutfitDialog, open3DShowcase
  });

  function render() {
    renderNavigation();
    renderFilters();
    renderItems();
    renderStats();
    collections.renderCollections();
    if ($('#planner-view').classList.contains('active')) renderCalendar();
  }

  function renderNavigation() {
    $('#nav-item-count').textContent = state.items.length;
    const colCount = $('#nav-collection-count');
    if (colCount) colCount.textContent = state.collections.length;

    $('#category-nav').innerHTML = CATEGORIES.map(c => {
      const count = state.items.filter(i => i.category === c.id).length;
      const isActive = state.filter === c.id && $('#wardrobe-view').classList.contains('active');
      return `
        <button class="cat-link ${isActive ? 'active' : ''}" data-filter="${c.id}">
          <span class="cat-icon-badge" style="--cat-bg:${c.bg};--cat-fg:${c.fg}">${CATEGORY_MINI_SVGS[c.id] || ''}</span>
          <span class="cat-label">${c.label}</span>
          <span class="cat-count">${count}</span>
        </button>
      `;
    }).join('');

    $$('.cat-link').forEach(b => b.addEventListener('click', () => {
      switchView('wardrobe');
      setFilter(b.dataset.filter);
      renderNavigation();
    }));
  }

  function renderFilters() {
    const filters = [{ id: 'all', label: 'All pieces' }, ...CATEGORIES];
    $('#filter-row').innerHTML = filters.map(f =>
      `<button class="filter-chip ${state.filter === f.id ? 'active' : ''}" data-filter="${f.id}">${f.label}</button>`
    ).join('');
    $$('.filter-chip').forEach(b => b.addEventListener('click', () => {
      setFilter(b.dataset.filter);
      renderNavigation();
    }));
    $('#collection-subtitle').textContent = state.items.length
      ? `${state.items.length} piece${state.items.length === 1 ? '' : 's'} in your personal collection.`
      : 'A little collection goes a long way.';
  }

  function setFilter(filter) {
    state.filter = filter;
    renderFilters();
    renderItems();
  }

  function itemPrimaryHex(item) {
    const zones = G.resolveItemZones(item);
    return zones.primary?.color || G.normalizeColorHex(item.colorHex || item.color);
  }

  function itemZoneDots(item) {
    const zones = G.resolveItemZones(item);
    const uniqueHexes = [...new Set(Object.values(zones).map(z => z.color.toLowerCase()))];
    return uniqueHexes.slice(0, 3).map(hex => `<span class="colour-dot" style="background:${hex}"></span>`).join('');
  }

  function itemCard(item, idx) {
    const primaryHex = itemPrimaryHex(item);
    const tpl = G.GARMENT_TEMPLATES[item.templateType];
    const templateLabel = item.customSketch ? 'Custom 2D' : (tpl?.label || categoryName(item.category));
    const patLabel = G.PATTERN_LABELS[item.pattern || 'solid'] || 'Solid';
    const colorLabel = item.color || G.nearestColorName(primaryHex);

    return `
      <article class="item-card" draggable="true" data-item-id="${safe(item.id)}" style="--stagger:${Math.min(idx, 12)}" aria-label="${safe(item.name)}, ${categoryName(item.category)}">
        <div class="item-art" style="background:${primaryHex}1a" data-edit-item="${safe(item.id)}" title="Click to edit in Studio">
          <span class="item-category-tag">${safe(templateLabel)}</span>
          <div class="item-card-actions">
            <button type="button" class="item-action-btn" data-quickview-item="${safe(item.id)}" title="Inspect in 3D">3D</button>
            <button type="button" class="item-action-btn" data-edit-item="${safe(item.id)}" aria-label="Edit ${safe(item.name)}">✎ Edit</button>
            <button type="button" class="item-action-btn delete-btn" data-delete-item="${safe(item.id)}" aria-label="Remove ${safe(item.name)}" title="Remove from wardrobe">×</button>
          </div>
          <div class="art-swatch">${G.renderGarmentSvg(item)}</div>
        </div>
        <div class="item-meta">
          <div class="item-name">${safe(item.name)}</div>
          <div class="item-detail">
            <span class="swatch-stack">${itemZoneDots(item)}</span>
            <span>${safe(colorLabel)}</span>
            <span>·</span>
            <span>${safe(patLabel)}</span>
            ${item.notes ? `<span>·</span><span>${safe(item.notes)}</span>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  function renderItems() {
    const query = state.search.trim().toLowerCase();
    let items = state.items.filter(i =>
      (state.filter === 'all' || i.category === state.filter) &&
      (!query || `${i.name} ${i.color || ''} ${i.pattern || ''} ${i.notes || ''}`.toLowerCase().includes(query))
    );

    if (state.sort === 'az') items.sort((a, b) => a.name.localeCompare(b.name));
    else items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const grid = $('#item-grid');
    if (window.VestIQReact?.hasReact()) {
      const mounted = window.VestIQReact.renderWardrobeGridReact(grid, {
        items,
        hasAnyItems: state.items.length > 0,
        G,
        categoryName,
        itemPrimaryHex,
        onQuickView: item => open3DShowcase({
          title: item.name,
          subtitle: `${categoryName(item.category)} · 3D View`,
          item,
          isDummy: false
        }),
        onEdit: item => studio.openStudio(item),
        onDelete: deleteItem,
        onOpenStudio: () => studio.openStudio()
      });
      if (mounted) return;
    }

    if (!items.length) {
      const filtered = state.items.length > 0;
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-illustration">${filtered ? '⌕' : '✎'}</div>
          <h3>${filtered ? 'Nothing found just yet.' : 'Design your first dress or piece in 2D & 3D.'}</h3>
          <p>${filtered ? 'Try another search or category.' : 'Pick a garment template, choose your colours and patterns, view it in 3D, and save it to your wardrobe.'}</p>
          ${filtered ? '' : '<button class="primary-button" id="empty-add"><span>＋</span> Open Dress Studio</button>'}
        </div>
      `;
      $('#empty-add')?.addEventListener('click', () => studio.openStudio());
      return;
    }

    grid.innerHTML = items.map((item, idx) => itemCard(item, idx)).join('');

    if (window.VestIQ3D) {
      window.VestIQ3D.bindCardTilt($$('.item-card', grid));
    }

    $$('.item-card').forEach(card => {
      card.addEventListener('dragstart', e => {
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', card.dataset.itemId);
        e.dataTransfer.effectAllowed = 'copy';
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });

    $$('[data-quickview-item]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const item = state.items.find(i => i.id === btn.dataset.quickviewItem);
        if (item) open3DShowcase({ title: item.name, subtitle: `${categoryName(item.category)} · 3D View`, item, isDummy: false });
      });
    });

    $$('[data-edit-item]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('[data-delete-item]') || e.target.closest('[data-quickview-item]')) return;
        e.stopPropagation();
        const item = state.items.find(i => i.id === el.dataset.editItem);
        if (item) studio.openStudio(item);
      });
    });

    $$('[data-delete-item]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        deleteItem(btn.dataset.deleteItem);
      });
    });
  }

  function deleteItem(id) {
    const item = state.items.find(i => i.id === id);
    if (!item) return;
    if (!window.confirm(`Remove “${item.name}” from your wardrobe? It will also be removed from planned outfits.`)) return;
    state.items = state.items.filter(i => i.id !== id);
    state.outfits = state.outfits.map(o => ({ ...o, itemIds: o.itemIds.filter(x => x !== id) }));
    state.collections = state.collections.map(c => ({ ...c, itemIds: c.itemIds.filter(x => x !== id) }));
    persist('Piece removed from your wardrobe.');
  }

  function renderStats() {
    if (window.VestIQAnim) {
      window.VestIQAnim.animateStatValue($('#stat-total'), state.items.length);
      window.VestIQAnim.animateStatValue($('#stat-outfits'), state.outfits.length);
    } else {
      $('#stat-total').textContent = state.items.length;
      $('#stat-outfits').textContent = state.outfits.length;
    }
    const next = state.outfits
      .filter(o => o.date >= todayKey())
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    $('#stat-next').textContent = next ? dateLabel(next.date, { month: 'short', day: 'numeric' }) : '—';
  }

  /* ================== OUTFIT PLANNER & 2D/3D DUMMY ================== */

  function animateDummySwap(containerEl) {
    window.VestIQAnim?.animateDummyPop(containerEl);
  }

  function renderDummyStage(containerEl, items, animate = false) {
    const dummySvg = G.renderDummyOutfitSvg(items, { face: getDummyFace() });
    if (state.dummyDim === '3d' && window.VestIQ3D) {
      window.VestIQ3D.mount3DStage(containerEl, dummySvg, { isDummy: true });
    } else {
      if (typeof containerEl._vestiq3dCleanup === 'function') {
        containerEl._vestiq3dCleanup();
        containerEl._vestiq3dCleanup = null;
      }
      containerEl.innerHTML = dummySvg;
      if (animate) animateDummySwap(containerEl);
    }
  }

  function openOutfitDialog(date = todayKey(), itemIds = []) {
    $('#outfit-date').value = date;
    $('#outfit-name').value = '';
    if ($('#outfit-occasion')) $('#outfit-occasion').value = 'Casual';
    const picked = new Set(itemIds);
    const picker = $('#outfit-picker');

    if (!state.items.length) {
      picker.innerHTML = '<div class="picker-item"><span class="picker-meta"><b>Your wardrobe is waiting for its first pieces.</b><small>Design pieces in the Studio before planning an outfit.</small></span></div>';
    } else {
      picker.innerHTML = state.items
        .slice()
        .sort((a, b) => (a.category || '').localeCompare(b.category || '') || (a.name || '').localeCompare(b.name || ''))
        .map(i => {
          const hex = itemPrimaryHex(i);
          return `
            <label class="picker-item">
              <input type="checkbox" value="${safe(i.id)}" ${picked.has(i.id) ? 'checked' : ''}>
              <span class="picker-art" style="background:${hex}1e">${G.renderGarmentSvg(i)}</span>
              <span class="picker-meta">
                <b>${safe(i.name)}</b>
                <small>${safe(categoryName(i.category))} · ${safe(i.color || G.nearestColorName(hex))} · ${safe(G.PATTERN_LABELS[i.pattern || 'solid'] || 'Solid')}</small>
              </span>
            </label>
          `;
        }).join('');
    }
    syncDummyFaceButtons();
    syncDummyDimButtons();
    updatePickedCount(false);
    $$('#outfit-picker input').forEach(input => input.addEventListener('change', () => updatePickedCount(true)));
    const dlg = $('#outfit-dialog');
    dlg.showModal();
    window.VestIQAnim?.animateModalOpen(dlg);
  }

  function updatePickedCount(animate = false) {
    const pickedIds = $$('#outfit-picker input:checked').map(i => i.value);
    const pickedItems = pickedIds.map(id => state.items.find(i => i.id === id)).filter(Boolean);
    $('#picked-count').textContent = `${pickedItems.length} selected`;
    renderDummyStage($('#outfit-dummy-preview'), pickedItems, animate);
    $('#outfit-dummy-caption').textContent = pickedItems.length
      ? `Wearing: ${pickedItems.map(i => i.name).join(' · ')}`
      : 'Select pieces on the left to dress the dummy.';
  }

  function openDayDialog(date, preferredOutfitId = null) {
    state.selectedDate = date;
    state.selectedDayOutfitId = preferredOutfitId;
    $('#day-dialog-title').textContent = dateLabel(date);
    syncDummyFaceButtons();
    syncDummyDimButtons();
    renderDayOutfits(false);
    const dlg = $('#day-dialog');
    dlg.showModal();
    window.VestIQAnim?.animateModalOpen(dlg);
  }

  function renderDayOutfits(animateDummy = false) {
    const outfits = state.outfits.filter(o => o.date === state.selectedDate);
    let activeOutfit = outfits.find(o => o.id === state.selectedDayOutfitId) || outfits[0] || null;
    state.selectedDayOutfitId = activeOutfit?.id || null;

    const activePieces = activeOutfit
      ? activeOutfit.itemIds.map(id => state.items.find(i => i.id === id)).filter(Boolean)
      : [];

    renderDummyStage($('#day-dummy-preview'), activePieces, animateDummy);

    $('#day-dummy-caption').textContent = activeOutfit
      ? (activePieces.length
        ? `${activeOutfit.name} — ${activePieces.map(i => i.name).join(' · ')}`
        : `${activeOutfit.name} — no pieces selected yet`)
      : 'No outfit scheduled for this day yet.';

    $('#day-outfits').innerHTML = outfits.length
      ? outfits.map(o => {
        const isActive = o.id === activeOutfit?.id;
        const pieces = o.itemIds.map(id => state.items.find(i => i.id === id)).filter(Boolean);
        return `
            <div class="day-outfit-row ${isActive ? 'active' : ''}" data-select-outfit="${safe(o.id)}">
              <div class="day-outfit-head">
                <div class="outfit-copy">
                  <b>${safe(o.name)}</b>
                  ${isActive ? '<span class="on-dummy-badge">On dummy</span>' : ''}
                </div>
                <div class="day-row-actions">
                  <button type="button" class="save-col-btn" data-save-collection="${safe(o.id)}" title="Save this match to Collections">★ Save</button>
                  <button type="button" class="remove-outfit" data-remove-outfit="${safe(o.id)}">Remove</button>
                </div>
              </div>
              <div class="day-piece-chips">
                ${pieces.length
            ? pieces.map(p => `
                      <div class="day-piece-chip">
                        <span class="day-piece-thumb">${G.renderGarmentSvg(p)}</span>
                        <span class="day-piece-info">
                          <strong>${safe(p.name)}</strong>
                          <small>${safe(p.color || G.nearestColorName(itemPrimaryHex(p)))} · ${safe(G.PATTERN_LABELS[p.pattern || 'solid'] || 'Solid')}</small>
                        </span>
                        <button type="button" class="chip-remove-btn" data-remove-piece="${safe(p.id)}" data-outfit-id="${safe(o.id)}" title="Remove piece from look" aria-label="Remove ${safe(p.name)} from ${safe(o.name)}">×</button>
                      </div>
                    `).join('')
            : '<small class="empty-pieces-note">No pieces in this look yet.</small>'}
              </div>
            </div>
          `;
      }).join('')
      : '<div class="empty-state" style="padding:28px 12px"><div class="empty-illustration">◷</div><h3>No outfit planned yet</h3><p>Pick a look for this day and see the dummy wear it.</p></div>';

    $$('[data-select-outfit]').forEach(row => row.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      state.selectedDayOutfitId = row.dataset.selectOutfit;
      renderDayOutfits(true);
    }));

    $$('[data-save-collection]').forEach(btn => btn.addEventListener('click', e => {
      e.stopPropagation();
      const o = state.outfits.find(x => x.id === btn.dataset.saveCollection);
      if (o) {
        const saved = collections.saveMatch(o.name, o.itemIds, o.occasion || 'Casual');
        if (saved) {
          const waitSave = saved._savePromise || Promise.resolve(true);
          waitSave.then(ok => {
            if (ok) {
              btn.textContent = '★ Saved';
              btn.disabled = true;
            }
          });
        }
      }
    }));

    $$('[data-remove-piece]').forEach(btn => btn.addEventListener('click', e => {
      e.stopPropagation();
      const oid = btn.dataset.outfitId;
      const pid = btn.dataset.removePiece;
      state.outfits = state.outfits.map(o =>
        o.id === oid ? { ...o, itemIds: o.itemIds.filter(id => id !== pid) } : o
      );
      persist('Piece removed from look.');
      renderDayOutfits(true);
    }));

    $$('[data-remove-outfit]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      state.outfits = state.outfits.filter(o => o.id !== b.dataset.removeOutfit);
      persist('Outfit removed.');
      renderDayOutfits(true);
    }));
  }

  function renderCalendar() {
    const calendar = $('#calendar');
    if (state.calendarView === 'week') {
      const start = startOfWeek(state.cursor);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      $('#calendar-title').textContent = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
      const heads = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        return `<div class="weekday-head">${d.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}<small>${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div>`;
      }).join('');
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        return dayCell(dateKey(d));
      }).join('');
      calendar.innerHTML = `<div class="week-grid">${heads}${days}</div>`;
    } else {
      const first = new Date(state.cursor.getFullYear(), state.cursor.getMonth(), 1, 12);
      $('#calendar-title').textContent = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      const offset = (first.getDay() + 6) % 7;
      const begin = new Date(first);
      begin.setDate(first.getDate() - offset);
      const heads = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(begin);
        d.setDate(d.getDate() + i);
        return `<div class="weekday-head">${d.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}</div>`;
      }).join('');
      const days = Array.from({ length: 42 }, (_, i) => {
        const d = new Date(begin);
        d.setDate(d.getDate() + i);
        return dayCell(dateKey(d), d.getMonth() !== first.getMonth());
      }).join('');
      calendar.innerHTML = `<div class="month-grid">${heads}${days}</div>`;
    }

    $$('.day-cell').forEach(cell => {
      cell.addEventListener('click', e => {
        const card = e.target.closest('.day-outfit-card');
        const date = cell.dataset.date;
        const hasOutfits = state.outfits.some(o => o.date === date);
        if (!hasOutfits) {
          openOutfitDialog(date);
        } else {
          openDayDialog(date, card?.dataset.outfitId || null);
        }
      });
      cell.addEventListener('dragover', e => { e.preventDefault(); cell.classList.add('drag-over'); });
      cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
      cell.addEventListener('drop', e => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain');
        if (id) addItemToDay(id, cell.dataset.date);
      });
    });

    $$('[data-plan-date]').forEach(button => {
      button.addEventListener('click', e => {
        e.stopPropagation();
        openOutfitDialog(button.dataset.planDate);
      });
    });
  }

  function dayCell(date, otherMonth = false) {
    const d = fromKey(date);
    const outfits = state.outfits.filter(o => o.date === date);
    const today = date === todayKey();
    const cards = outfits.map(o => {
      const pieces = o.itemIds.map(id => state.items.find(i => i.id === id)).filter(Boolean);
      const dots = pieces.slice(0, 5).map(i => `<i style="background:${itemPrimaryHex(i)}"></i>`).join('');
      return `<div class="day-outfit-card" data-date="${date}" data-outfit-id="${safe(o.id)}"><div class="day-outfit-name">${safe(o.name)}</div><div class="scheduled-pieces">${dots}</div><div class="day-outfit-meta">${pieces.length} piece${pieces.length === 1 ? '' : 's'}</div></div>`;
    }).join('');
    const addAction = outfits.length
      ? '<div class="day-add-hint">👁 tap to view on dummy</div>'
      : `<button type="button" class="day-add-hint" data-plan-date="${date}" aria-label="Plan a look for ${safe(dateLabel(date))}">＋ Plan a look</button>`;
    return `<div class="day-cell ${today ? 'today' : ''} ${otherMonth ? 'other-month' : ''}" data-date="${date}"><div class="day-number">${d.getDate()}</div>${cards}${addAction}</div>`;
  }

  function addItemToDay(id, date) {
    const item = state.items.find(i => i.id === id);
    if (!item) return;
    let outfit = state.outfits.find(o => o.date === date);
    if (!outfit) {
      outfit = { id: newId(), name: 'Outfit of the day', date, itemIds: [] };
      state.outfits.push(outfit);
    }
    if (!outfit.itemIds.includes(id)) outfit.itemIds.push(id);
    persist(`${item.name} added to ${dateLabel(date, { month: 'short', day: 'numeric' })}.`);
  }

  function movePeriod(amount) {
    const d = new Date(state.cursor);
    if (state.calendarView === 'week') d.setDate(d.getDate() + amount * 7);
    else d.setMonth(d.getMonth() + amount);
    state.cursor = d;
    renderCalendar();
  }

  /* ================== BACKUPS ================== */

  function exportData() {
    const payload = {
      app: 'VestIQ',
      version: 3,
      exportedAt: new Date().toISOString(),
      items: state.items,
      outfits: state.outfits,
      collections: state.collections,
      user: state.user,
      theme: state.theme
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `vestiq-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Your VestIQ wardrobe backup is ready.');
  }

  async function importData(file) {
    try {
      const data = JSON.parse(await file.text());
      if (
        !data ||
        !Array.isArray(data.items) ||
        !Array.isArray(data.outfits) ||
        !data.items.every(i => i && typeof i.id === 'string' && typeof i.name === 'string' && CATEGORIES.some(c => c.id === i.category)) ||
        !data.outfits.every(o => o && typeof o.id === 'string' && typeof o.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && Array.isArray(o.itemIds))
      ) {
        throw new Error('That file does not look like a VestIQ wardrobe backup.');
      }
      if (!window.confirm(`Restore ${data.items.length} pieces and ${data.outfits.length} planned outfits? This replaces your current wardrobe.`)) return;
      const prevSnapshot = clone({
        items: state.items,
        outfits: state.outfits,
        collections: state.collections,
        user: state.user,
        theme: state.theme,
        styleMode: state.studio.styleMode
      });
      try {
        state.items = data.items.map(i => ({ ...i, createdAt: Number(i.createdAt) || Date.now() }));
        const validIds = new Set(state.items.map(i => i.id));
        state.outfits = data.outfits.map(o => ({ ...o, itemIds: o.itemIds.filter(id => validIds.has(id)) }));
        state.collections = Array.isArray(data.collections)
          ? data.collections.map(c => ({ ...c, itemIds: (c.itemIds || []).filter(id => validIds.has(id)) }))
          : [];
        if (data.user && typeof data.user === 'object') state.user = { ...DEFAULT_USER, ...data.user };
        if (data.theme && typeof data.theme === 'object') {
          state.theme = { ...DEFAULT_THEME, ...data.theme };
          state.studio.styleMode = state.theme.styleMode || 'unisex';
        }
        await saveWorkspace();
        updateSyncBadge();
        applyTheme();
        renderUserProfile();
        render();
        renderCalendar();
        toast('Your VestIQ wardrobe has been restored.');
      } catch (saveErr) {
        state.items = prevSnapshot.items;
        state.outfits = prevSnapshot.outfits;
        state.collections = prevSnapshot.collections;
        state.user = prevSnapshot.user;
        state.theme = prevSnapshot.theme;
        state.studio.styleMode = prevSnapshot.styleMode;
        updateSyncBadge('Save failed');
        toast(`Restore failed: ${saveErr.message || 'Could not save restored backup.'}`, true);
      }
    } catch (err) {
      toast(err.message || 'Could not read that backup file.', true);
    }
  }

  /* ================== EVENTS ================== */

  function bindEvents() {
    $$('.nav-link').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.view === 'studio' && !$('#studio-view').classList.contains('active')) {
        studio.openStudio();
      } else {
        switchView(b.dataset.view);
      }
    }));

    $('#mobile-menu').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
    studio.bindStudioEvents();
    collections.bindCollectionEvents();

    $$('[data-dummy-face]').forEach(btn => {
      btn.addEventListener('click', () => setDummyFace(btn.dataset.dummyFace));
    });

    $$('[data-dummy-dim]').forEach(btn => {
      btn.addEventListener('click', () => setDummyDim(btn.dataset.dummyDim));
    });

    $$('dialog').forEach(dlg => dlg.addEventListener('close', () => {
      const el = $('#toast');
      if (el && el.parentElement === dlg) document.body.appendChild(el);
      if (window.gsap) {
        window.gsap.killTweensOf(dlg);
        window.gsap.set(dlg, { clearProps: 'transform,opacity' });
      }
    }));

    $$('[data-close]').forEach(b => b.addEventListener('click', () => {
      $('#' + b.dataset.close).close();
    }));

    $('#search-input').addEventListener('input', e => { state.search = e.target.value; renderItems(); });
    $('#sort-select').addEventListener('change', e => { state.sort = e.target.value; renderItems(); });
    $('#planner-add-outfit').addEventListener('click', () => openOutfitDialog());
    $('#day-add-outfit').addEventListener('click', () => {
      const date = state.selectedDate;
      $('#day-dialog').close();
      openOutfitDialog(date);
    });

    $('#sidebar-signout-btn')?.addEventListener('click', () => auth.signOut());
    $('#topbar-signout-btn')?.addEventListener('click', () => auth.signOut());

    $('#outfit-save-collection-btn')?.addEventListener('click', async () => {
      if (!state.items.length) {
        toast('Add pieces in the Studio first before saving a match.');
        return;
      }
      const ids = $$('#outfit-picker input:checked').map(i => i.value);
      if (!ids.length) {
        toast('Select at least one piece on the left to save to Collections.');
        return;
      }
      const name = $('#outfit-name').value.trim() || 'Favourite Look';
      const occasion = $('#outfit-occasion')?.value || 'Casual';
      const saved = collections.saveMatch(name, ids, occasion);
      if (saved) {
        const ok = saved._savePromise ? await saved._savePromise : true;
        if (ok) {
          $('#outfit-dialog').close();
          switchView('collections');
        }
      }
    });

    $('#outfit-form').addEventListener('submit', async e => {
      e.preventDefault();
      if (!state.items.length) { toast('Add a few pieces to your wardrobe first.'); return; }
      const ids = $$('#outfit-picker input:checked').map(i => i.value);
      if (!ids.length) { toast('Choose at least one piece for this outfit.'); return; }
      const date = $('#outfit-date').value;
      if (!date) { toast('Choose a date for your outfit.'); return; }
      const occasion = $('#outfit-occasion')?.value || 'Casual';
      const name = $('#outfit-name').value.trim() || `${occasion} Look`;
      const entry = { id: newId(), name, occasion, date, itemIds: ids };
      state.outfits.push(entry);
      const ok = await persist('Your outfit is on the calendar.');
      if (ok) {
        $('#outfit-dialog').close();
        state.cursor = state.calendarView === 'week' ? startOfWeek(fromKey(date)) : fromKey(date);
        switchView('planner');
      } else {
        state.outfits = state.outfits.filter(o => o.id !== entry.id);
      }
    });

    $('#today-button').addEventListener('click', () => {
      state.cursor = state.calendarView === 'week' ? startOfWeek(new Date()) : new Date();
      renderCalendar();
    });
    $('#prev-period').addEventListener('click', () => movePeriod(-1));
    $('#next-period').addEventListener('click', () => movePeriod(1));

    $$('.view-toggle button').forEach(b => b.addEventListener('click', () => {
      state.calendarView = b.dataset.calendarView;
      $$('.view-toggle button').forEach(x => x.classList.toggle('selected', x === b));
      state.cursor = state.calendarView === 'week'
        ? startOfWeek(state.cursor)
        : new Date(state.cursor.getFullYear(), state.cursor.getMonth(), 1, 12);
      renderCalendar();
    }));

    $('#export-button').addEventListener('click', exportData);
    $('#import-button').addEventListener('click', () => $('#import-file').click());
    $('#import-file').addEventListener('change', e => {
      const f = e.target.files[0];
      if (f) importData(f);
      e.target.value = '';
    });

    $('#edit-profile-btn').addEventListener('click', openProfileDialog);
    $('#topbar-avatar').addEventListener('click', openProfileDialog);

    $('#profile-form').addEventListener('submit', async e => {
      e.preventDefault();
      const prevUser = clone(state.user);
      state.user = {
        name: $('#profile-name-input').value.trim() || prevUser.name || 'Member',
        role: $('#profile-role-input').value.trim() || 'Personal Wardrobe',
        email: $('#profile-email-input').value.trim()
      };
      try {
        await saveProfileSettings();
        $('#profile-dialog').close();
        renderUserProfile();
        toast('User details updated.');
      } catch {
        state.user = prevUser;
      }
    });

    $$('.theme-mode-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const prevMode = state.theme.mode;
        state.theme.mode = btn.dataset.mode;
        applyTheme();
        try {
          await saveProfileSettings();
        } catch {
          state.theme.mode = prevMode;
          applyTheme();
        }
      });
    });

    $$('.theme-accent-dot').forEach(dot => {
      dot.addEventListener('click', async () => {
        const prevAccent = state.theme.accent;
        state.theme.accent = dot.dataset.accent;
        applyTheme();
        try {
          await saveProfileSettings();
        } catch {
          state.theme.accent = prevAccent;
          applyTheme();
        }
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') $('.sidebar').classList.remove('open');
    });
  }

  function applyWorkspaceData(ws, fallbackUser) {
    const clean = cloudStore
      ? cloudStore.sanitizeWorkspacePayload(ws, { user: fallbackUser || DEFAULT_USER, theme: DEFAULT_THEME })
      : ws;
    state.items = Array.isArray(clean.items) ? clean.items : [];
    state.outfits = Array.isArray(clean.outfits) ? clean.outfits : [];
    state.collections = Array.isArray(clean.collections) ? clean.collections : [];
    state.user = {
      ...(fallbackUser || DEFAULT_USER),
      ...(clean.user || {}),
      name: (clean.user?.name || fallbackUser?.name || DEFAULT_USER.name),
      email: (clean.user?.email || fallbackUser?.email || DEFAULT_USER.email)
    };
    state.theme = { ...DEFAULT_THEME, ...(clean.theme || {}) };
    state.studio = buildInitialStudioState(state.theme.styleMode || 'unisex');
  }

  function promptLegacyImport(legacyInfo, accountUser) {
    const dlg = $('#legacy-import-dialog');
    const summaryEl = $('#legacy-import-summary');
    const clearCheckbox = $('#legacy-clear-local');
    const confirmBtn = $('#legacy-import-confirm');
    const skipBtn = $('#legacy-import-skip');
    if (!dlg || !confirmBtn || !skipBtn) return;

    const itemN = legacyInfo.data.items?.length || 0;
    const outfitN = legacyInfo.data.outfits?.length || 0;
    const colN = legacyInfo.data.collections?.length || 0;
    if (summaryEl) {
      summaryEl.textContent = `${itemN} piece${itemN === 1 ? '' : 's'}, ${outfitN} planned outfit${outfitN === 1 ? '' : 's'}, ${colN} collection${colN === 1 ? '' : 's'}`;
    }
    if (clearCheckbox) clearCheckbox.checked = false;

    const setBusy = busy => {
      confirmBtn.disabled = busy;
      skipBtn.disabled = busy;
    };

    confirmBtn.onclick = async () => {
      setBusy(true);
      try {
        const imported = cloudStore.sanitizeWorkspacePayload(
          {
            items: legacyInfo.data.items || [],
            outfits: legacyInfo.data.outfits || [],
            collections: legacyInfo.data.collections || [],
            user: {
              ...(legacyInfo.data.user || {}),
              name: legacyInfo.data.user?.name || accountUser.name,
              email: accountUser.email || legacyInfo.data.user?.email || ''
            },
            theme: legacyInfo.data.theme || DEFAULT_THEME
          },
          { user: accountUser, theme: DEFAULT_THEME }
        );
        await cloudStore.saveWorkspace(auth.getClient(), state.activeUserId, imported, {
          user: accountUser,
          theme: DEFAULT_THEME
        });
        if (clearCheckbox?.checked && legacyInfo.db) {
          try { await cloudStore.clearLegacyIndexedDb(legacyInfo.db); } catch { /* non-fatal */ }
        }
        applyWorkspaceData(imported, accountUser);
        applyTheme();
        renderUserProfile();
        render();
        renderCalendar();
        updateSyncBadge();
        dlg.close();
        toast('Browser wardrobe imported into your cloud account.');
      } catch (err) {
        toast(`Import failed: ${err?.message || 'Could not save to Supabase.'}`, true);
      } finally {
        setBusy(false);
      }
    };

    skipBtn.onclick = async () => {
      setBusy(true);
      try {
        const emptyPayload = {
          items: [],
          outfits: [],
          collections: [],
          user: accountUser,
          theme: { ...DEFAULT_THEME }
        };
        await cloudStore.saveWorkspace(auth.getClient(), state.activeUserId, emptyPayload, {
          user: accountUser,
          theme: DEFAULT_THEME
        });
        dlg.close();
        toast('Started with an empty cloud wardrobe.');
      } catch (err) {
        toast(`Could not initialize cloud wardrobe: ${err?.message || 'Supabase error.'}`, true);
      } finally {
        setBusy(false);
      }
    };

    dlg.showModal();
    window.VestIQAnim?.animateModalOpen(dlg);
  }

  async function handleSupabaseSession(session, isStale) {
    const user = session.user;
    if (state.activeUserId && state.activeUserId !== user.id) {
      resetInMemoryWorkspace();
    } else if (state.storageMode === 'dev-sqlite') {
      resetInMemoryWorkspace();
    }

    const accountUser = {
      name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Member',
      role: 'Personal Wardrobe',
      email: user.email || ''
    };

    try {
      const cloud = await cloudStore.loadWorkspace(auth.getClient(), user.id, {
        user: accountUser,
        theme: DEFAULT_THEME
      });
      if (isStale()) return;

      state.storageMode = 'supabase';
      state.activeUserId = user.id;
      state.activeUserEmail = user.email || '';

      if (cloud.exists) {
        applyWorkspaceData(cloud.workspace, accountUser);
        auth.setLoadErrorActions(false);
        auth.showAuthGate(false);
        updateSyncBadge();
        applyTheme();
        renderUserProfile();
        render();
        renderCalendar();
        switchView('wardrobe');
      } else {
        applyWorkspaceData({ items: [], outfits: [], collections: [], user: accountUser, theme: DEFAULT_THEME }, accountUser);
        auth.setLoadErrorActions(false);
        auth.showAuthGate(false);
        updateSyncBadge();
        applyTheme();
        renderUserProfile();
        render();
        renderCalendar();
        switchView('wardrobe');

        const legacy = await cloudStore.inspectLegacyIndexedDb(openDb, readWorkspace);
        if (!isStale() && legacy.hasData) {
          promptLegacyImport(legacy, accountUser);
        }
      }
    } catch (err) {
      if (isStale()) return;
      state.storageMode = 'unauthenticated';
      state.activeUserId = null;
      state.activeUserEmail = '';
      auth.showAuthGate(true);
      auth.switchPanel('signin', false);
      auth.setBanner('error', `Could not load your cloud wardrobe: ${err?.message || 'Database error.'}`);
      auth.setLoadErrorActions(true);
    }
  }

  async function enterDevSqliteMode() {
    resetInMemoryWorkspace();
    state.storageMode = 'dev-sqlite';
    state.activeUserId = 'local-dev';
    state.activeUserEmail = '';
    try {
      state.db = await openDb();
      const localData = await readWorkspace(state.db);
      applyWorkspaceData(localData, { name: 'Sanjay', role: 'Personal Wardrobe', email: '' });
    } catch {
      // IndexedDB unavailable in dev
    }

    try {
      const res = await fetch('/api/workspace', { cache: 'no-store' });
      if (res.ok) {
        state.backendAvailable = true;
        const remote = await res.json();
        const remoteHasData = (remote.items?.length || 0) > 0 || (remote.outfits?.length || 0) > 0 || (remote.collections?.length || 0) > 0;
        const localHasData = state.items.length > 0 || state.outfits.length > 0 || state.collections.length > 0;
        if (remoteHasData) {
          applyWorkspaceData(remote, { name: 'Sanjay', role: 'Personal Wardrobe', email: '' });
        } else if (localHasData) {
          await syncDevBackendWorkspace();
        }
        await saveIndexedDb();
      }
    } catch {
      // Static local dev without server
    }

    updateSyncBadge();
    applyTheme();
    renderUserProfile();
    render();
    renderCalendar();
  }

  const auth = window.createVestIQAuth
    ? window.createVestIQAuth({
      $, $$,
      onSessionReady: handleSupabaseSession,
      onSignedOut: resetInMemoryWorkspace,
      onDevSqliteMode: enterDevSqliteMode
    })
    : null;

  async function init() {
    bindEvents();
    if (auth) {
      await auth.start();
      return;
    }
    // Fallback only if auth module script failed to load
    $('#auth-gate')?.removeAttribute('hidden');
  }

  init();
})();
