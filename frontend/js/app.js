(() => {
  'use strict';

  const G = window.WardrobeGarments;

  const CATEGORIES = [
    { id: 'dresses', label: 'Dresses', icon: '♙' },
    { id: 'tops', label: 'Tops', icon: '◉' },
    { id: 'bottoms', label: 'Bottoms', icon: '⌑' },
    { id: 'outerwear', label: 'Outerwear', icon: '♧' },
    { id: 'shoes', label: 'Shoes', icon: '◒' },
    { id: 'bags', label: 'Bags', icon: '▱' },
    { id: 'accessories', label: 'Accessories', icon: '✧' }
  ];

  const PATTERN_INK_SWATCHES = ['#ffffff', '#222520', '#f4f1ea', '#2a384e', '#6f856b', '#b86250', '#cfa84d', '#dca7a7'];

  const DB_NAME = 'closet-companion';
  const DB_VERSION = 1;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const newId = () => globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function templatesByCategory(category) {
    return Object.values(G.GARMENT_TEMPLATES).filter(t => t.category === category);
  }

  const DEFAULT_USER = { name: 'Sanjay', role: 'Personal Wardrobe', email: 'sanjay@vestiq.local' };
  const DEFAULT_THEME = { mode: 'linen', accent: 'sage' };

  const state = {
    items: [],
    outfits: [],
    user: { ...DEFAULT_USER },
    theme: { ...DEFAULT_THEME },
    backendAvailable: false,
    db: null,
    filter: 'all',
    search: '',
    sort: 'recent',
    calendarView: 'week',
    cursor: startOfWeek(new Date()),
    selectedDate: null,
    selectedDayOutfitId: null,
    toastTimer: null,
    studio: {
      editingId: null,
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
    }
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

  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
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
      req.onsuccess = () => resolve(req.result || { items: [], outfits: [], user: DEFAULT_USER, theme: DEFAULT_THEME });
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
        user: state.user,
        theme: state.theme
      }, 'data');
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  async function syncBackendWorkspace() {
    try {
      const res = await fetch('/api/workspace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: state.items,
          outfits: state.outfits,
          user: state.user,
          theme: state.theme
        })
      });
      if (res.ok) state.backendAvailable = true;
    } catch {
      // Static mode fallback: IndexedDB stays active
    }
  }

  async function saveWorkspace() {
    await saveIndexedDb();
    await syncBackendWorkspace();
  }

  async function saveProfileSettings() {
    await saveIndexedDb();
    try {
      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: state.user, theme: state.theme })
      });
    } catch {
      // Static mode fallback
    }
  }

  function applyTheme() {
    const mode = state.theme?.mode || 'linen';
    const accent = state.theme?.accent || 'sage';
    document.documentElement.dataset.themeMode = mode;
    document.documentElement.dataset.themeAccent = accent;
    $$('.theme-mode-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    $$('.theme-accent-dot').forEach(dot => dot.classList.toggle('active', dot.dataset.accent === accent));
  }

  function renderUserProfile() {
    const name = (state.user?.name || 'Sanjay').trim() || 'Sanjay';
    const role = (state.user?.role || state.user?.email || 'Personal Wardrobe').trim();
    const initial = name.charAt(0).toUpperCase() || 'S';
    $('#sidebar-user-name').textContent = name;
    $('#sidebar-user-meta').textContent = role;
    $('#sidebar-user-avatar').textContent = initial;
    $('#topbar-avatar').textContent = initial;
  }

  function openProfileDialog() {
    $('#profile-name-input').value = state.user?.name || '';
    $('#profile-role-input').value = state.user?.role || '';
    $('#profile-email-input').value = state.user?.email || '';
    $('#profile-dialog').showModal();
    $('#profile-name-input').focus();
  }

  function persist(message) {
    return saveWorkspace()
      .then(() => {
        render();
        if (message) toast(message);
      })
      .catch(() => toast('Could not save to this browser. Check available storage.'));
  }

  function switchView(name) {
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `${name}-view`));
    $$('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    const labels = {
      wardrobe: 'MY WARDROBE',
      studio: '2D DRESS STUDIO',
      planner: 'OUTFIT PLANNER'
    };
    $('#breadcrumb-current').textContent = labels[name] || 'MY WARDROBE';
    if (name === 'planner') renderCalendar();
    if (name === 'studio') renderStudio();
    $('.sidebar').classList.remove('open');
  }

  function render() {
    renderNavigation();
    renderFilters();
    renderItems();
    renderStats();
    if ($('#planner-view').classList.contains('active')) renderCalendar();
  }

  function renderNavigation() {
    $('#nav-item-count').textContent = state.items.length;
    $('#category-nav').innerHTML = CATEGORIES.map(c =>
      `<button class="cat-link" data-filter="${c.id}"><span class="cat-dot"></span>${c.label}<span class="cat-count">${state.items.filter(i => i.category === c.id).length}</span></button>`
    ).join('');
    $$('.cat-link').forEach(b => b.addEventListener('click', () => {
      switchView('wardrobe');
      setFilter(b.dataset.filter);
    }));
  }

  function renderFilters() {
    const filters = [{ id: 'all', label: 'All pieces' }, ...CATEGORIES];
    $('#filter-row').innerHTML = filters.map(f =>
      `<button class="filter-chip ${state.filter === f.id ? 'active' : ''}" data-filter="${f.id}">${f.label}</button>`
    ).join('');
    $$('.filter-chip').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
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

  function itemCard(item) {
    const primaryHex = itemPrimaryHex(item);
    const tpl = G.GARMENT_TEMPLATES[item.templateType];
    const templateLabel = item.customSketch ? 'Custom 2D' : (tpl?.label || categoryName(item.category));
    const patLabel = G.PATTERN_LABELS[item.pattern || 'solid'] || 'Solid';
    const colorLabel = item.color || G.nearestColorName(primaryHex);

    return `
      <article class="item-card" draggable="true" data-item-id="${safe(item.id)}" aria-label="${safe(item.name)}, ${categoryName(item.category)}">
        <div class="item-art" style="background:${primaryHex}1a" data-edit-item="${safe(item.id)}" title="Click to edit in 2D Studio">
          <span class="item-category-tag">${safe(templateLabel)}</span>
          <div class="item-card-actions">
            <button type="button" class="item-action-btn" data-edit-item="${safe(item.id)}" aria-label="Edit ${safe(item.name)} in 2D">✎ Edit</button>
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
    if (!items.length) {
      const filtered = state.items.length > 0;
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-illustration">${filtered ? '⌕' : '✎'}</div>
          <h3>${filtered ? 'Nothing found just yet.' : 'Design your first dress or piece in 2D.'}</h3>
          <p>${filtered ? 'Try another search or category.' : 'Pick a 2D garment template, choose your colours and patterns, and save it to your wardrobe.'}</p>
          ${filtered ? '' : '<button class="primary-button" id="empty-add"><span>＋</span> Open 2D Dress Studio</button>'}
        </div>
      `;
      $('#empty-add')?.addEventListener('click', () => openStudio());
      return;
    }

    grid.innerHTML = items.map(itemCard).join('');

    $$('.item-card').forEach(card => {
      card.addEventListener('dragstart', e => {
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', card.dataset.itemId);
        e.dataTransfer.effectAllowed = 'copy';
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });

    $$('[data-edit-item]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('[data-delete-item]')) return;
        e.stopPropagation();
        const item = state.items.find(i => i.id === el.dataset.editItem);
        if (item) openStudio(item);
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
    persist('Piece removed from your wardrobe.');
  }

  function renderStats() {
    $('#stat-total').textContent = state.items.length;
    $('#stat-outfits').textContent = state.outfits.length;
    const next = state.outfits
      .filter(o => o.date >= todayKey())
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    $('#stat-next').textContent = next ? dateLabel(next.date, { month: 'short', day: 'numeric' }) : '—';
  }

  /* ================== 2D DRESS & GARMENT STUDIO ================== */

  function openStudio(item = null) {
    const s = state.studio;
    if (item) {
      s.editingId = item.id;
      s.category = item.category || 'dresses';
      s.templateType = G.GARMENT_TEMPLATES[item.templateType] ? item.templateType : (templatesByCategory(s.category)[0]?.id || 'dress');
      s.zones = G.resolveItemZones(item);
      s.activeZone = 'primary';
      s.applyAll = false;
      s.hasCustomEdits = true;
      s.customSketch = item.customSketch || null;
      s.name = item.name || '';
      s.notes = item.notes || '';
    } else {
      const preferredCategory = state.filter !== 'all' ? state.filter : 'dresses';
      const firstTpl = templatesByCategory(preferredCategory)[0]?.id || 'dress';
      s.editingId = null;
      s.category = preferredCategory;
      s.templateType = firstTpl;
      s.zones = G.buildDefaultZones(firstTpl);
      s.activeZone = 'primary';
      s.applyAll = false;
      s.hasCustomEdits = false;
      s.customSketch = null;
      s.name = '';
      s.notes = '';
    }
    s.zoom = 1;
    $('#studio-name').value = s.name;
    $('#studio-notes').value = s.notes;
    $('#apply-all-zones').checked = s.applyAll;
    switchView('studio');
  }

  function getActiveTemplate() {
    return G.GARMENT_TEMPLATES[state.studio.templateType] || G.GARMENT_TEMPLATES.dress;
  }

  function getEditableZoneSpec() {
    const tpl = getActiveTemplate();
    if (!state.studio.zones[state.studio.activeZone]) {
      state.studio.activeZone = tpl.zones[0]?.key || 'primary';
    }
    return state.studio.zones[state.studio.activeZone];
  }

  function selectTemplate(templateId) {
    const tpl = G.GARMENT_TEMPLATES[templateId];
    if (!tpl) return;
    const prevPrimary = clone(state.studio.zones.primary || {});
    const prevZones = state.studio.zones;

    state.studio.category = tpl.category;
    state.studio.templateType = tpl.id;
    state.studio.customSketch = null;

    // Preserve user's customized fabric once they've edited; otherwise showcase template defaults
    const nextZones = G.buildDefaultZones(tpl.id);
    if (state.studio.hasCustomEdits) {
      tpl.zones.forEach(z => {
        if (prevZones[z.key]) {
          nextZones[z.key] = clone(prevZones[z.key]);
        } else if (prevPrimary.color) {
          nextZones[z.key] = clone(prevPrimary);
        }
      });
    }
    state.studio.zones = nextZones;
    if (!tpl.zones.some(z => z.key === state.studio.activeZone)) {
      state.studio.activeZone = tpl.zones[0]?.key || 'primary';
    }
    renderStudio();
  }

  function updateZoneProperty(mutator) {
    state.studio.hasCustomEdits = true;
    const tpl = getActiveTemplate();
    if (state.studio.applyAll || state.studio.customSketch) {
      tpl.zones.forEach(z => {
        if (!state.studio.zones[z.key]) {
          state.studio.zones[z.key] = { color: z.defaultColor, pattern: 'solid', patternConfig: { ...G.DEFAULT_PATTERN_CONFIG } };
        }
        mutator(state.studio.zones[z.key]);
      });
    } else {
      const zone = getEditableZoneSpec();
      mutator(zone);
    }
    renderStudioCanvas();
    renderStudioZonePills();
    renderStudioInspector();
  }

  function renderStudio() {
    const s = state.studio;
    const isEditing = Boolean(s.editingId);
    $('#studio-eyebrow').textContent = isEditing ? 'EDITING WARDROBE PIECE' : '2D GARMENT DESIGNER';
    $('#studio-title').innerHTML = `${isEditing ? 'Edit in 2D' : '2D Dress Studio'}<span class="heading-period">.</span>`;
    $('#studio-save-btn').textContent = isEditing ? 'Save changes' : 'Save to wardrobe';
    $('#studio-top-save .btn-label').textContent = isEditing ? 'Save changes' : 'Save to wardrobe';
    $('#studio-save-new-btn').hidden = !isEditing;
    $('#custom-sketch-bar').hidden = !s.customSketch;

    renderStudioCategories();
    renderStudioTemplateGallery();
    renderStudioCanvas();
    renderStudioZonePills();
    renderStudioInspector();
  }

  function renderStudioCategories() {
    $('#studio-cat-tabs').innerHTML = CATEGORIES.map(c => {
      const count = templatesByCategory(c.id).length;
      return `<button type="button" class="studio-cat-tab ${state.studio.category === c.id ? 'active' : ''}" data-studio-cat="${c.id}">${c.label} (${count})</button>`;
    }).join('');
    $$('[data-studio-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.studioCat;
        state.studio.category = cat;
        const first = templatesByCategory(cat)[0];
        if (first && G.GARMENT_TEMPLATES[state.studio.templateType]?.category !== cat) {
          selectTemplate(first.id);
        } else {
          renderStudioCategories();
          renderStudioTemplateGallery();
        }
      });
    });
  }

  function renderStudioTemplateGallery() {
    const list = templatesByCategory(state.studio.category);
    $('#template-gallery').innerHTML = list.map(t => {
      const thumbItem = { templateType: t.id, zones: G.buildDefaultZones(t.id) };
      const selected = !state.studio.customSketch && state.studio.templateType === t.id;
      return `
        <button type="button" class="template-tile ${selected ? 'selected' : ''}" data-template-id="${t.id}">
          <div class="template-tile-thumb">${G.renderGarmentSvg(thumbItem)}</div>
          <span>${safe(t.label)}</span>
        </button>
      `;
    }).join('');

    $$('[data-template-id]').forEach(btn => {
      btn.addEventListener('click', () => selectTemplate(btn.dataset.templateId));
    });
  }

  function renderStudioCanvas() {
    const s = state.studio;
    const tpl = getActiveTemplate();
    $('#stage-template-name').textContent = s.customSketch ? 'Custom 2D Sketch' : tpl.label;
    $('#stage-zone-hint').textContent = s.customSketch
      ? 'Choose any colour and pattern to fill your 2D sketch'
      : 'Click directly on any part of the garment to edit it';

    const wrap = $('#studio-canvas-wrap');
    wrap.classList.toggle('show-grid', s.showGrid);
    $('#toggle-grid-btn').classList.toggle('active', s.showGrid);

    const canvas = $('#studio-canvas');
    canvas.style.transform = `scale(${s.zoom})`;
    $('#zoom-level').textContent = `${Math.round(s.zoom * 100)}%`;

    canvas.innerHTML = G.renderGarmentSvg(
      {
        templateType: s.templateType,
        zones: s.zones,
        customSketch: s.customSketch
      },
      { interactive: true, activeZone: s.activeZone }
    );

    $$('.garment-zone', canvas).forEach(el => {
      el.classList.toggle('is-active', !s.applyAll && el.dataset.zone === s.activeZone);
      el.addEventListener('click', () => {
        state.studio.activeZone = el.dataset.zone;
        state.studio.applyAll = false;
        $('#apply-all-zones').checked = false;
        renderStudioCanvas();
        renderStudioZonePills();
        renderStudioInspector();
      });
    });
  }

  function renderStudioZonePills() {
    const tpl = getActiveTemplate();
    const s = state.studio;
    if (s.customSketch) {
      const hex = s.zones.primary?.color || '#6f856b';
      $('#zone-pills').innerHTML = `
        <button type="button" class="zone-pill active" data-zone-pill="primary">
          <span class="zone-pill-dot" style="background:${hex}"></span>Whole Sketch
        </button>
      `;
      return;
    }

    $('#zone-pills').innerHTML = tpl.zones.map(z => {
      const hex = s.zones[z.key]?.color || z.defaultColor;
      const isActive = s.applyAll || s.activeZone === z.key;
      return `
        <button type="button" class="zone-pill ${isActive ? 'active' : ''}" data-zone-pill="${z.key}">
          <span class="zone-pill-dot" style="background:${hex}"></span>${safe(z.label)}
        </button>
      `;
    }).join('');

    $$('[data-zone-pill]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.studio.activeZone = btn.dataset.zonePill;
        state.studio.applyAll = false;
        $('#apply-all-zones').checked = false;
        renderStudioCanvas();
        renderStudioZonePills();
        renderStudioInspector();
      });
    });
  }

  function renderStudioInspector() {
    const tpl = getActiveTemplate();
    const zoneDef = tpl.zones.find(z => z.key === state.studio.activeZone) || tpl.zones[0];
    const zone = getEditableZoneSpec();
    const hex = G.normalizeColorHex(zone.color);
    const pat = zone.pattern || 'solid';
    const cfg = { ...G.DEFAULT_PATTERN_CONFIG, ...(zone.patternConfig || {}) };

    $('#active-zone-banner').innerHTML = state.studio.applyAll || state.studio.customSketch
      ? 'Editing: <b>Whole Garment</b>'
      : `Editing: <b>${safe(zoneDef?.label || 'Main Fabric')}</b>`;

    $('#studio-color-hex').textContent = hex.toUpperCase();
    const colorPicker = $('#studio-color-picker');
    if (document.activeElement !== colorPicker) colorPicker.value = hex;

    $('#studio-palette').innerHTML = G.PALETTE.map(p =>
      `<button type="button" class="swatch-btn ${p.hex.toLowerCase() === hex ? 'selected' : ''}" data-palette-hex="${p.hex}" style="--swatch:${p.hex}" title="${safe(p.name)}" aria-label="${safe(p.name)}"></button>`
    ).join('');

    $$('[data-palette-hex]').forEach(btn => {
      btn.addEventListener('click', () => {
        const picked = btn.dataset.paletteHex;
        updateZoneProperty(z => { z.color = picked; });
      });
    });

    $('#studio-pattern-label').textContent = G.PATTERN_LABELS[pat] || 'Solid';
    $('#studio-patterns').innerHTML = G.PATTERNS.map((p, idx) => {
      const chipHex = hex;
      const chipInk = G.normalizeColorHex(cfg.color, '#ffffff');
      const chipSvg = buildPatternThumbSvg(p.id, chipHex, chipInk, idx);
      return `
        <button type="button" class="pattern-tile ${pat === p.id ? 'selected' : ''}" data-pattern-id="${p.id}">
          <span class="pattern-chip-preview">${chipSvg}</span>
          <span>${safe(p.label)}</span>
        </button>
      `;
    }).join('');

    $$('[data-pattern-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextPat = btn.dataset.patternId;
        updateZoneProperty(z => { z.pattern = nextPat; });
      });
    });

    const showTweaks = pat !== 'solid';
    $('#pattern-tweaks-block').hidden = !showTweaks;
    if (showTweaks) {
      const inkHex = G.normalizeColorHex(cfg.color, '#ffffff');
      const patColorInput = $('#studio-pattern-color');
      if (document.activeElement !== patColorInput) patColorInput.value = inkHex;
      $('#pattern-ink-swatches').innerHTML = PATTERN_INK_SWATCHES.map(c =>
        `<button type="button" class="ink-swatch ${c.toLowerCase() === inkHex ? 'selected' : ''}" data-ink-hex="${c}" style="--swatch:${c}" aria-label="Pattern colour ${c}"></button>`
      ).join('');
      $$('[data-ink-hex]').forEach(btn => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.inkHex;
          updateZoneProperty(z => {
            z.patternConfig = { ...G.DEFAULT_PATTERN_CONFIG, ...z.patternConfig, color: picked };
          });
        });
      });

      const scaleEl = $('#studio-pattern-scale');
      const angleEl = $('#studio-pattern-angle');
      const opacityEl = $('#studio-pattern-opacity');
      if (document.activeElement !== scaleEl) scaleEl.value = cfg.scale;
      $('#val-scale').textContent = `${Number(cfg.scale).toFixed(1)}×`;
      if (document.activeElement !== angleEl) angleEl.value = cfg.angle;
      $('#val-angle').textContent = `${cfg.angle}°`;
      if (document.activeElement !== opacityEl) opacityEl.value = cfg.opacity;
      $('#val-opacity').textContent = `${Math.round(cfg.opacity * 100)}%`;
    }
  }

  function buildPatternThumbSvg(patId, base, ink, idx) {
    if (patId === 'solid') {
      return `<svg viewBox="0 0 38 22"><rect width="38" height="22" fill="${base}"/></svg>`;
    }
    const uid = `thumb-${idx}`;
    const built = (() => {
      if (patId === 'tiedye') {
        return `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${base}"/><stop offset="50%" stop-color="${ink}" stop-opacity="0.75"/><stop offset="100%" stop-color="${base}"/></linearGradient></defs><rect width="38" height="22" fill="url(#${uid})"/>`;
      }
      let patShape = '';
      if (patId === 'stripes') patShape = `<rect y="0" width="12" height="4" fill="${ink}" fill-opacity="0.75"/>`;
      else if (patId === 'vstripes') patShape = `<rect x="0" width="4" height="12" fill="${ink}" fill-opacity="0.75"/>`;
      else if (patId === 'pinstripe') patShape = `<rect x="0" width="1.5" height="12" fill="${ink}" fill-opacity="0.8"/>`;
      else if (patId === 'checks') patShape = `<rect width="12" height="6" fill="${ink}" fill-opacity="0.45"/><rect width="6" height="12" fill="${ink}" fill-opacity="0.45"/>`;
      else if (patId === 'plaid') patShape = `<rect y="2" width="14" height="3" fill="${ink}" fill-opacity="0.55"/><rect x="2" width="3" height="14" fill="${ink}" fill-opacity="0.55"/>`;
      else if (patId === 'dots') patShape = `<circle cx="4" cy="4" r="2" fill="${ink}" fill-opacity="0.8"/><circle cx="10" cy="10" r="2" fill="${ink}" fill-opacity="0.8"/>`;
      else if (patId === 'floral') patShape = `<circle cx="6" cy="4" r="1.7" fill="${ink}"/><circle cx="8" cy="6" r="1.7" fill="${ink}"/><circle cx="6" cy="8" r="1.7" fill="${ink}"/><circle cx="4" cy="6" r="1.7" fill="${ink}"/>`;
      else if (patId === 'houndstooth') patShape = `<path d="M0 0h6v3l3-3h3v6l-3 3v3H6V9l-3 3H0V6l3-3H0z" fill="${ink}" fill-opacity="0.72"/>`;
      else if (patId === 'chevron') patShape = `<path d="M0 9 L6 3 L12 9" fill="none" stroke="${ink}" stroke-width="2.5"/>`;
      else if (patId === 'ribbed') patShape = `<rect width="1.8" height="12" fill="${ink}" fill-opacity="0.45"/>`;

      const size = patId === 'ribbed' ? 5 : 12;
      return `<defs><pattern id="${uid}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" fill="${base}"/>${patShape}</pattern></defs><rect width="38" height="22" fill="url(#${uid})"/>`;
    })();
    return `<svg viewBox="0 0 38 22">${built}</svg>`;
  }

  function saveStudioPiece(asCopy = false) {
    const s = state.studio;
    const nameInput = $('#studio-name');
    const rawName = nameInput.value.trim();
    const tpl = getActiveTemplate();
    const finalName = rawName || (s.customSketch ? 'Custom 2D piece' : tpl.label);

    const primaryZone = s.zones.primary || {
      color: tpl.zones[0]?.defaultColor || '#6f856b',
      pattern: 'solid',
      patternConfig: { ...G.DEFAULT_PATTERN_CONFIG }
    };

    const existing = (!asCopy && s.editingId) ? state.items.find(i => i.id === s.editingId) : null;
    const item = {
      id: existing ? existing.id : newId(),
      name: finalName,
      category: s.category,
      templateType: s.templateType,
      color: G.nearestColorName(primaryZone.color),
      colorHex: G.normalizeColorHex(primaryZone.color),
      pattern: primaryZone.pattern || 'solid',
      patternConfig: clone(primaryZone.patternConfig || G.DEFAULT_PATTERN_CONFIG),
      zones: clone(s.zones),
      customSketch: s.customSketch || null,
      notes: $('#studio-notes').value.trim(),
      createdAt: existing?.createdAt || Date.now(),
      updatedAt: Date.now()
    };

    if (existing) {
      state.items = state.items.map(i => (i.id === existing.id ? item : i));
    } else {
      state.items.push(item);
    }

    state.filter = 'all';
    persist(existing ? 'Your 2D design changes are saved.' : 'Piece saved to your wardrobe.')
      .then(() => switchView('wardrobe'));
  }

  /* ================== OUTFIT PLANNER ================== */

  function openOutfitDialog(date = todayKey(), itemIds = []) {
    $('#outfit-date').value = date;
    $('#outfit-name').value = '';
    const picked = new Set(itemIds);
    const picker = $('#outfit-picker');

    if (!state.items.length) {
      picker.innerHTML = '<div class="picker-item"><span class="picker-meta"><b>Your wardrobe is waiting for its first pieces.</b><small>Design pieces in 2D before planning an outfit.</small></span></div>';
    } else {
      picker.innerHTML = state.items
        .slice()
        .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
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
    updatePickedCount();
    $$('#outfit-picker input').forEach(input => input.addEventListener('change', updatePickedCount));
    $('#outfit-dialog').showModal();
  }

  function updatePickedCount() {
    const pickedIds = $$('#outfit-picker input:checked').map(i => i.value);
    const pickedItems = pickedIds.map(id => state.items.find(i => i.id === id)).filter(Boolean);
    $('#picked-count').textContent = `${pickedItems.length} selected`;
    $('#outfit-dummy-preview').innerHTML = G.renderDummyOutfitSvg(pickedItems);
    $('#outfit-dummy-caption').textContent = pickedItems.length
      ? `Wearing: ${pickedItems.map(i => i.name).join(' · ')}`
      : 'Select pieces on the left to dress the 2D dummy.';
  }

  function openDayDialog(date, preferredOutfitId = null) {
    state.selectedDate = date;
    state.selectedDayOutfitId = preferredOutfitId;
    $('#day-dialog-title').textContent = dateLabel(date);
    renderDayOutfits();
    $('#day-dialog').showModal();
  }

  function renderDayOutfits() {
    const outfits = state.outfits.filter(o => o.date === state.selectedDate);
    let activeOutfit = outfits.find(o => o.id === state.selectedDayOutfitId) || outfits[0] || null;
    state.selectedDayOutfitId = activeOutfit?.id || null;

    const activePieces = activeOutfit
      ? activeOutfit.itemIds.map(id => state.items.find(i => i.id === id)).filter(Boolean)
      : [];

    $('#day-dummy-preview').innerHTML = G.renderDummyOutfitSvg(activePieces);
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
                  ${isActive ? '<span class="on-dummy-badge">On 2D dummy</span>' : ''}
                </div>
                <button type="button" class="remove-outfit" data-remove-outfit="${safe(o.id)}">Remove</button>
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
      : '<div class="empty-state" style="padding:28px 12px"><div class="empty-illustration">◷</div><h3>No outfit planned yet</h3><p>Pick a look for this day and see the 2D dummy wear it.</p></div>';

    $$('[data-select-outfit]').forEach(row => row.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      state.selectedDayOutfitId = row.dataset.selectOutfit;
      renderDayOutfits();
    }));

    $$('[data-remove-piece]').forEach(btn => btn.addEventListener('click', e => {
      e.stopPropagation();
      const oid = btn.dataset.outfitId;
      const pid = btn.dataset.removePiece;
      state.outfits = state.outfits.map(o =>
        o.id === oid ? { ...o, itemIds: o.itemIds.filter(id => id !== pid) } : o
      );
      persist('Piece removed from look.');
      renderDayOutfits();
    }));

    $$('[data-remove-outfit]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      state.outfits = state.outfits.filter(o => o.id !== b.dataset.removeOutfit);
      persist('Outfit removed.');
      renderDayOutfits();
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
        openDayDialog(cell.dataset.date, card?.dataset.outfitId || null);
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
    const hintText = outfits.length ? '👁 tap to view on 2D dummy' : '＋ plan a look';
    return `<div class="day-cell ${today ? 'today' : ''} ${otherMonth ? 'other-month' : ''}" data-date="${date}"><div class="day-number">${d.getDate()}</div>${cards}<div class="day-add-hint">${hintText}</div></div>`;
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
      version: 2,
      exportedAt: new Date().toISOString(),
      items: state.items,
      outfits: state.outfits,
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
      state.items = data.items.map(i => ({ ...i, createdAt: Number(i.createdAt) || Date.now() }));
      const validIds = new Set(state.items.map(i => i.id));
      state.outfits = data.outfits.map(o => ({ ...o, itemIds: o.itemIds.filter(id => validIds.has(id)) }));
      if (data.user && typeof data.user === 'object') state.user = { ...DEFAULT_USER, ...data.user };
      if (data.theme && typeof data.theme === 'object') state.theme = { ...DEFAULT_THEME, ...data.theme };
      await saveWorkspace();
      applyTheme();
      renderUserProfile();
      render();
      renderCalendar();
      toast('Your VestIQ wardrobe has been restored.');
    } catch (err) {
      toast(err.message || 'Could not read that backup file.');
    }
  }

  /* ================== EVENTS ================== */

  function bindEvents() {
    $$('.nav-link').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.view === 'studio' && !$('#studio-view').classList.contains('active')) {
        openStudio();
      } else {
        switchView(b.dataset.view);
      }
    }));

    $('#mobile-menu').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
    $('#add-item-button').addEventListener('click', () => openStudio());
    $('#studio-cancel-btn').addEventListener('click', () => switchView('wardrobe'));
    $('#studio-top-save').addEventListener('click', () => $('#studio-form').requestSubmit());

    $('#studio-form').addEventListener('submit', e => {
      e.preventDefault();
      saveStudioPiece(false);
    });
    $('#studio-save-new-btn').addEventListener('click', () => {
      if (!$('#studio-name').value.trim()) {
        $('#studio-name').focus();
        toast('Give your copied piece a name first.');
        return;
      }
      saveStudioPiece(true);
    });

    $('#studio-color-picker').addEventListener('input', e => {
      const hex = e.target.value;
      updateZoneProperty(z => { z.color = hex; });
    });

    $('#studio-pattern-color').addEventListener('input', e => {
      const hex = e.target.value;
      updateZoneProperty(z => {
        z.patternConfig = { ...G.DEFAULT_PATTERN_CONFIG, ...z.patternConfig, color: hex };
      });
    });

    $('#studio-pattern-scale').addEventListener('input', e => {
      const scale = Number(e.target.value);
      updateZoneProperty(z => {
        z.patternConfig = { ...G.DEFAULT_PATTERN_CONFIG, ...z.patternConfig, scale };
      });
    });

    $('#studio-pattern-angle').addEventListener('input', e => {
      const angle = Number(e.target.value);
      updateZoneProperty(z => {
        z.patternConfig = { ...G.DEFAULT_PATTERN_CONFIG, ...z.patternConfig, angle };
      });
    });

    $('#studio-pattern-opacity').addEventListener('input', e => {
      const opacity = Number(e.target.value);
      updateZoneProperty(z => {
        z.patternConfig = { ...G.DEFAULT_PATTERN_CONFIG, ...z.patternConfig, opacity };
      });
    });

    $('#apply-all-zones').addEventListener('change', e => {
      state.studio.applyAll = e.target.checked;
      renderStudioCanvas();
      renderStudioZonePills();
      renderStudioInspector();
    });

    $('#toggle-grid-btn').addEventListener('click', () => {
      state.studio.showGrid = !state.studio.showGrid;
      renderStudioCanvas();
    });

    $('#zoom-in-btn').addEventListener('click', () => {
      state.studio.zoom = Math.min(1.5, Number((state.studio.zoom + 0.15).toFixed(2)));
      renderStudioCanvas();
    });

    $('#zoom-out-btn').addEventListener('click', () => {
      state.studio.zoom = Math.max(0.7, Number((state.studio.zoom - 0.15).toFixed(2)));
      renderStudioCanvas();
    });

    $('#studio-reset-btn').addEventListener('click', () => {
      state.studio.zones = G.buildDefaultZones(state.studio.templateType);
      state.studio.customSketch = null;
      state.studio.hasCustomEdits = false;
      state.studio.zoom = 1;
      renderStudio();
      toast('Garment colours and patterns reset.');
    });

    $('#upload-sketch-btn').addEventListener('click', () => $('#sketch-file-input').click());
    $('#sketch-file-input').addEventListener('change', async e => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const dataUrl = await G.processUploadedSketch(file);
        state.studio.customSketch = dataUrl;
        state.studio.activeZone = 'primary';
        renderStudio();
        toast('2D sketch loaded! Pick a colour and pattern to fill it.');
      } catch (err) {
        toast(err.message || 'Could not process that sketch image.');
      }
    });

    $('#clear-sketch-btn').addEventListener('click', () => {
      state.studio.customSketch = null;
      renderStudio();
    });

    $$('[data-close]').forEach(b => b.addEventListener('click', () => $('#' + b.dataset.close).close()));

    $('#search-input').addEventListener('input', e => { state.search = e.target.value; renderItems(); });
    $('#sort-select').addEventListener('change', e => { state.sort = e.target.value; renderItems(); });
    $('#planner-add-outfit').addEventListener('click', () => openOutfitDialog());
    $('#day-add-outfit').addEventListener('click', () => {
      const date = state.selectedDate;
      $('#day-dialog').close();
      openOutfitDialog(date);
    });

    $('#outfit-form').addEventListener('submit', e => {
      e.preventDefault();
      if (!state.items.length) { toast('Add a few pieces to your wardrobe first.'); return; }
      const ids = $$('#outfit-picker input:checked').map(i => i.value);
      if (!ids.length) { toast('Choose at least one piece for this outfit.'); return; }
      const date = $('#outfit-date').value;
      if (!date) { toast('Choose a date for your outfit.'); return; }
      state.outfits.push({ id: newId(), name: $('#outfit-name').value.trim(), date, itemIds: ids });
      $('#outfit-dialog').close();
      state.cursor = state.calendarView === 'week' ? startOfWeek(fromKey(date)) : fromKey(date);
      persist('Your outfit is on the calendar.');
      switchView('planner');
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
      state.user = {
        name: $('#profile-name-input').value.trim() || 'Sanjay',
        role: $('#profile-role-input').value.trim() || 'Personal Wardrobe',
        email: $('#profile-email-input').value.trim()
      };
      $('#profile-dialog').close();
      renderUserProfile();
      await saveProfileSettings();
      toast('User details updated.');
    });

    $$('.theme-mode-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        state.theme.mode = btn.dataset.mode;
        applyTheme();
        await saveProfileSettings();
      });
    });

    $$('.theme-accent-dot').forEach(dot => {
      dot.addEventListener('click', async () => {
        state.theme.accent = dot.dataset.accent;
        applyTheme();
        await saveProfileSettings();
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') $('.sidebar').classList.remove('open');
    });
  }

  async function init() {
    bindEvents();
    try {
      state.db = await openDb();
      const localData = await readWorkspace(state.db);
      state.items = Array.isArray(localData.items) ? localData.items : [];
      state.outfits = Array.isArray(localData.outfits) ? localData.outfits : [];
      if (localData.user) state.user = { ...DEFAULT_USER, ...localData.user };
      if (localData.theme) state.theme = { ...DEFAULT_THEME, ...localData.theme };
    } catch {
      toast('Local browser storage is unavailable.');
    }

    // Sync with VestIQ Python backend when available
    try {
      const res = await fetch('/api/workspace', { cache: 'no-store' });
      if (res.ok) {
        state.backendAvailable = true;
        const remote = await res.json();
        const remoteHasData = (remote.items?.length || 0) > 0 || (remote.outfits?.length || 0) > 0;
        const localHasData = state.items.length > 0 || state.outfits.length > 0;

        if (remoteHasData) {
          state.items = remote.items || [];
          state.outfits = remote.outfits || [];
        } else if (localHasData) {
          await syncBackendWorkspace();
        }
        if (remote.user) state.user = { ...DEFAULT_USER, ...remote.user };
        if (remote.theme) state.theme = { ...DEFAULT_THEME, ...remote.theme };
        await saveIndexedDb();
      }
    } catch {
      // Running statically without backend server
    }

    applyTheme();
    renderUserProfile();
    render();
    renderCalendar();
  }

  init();
})();
