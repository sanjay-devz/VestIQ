(() => {
  'use strict';

  const PATTERN_INK_SWATCHES = ['#ffffff', '#222520', '#f4f1ea', '#2a384e', '#6f856b', '#b86250', '#cfa84d', '#dca7a7'];

  window.createVestIQStudio = function createVestIQStudio(ctx) {
    const {
      G, CATEGORIES, state, $, $$, safe, clone, toast,
      switchView, persist, newId
    } = ctx;

    function templatesForStudio(category, styleMode = state.studio.styleMode) {
      return Object.values(G.GARMENT_TEMPLATES).filter(t => {
        if (t.category !== category) return false;
        if (styleMode === 'unisex') return true;
        const tplStyle = G.getTemplateStyle(t.id);
        return tplStyle === styleMode || tplStyle === 'unisex';
      });
    }

    function visibleCategories(styleMode = state.studio.styleMode) {
      return CATEGORIES.filter(c => templatesForStudio(c.id, styleMode).length > 0);
    }

    function openStudio(item = null) {
      const s = state.studio;
      if (item) {
        s.editingId = item.id;
        s.category = item.category || 'dresses';
        const itemStyle = G.getTemplateStyle(item.templateType);
        if (s.styleMode !== 'unisex' && itemStyle !== 'unisex' && itemStyle !== s.styleMode) {
          s.styleMode = 'unisex';
        }
        const avail = templatesForStudio(s.category);
        s.templateType = G.GARMENT_TEMPLATES[item.templateType] ? item.templateType : (avail[0]?.id || 'dress');
        s.zones = G.resolveItemZones(item);
        s.activeZone = 'primary';
        s.applyAll = false;
        s.hasCustomEdits = true;
        s.customSketch = item.customSketch || null;
        s.name = item.name || '';
        s.notes = item.notes || '';
      } else {
        const cats = visibleCategories();
        const preferredCategory = (state.filter !== 'all' && templatesForStudio(state.filter).length)
          ? state.filter
          : (cats[0]?.id || 'tops');
        const firstTpl = templatesForStudio(preferredCategory)[0]?.id || 'tshirt';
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

    function setStyleMode(mode) {
      if (!['male', 'female', 'unisex'].includes(mode)) return;
      state.studio.styleMode = mode;
      if (mode === 'male') state.theme.dummyFace = 'boy';
      else if (mode === 'female') state.theme.dummyFace = 'girl';
      ctx.saveProfileSettings();

      // Keep category & template valid for the selected design space
      const cats = visibleCategories(mode);
      const currentVisible = templatesForStudio(state.studio.category, mode);
      if (!currentVisible.length || !currentVisible.some(t => t.id === state.studio.templateType)) {
        const nextCat = currentVisible.length ? state.studio.category : (cats[0]?.id || 'tops');
        const nextTpl = templatesForStudio(nextCat, mode)[0];
        if (nextTpl) {
          selectTemplate(nextTpl.id);
          return;
        }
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
      renderStudioCanvas(true);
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

      $$('#studio-style-toggle [data-style-mode]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.styleMode === s.styleMode);
      });

      renderStudioCategories();
      renderStudioTemplateGallery();
      renderStudioCanvas(false);
      renderStudioZonePills();
      renderStudioInspector();
    }

    function renderStudioCategories() {
      const cats = visibleCategories();
      $('#studio-cat-tabs').innerHTML = cats.map(c => {
        const count = templatesForStudio(c.id).length;
        return `<button type="button" class="studio-cat-tab ${state.studio.category === c.id ? 'active' : ''}" data-studio-cat="${c.id}">${c.label} (${count})</button>`;
      }).join('');

      $$('[data-studio-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cat = btn.dataset.studioCat;
          state.studio.category = cat;
          const first = templatesForStudio(cat)[0];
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
      const list = templatesForStudio(state.studio.category);
      $('#template-gallery').innerHTML = list.map((t, idx) => {
        const thumbItem = { templateType: t.id, zones: G.buildDefaultZones(t.id) };
        const selected = !state.studio.customSketch && state.studio.templateType === t.id;
        return `
          <button type="button" class="template-tile ${selected ? 'selected' : ''}" data-template-id="${t.id}" style="--stagger:${Math.min(idx, 10)}">
            <div class="template-tile-thumb">${G.renderGarmentSvg(thumbItem)}</div>
            <span>${safe(t.label)}</span>
          </button>
        `;
      }).join('');

      $$('[data-template-id]').forEach(btn => {
        btn.addEventListener('click', () => selectTemplate(btn.dataset.templateId));
      });
      window.VestIQAnim?.animateCardsStagger($('#template-gallery'), '.template-tile');
    }

    function renderStudioCanvas(animateChange = false) {
      const s = state.studio;
      const tpl = getActiveTemplate();
      const is3D = s.renderMode === '3d';
      $('#stage-template-name').textContent = s.customSketch ? 'Custom 2D Sketch' : tpl.label;
      $('#stage-zone-hint').textContent = is3D
        ? 'Drag to rotate in 3D · Use Spin for 360° turntable · Switch to 2D to click parts'
        : (s.customSketch
          ? 'Choose any colour and pattern to fill your 2D sketch'
          : 'Click directly on any part of the garment to edit it');

      $$('#studio-render-mode [data-render-mode]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.renderMode === (is3D ? '3d' : '2d'));
      });

      const wrap = $('#studio-canvas-wrap');
      wrap.classList.toggle('show-grid', s.showGrid && !is3D);
      wrap.classList.toggle('is-3d-mode', is3D);
      $('#toggle-grid-btn').classList.toggle('active', s.showGrid);

      const canvas = $('#studio-canvas');
      canvas.style.transform = `scale(${s.zoom})`;
      $('#zoom-level').textContent = `${Math.round(s.zoom * 100)}%`;

      const svgMarkup = G.renderGarmentSvg(
        {
          templateType: s.templateType,
          zones: s.zones,
          customSketch: s.customSketch
        },
        { interactive: !is3D, activeZone: s.activeZone }
      );

      if (is3D && window.VestIQ3D) {
        window.VestIQ3D.mount3DStage(canvas, svgMarkup, { isDummy: false });
      } else {
        if (typeof canvas._vestiq3dCleanup === 'function') {
          canvas._vestiq3dCleanup();
          canvas._vestiq3dCleanup = null;
        }
        canvas.innerHTML = svgMarkup;
        if (animateChange) {
          window.VestIQAnim?.animateStudioPulse(canvas);
          canvas.classList.remove('pulse-pop');
          void canvas.offsetWidth;
          canvas.classList.add('pulse-pop');
        }
        $$('.garment-zone', canvas).forEach(el => {
          el.classList.toggle('is-active', !s.applyAll && el.dataset.zone === s.activeZone);
          el.addEventListener('click', () => {
            state.studio.activeZone = el.dataset.zone;
            state.studio.applyAll = false;
            $('#apply-all-zones').checked = false;
            renderStudioCanvas(false);
            renderStudioZonePills();
            renderStudioInspector();
          });
        });
      }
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
          renderStudioCanvas(false);
          renderStudioZonePills();
          renderStudioInspector();
        });
      });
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
        const chipInk = G.normalizeColorHex(cfg.color, '#ffffff');
        const chipSvg = buildPatternThumbSvg(p.id, hex, chipInk, idx);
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

    function saveStudioPiece(asCopy = false) {
      const s = state.studio;
      const rawName = $('#studio-name').value.trim();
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

      const prevItems = clone(state.items);
      if (existing) {
        state.items = state.items.map(i => (i.id === existing.id ? item : i));
      } else {
        state.items.push(item);
      }

      state.filter = 'all';
      persist(existing ? 'Your 2D design changes are saved.' : 'Piece saved to your wardrobe.')
        .then(ok => {
          if (ok) {
            switchView('wardrobe');
          } else {
            state.items = prevItems;
          }
        });
    }

    function bindStudioEvents() {
      $('#add-item-button').addEventListener('click', () => openStudio());
      $('#studio-cancel-btn').addEventListener('click', () => switchView('wardrobe'));
      $('#studio-top-save').addEventListener('click', () => $('#studio-form').requestSubmit());

      $$('#studio-style-toggle [data-style-mode]').forEach(btn => {
        btn.addEventListener('click', () => setStyleMode(btn.dataset.styleMode));
      });

      $$('#studio-render-mode [data-render-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.studio.renderMode = btn.dataset.renderMode === '3d' ? '3d' : '2d';
          renderStudioCanvas(false);
        });
      });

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
        renderStudioCanvas(false);
        renderStudioZonePills();
        renderStudioInspector();
      });

      $('#toggle-grid-btn').addEventListener('click', () => {
        state.studio.showGrid = !state.studio.showGrid;
        renderStudioCanvas(false);
      });
      $('#zoom-in-btn').addEventListener('click', () => {
        state.studio.zoom = Math.min(1.5, Number((state.studio.zoom + 0.15).toFixed(2)));
        renderStudioCanvas(false);
      });
      $('#zoom-out-btn').addEventListener('click', () => {
        state.studio.zoom = Math.max(0.7, Number((state.studio.zoom - 0.15).toFixed(2)));
        renderStudioCanvas(false);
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
          state.studio.hasCustomEdits = true;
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
    }

    return {
      openStudio,
      renderStudio,
      bindStudioEvents
    };
  };
})();
