(() => {
  'use strict';

  const OCCASIONS = ['All', 'Office', 'College', 'Casual', 'Formal'];

  window.createVestIQCollections = function createVestIQCollections(ctx) {
    const {
      G, state, $, $$, safe, toast,
      persist, switchView, newId, todayKey, dateLabel, startOfWeek, fromKey
    } = ctx;

    function getCollectionPieces(col) {
      return (col.itemIds || [])
        .map(id => state.items.find(i => i.id === id))
        .filter(Boolean);
    }

    function saveMatch(name, itemIds, occasion = 'Casual') {
      const cleanIds = [...new Set((itemIds || []).filter(Boolean))];
      if (!cleanIds.length) {
        toast('Select at least one piece to save as a collection match.');
        return null;
      }
      const cleanName = (name || '').trim() || 'Favourite Look';
      const duplicate = state.collections.find(c =>
        c.name.toLowerCase() === cleanName.toLowerCase() &&
        JSON.stringify(c.itemIds) === JSON.stringify(cleanIds)
      );
      if (duplicate) {
        toast(`“${cleanName}” is already in your Collections.`);
        return duplicate;
      }

      const entry = {
        id: newId(),
        name: cleanName,
        occasion,
        itemIds: cleanIds,
        createdAt: Date.now()
      };
      state.collections.unshift(entry);
      const savePromise = persist(`★ Saved “${cleanName}” to Collections!`).then(ok => {
        if (!ok) {
          state.collections = state.collections.filter(c => c.id !== entry.id);
          renderCollections();
        }
        return ok;
      });
      entry._savePromise = savePromise;
      return entry;
    }

    function openReuseDialog(collectionId) {
      const col = state.collections.find(c => c.id === collectionId);
      if (!col) return;
      state.reusingCollectionId = col.id;
      $('#reuse-collection-title').textContent = col.name;
      $('#reuse-collection-date').value = todayKey();
      $('#reuse-collection-name').value = col.name;
      const pieces = getCollectionPieces(col);
      $('#reuse-collection-preview').innerHTML = G.renderDummyOutfitSvg(pieces, {
        face: ctx.getDummyFace()
      });
      const dlg = $('#reuse-collection-dialog');
      dlg.showModal();
      window.VestIQAnim?.animateModalOpen(dlg);
    }

    function renderCollections() {
      const countEl = $('#nav-collection-count');
      if (countEl) countEl.textContent = state.collections.length;

      const filterBar = $('#collections-filter-row');
      if (filterBar) {
        filterBar.innerHTML = OCCASIONS.map(occ =>
          `<button type="button" class="filter-chip ${state.collectionFilter === occ ? 'active' : ''}" data-col-filter="${occ}">${occ === 'All' ? 'All saved looks' : occ}</button>`
        ).join('');
        $$('[data-col-filter]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.collectionFilter = btn.dataset.colFilter;
            renderCollections();
          });
        });
      }

      const grid = $('#collections-grid');
      if (!grid) return;

      const list = state.collections.filter(c =>
        state.collectionFilter === 'All' || (c.occasion || 'Casual') === state.collectionFilter
      );
      const face = ctx.getDummyFace();

      const handleDeleteCol = col => {
        if (!window.confirm(`Remove “${col.name}” from Collections? Your wardrobe clothes stay safe.`)) return;
        const prevCollections = [...state.collections];
        state.collections = state.collections.filter(c => c.id !== col.id);
        persist('Removed from Collections.').then(ok => {
          if (!ok) state.collections = prevCollections;
          renderCollections();
        });
      };

      if (window.VestIQReact?.hasReact()) {
        const mounted = window.VestIQReact.renderCollectionsGridReact(grid, {
          collections: list,
          hasAnyCollections: state.collections.length > 0,
          G,
          face,
          getCollectionPieces,
          onReuse: openReuseDialog,
          onQuickView3D: (col, pieces) => ctx.open3DShowcase({
            title: col.name,
            subtitle: `${col.occasion || 'Saved'} Match`,
            items: pieces,
            isDummy: true
          }),
          onDelete: handleDeleteCol,
          onCreateNew: () => ctx.openOutfitDialog()
        });
        if (mounted) return;
      }

      if (!list.length) {
        const hasAny = state.collections.length > 0;
        grid.innerHTML = `
          <div class="empty-state">
            <div class="empty-illustration">★</div>
            <h3>${hasAny ? 'No matches in this occasion yet.' : 'Save your favourite outfit matches here.'}</h3>
            <p>${hasAny ? 'Try another occasion filter or save a new match.' : 'While planning an outfit or viewing any calendar day, click “Save to Collections” to reuse your favourite dress combinations anytime.'}</p>
            <button class="primary-button" id="empty-create-collection"><span>＋</span> Build a favourite match</button>
          </div>
        `;
        $('#empty-create-collection')?.addEventListener('click', () => ctx.openOutfitDialog());
        return;
      }

      grid.innerHTML = list.map((col, idx) => {
        const pieces = getCollectionPieces(col);
        const dummySvg = G.renderDummyOutfitSvg(pieces, { face });
        return `
          <article class="collection-card" style="--stagger:${Math.min(idx, 10)}" data-collection-id="${safe(col.id)}">
            <div class="collection-stage">
              <span class="collection-occasion-pill">${safe(col.occasion || 'Casual')}</span>
              <button type="button" class="collection-3d-btn" data-col-3d="${safe(col.id)}" title="Inspect in 3D">3D Look</button>
              <div class="collection-dummy-mini">${dummySvg}</div>
            </div>
            <div class="collection-body">
              <div class="collection-head">
                <h3>${safe(col.name)}</h3>
                <button type="button" class="chip-remove-btn" data-col-delete="${safe(col.id)}" title="Remove from collections" aria-label="Remove ${safe(col.name)}">×</button>
              </div>
              <div class="collection-pieces-row">
                ${pieces.length
                  ? pieces.map(p => `<span class="mini-piece-badge" title="${safe(p.name)}"><span class="mini-piece-svg">${G.renderGarmentSvg(p)}</span>${safe(p.name)}</span>`).join('')
                  : '<span class="empty-pieces-note">Pieces were removed from wardrobe</span>'}
              </div>
              <div class="collection-actions">
                <button type="button" class="primary-button full-button" data-col-reuse="${safe(col.id)}"><span>◷</span> Use on a Day</button>
              </div>
            </div>
          </article>
        `;
      }).join('');

      if (window.VestIQ3D) {
        window.VestIQ3D.bindCardTilt($$('.collection-card', grid));
      }

      $$('[data-col-reuse]', grid).forEach(btn => {
        btn.addEventListener('click', () => openReuseDialog(btn.dataset.colReuse));
      });

      $$('[data-col-3d]', grid).forEach(btn => {
        btn.addEventListener('click', () => {
          const col = state.collections.find(c => c.id === btn.dataset.col3d);
          if (col) ctx.open3DShowcase({ title: col.name, subtitle: `${col.occasion || 'Saved'} Match`, items: getCollectionPieces(col), isDummy: true });
        });
      });

      $$('[data-col-delete]', grid).forEach(btn => {
        btn.addEventListener('click', () => {
          const col = state.collections.find(c => c.id === btn.dataset.colDelete);
          if (!col) return;
          if (!window.confirm(`Remove “${col.name}” from Collections? Your wardrobe clothes stay safe.`)) return;
          const prevCollections = [...state.collections];
          state.collections = state.collections.filter(c => c.id !== col.id);
          persist('Removed from Collections.').then(ok => {
            if (!ok) state.collections = prevCollections;
            renderCollections();
          });
        });
      });
    }

    function bindCollectionEvents() {
      $('#collections-new-btn')?.addEventListener('click', () => ctx.openOutfitDialog());

      $('#reuse-collection-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const col = state.collections.find(c => c.id === state.reusingCollectionId);
        if (!col) return;
        const date = $('#reuse-collection-date').value;
        if (!date) {
          toast('Pick a date to wear this match.');
          return;
        }
        const validIds = getCollectionPieces(col).map(p => p.id);
        if (!validIds.length) {
          toast('None of the original pieces remain in your wardrobe.');
          return;
        }
        const outfitName = $('#reuse-collection-name').value.trim() || col.name;
        const entry = {
          id: newId(),
          name: outfitName,
          date,
          itemIds: validIds
        };
        state.outfits.push(entry);
        persist(`Scheduled “${outfitName}” for ${dateLabel(date, { month: 'short', day: 'numeric' })}.`)
          .then(ok => {
            if (ok) {
              $('#reuse-collection-dialog').close();
              state.cursor = state.calendarView === 'week' ? startOfWeek(fromKey(date)) : fromKey(date);
              switchView('planner');
            } else {
              state.outfits = state.outfits.filter(o => o.id !== entry.id);
            }
          });
      });
    }

    return {
      saveMatch,
      renderCollections,
      openReuseDialog,
      bindCollectionEvents
    };
  };
})();
