(() => {
  'use strict';

  /**
   * React 18 UI Layer for VestIQ Wardrobe & Collections Grids.
   * Components live at module scope so React reconciles updates smoothly without remounting.
   */
  const roots = new WeakMap();

  function getRoot(el) {
    if (!el || !window.React || !window.ReactDOM || !window.ReactDOM.createRoot) return null;
    if (!roots.has(el)) {
      roots.set(el, window.ReactDOM.createRoot(el));
    }
    return roots.get(el);
  }

  function hasReact() {
    return Boolean(window.React && window.ReactDOM && window.ReactDOM.createRoot);
  }

  function WardrobeCard({ item, G, categoryName, itemPrimaryHex, onQuickView, onEdit, onDelete }) {
    const e = window.React.createElement;
    const primaryHex = itemPrimaryHex(item);
    const tpl = G.GARMENT_TEMPLATES[item.templateType];
    const templateLabel = item.customSketch ? 'Custom 2D' : (tpl?.label || categoryName(item.category));
    const patLabel = G.PATTERN_LABELS[item.pattern || 'solid'] || 'Solid';
    const colorLabel = item.color || G.nearestColorName(primaryHex);
    const zones = G.resolveItemZones(item);
    const uniqueHexes = [...new Set(Object.values(zones).map(z => z.color.toLowerCase()))].slice(0, 3);
    const svgMarkup = G.renderGarmentSvg(item);

    return e(
      'article',
      {
        className: 'item-card',
        draggable: true,
        'data-item-id': item.id,
        'aria-label': `${item.name}, ${categoryName(item.category)}`,
        onDragStart: ev => {
          ev.currentTarget.classList.add('dragging');
          ev.dataTransfer.setData('text/plain', item.id);
          ev.dataTransfer.effectAllowed = 'copy';
        },
        onDragEnd: ev => ev.currentTarget.classList.remove('dragging')
      },
      e(
        'div',
        {
          className: 'item-art',
          style: { background: `${primaryHex}1a` },
          title: 'Click to edit in Studio',
          onClick: () => onEdit(item)
        },
        e('span', { className: 'item-category-tag' }, templateLabel),
        e(
          'div',
          { className: 'item-card-actions' },
          e(
            'button',
            {
              type: 'button',
              className: 'item-action-btn',
              title: 'Inspect in 3D',
              onClick: ev => { ev.stopPropagation(); onQuickView(item); }
            },
            '3D'
          ),
          e(
            'button',
            {
              type: 'button',
              className: 'item-action-btn',
              'aria-label': `Edit ${item.name}`,
              onClick: ev => { ev.stopPropagation(); onEdit(item); }
            },
            '✎ Edit'
          ),
          e(
            'button',
            {
              type: 'button',
              className: 'item-action-btn delete-btn',
              title: 'Remove from wardrobe',
              'aria-label': `Remove ${item.name}`,
              onClick: ev => { ev.stopPropagation(); onDelete(item.id); }
            },
            '×'
          )
        ),
        e('div', { className: 'art-swatch', dangerouslySetInnerHTML: { __html: svgMarkup } })
      ),
      e(
        'div',
        { className: 'item-meta' },
        e('div', { className: 'item-name' }, item.name),
        e(
          'div',
          { className: 'item-detail' },
          e(
            'span',
            { className: 'swatch-stack' },
            uniqueHexes.map((hex, i) =>
              e('span', { key: i, className: 'colour-dot', style: { background: hex } })
            )
          ),
          e('span', null, colorLabel),
          e('span', null, '·'),
          e('span', null, patLabel),
          item.notes ? e(window.React.Fragment, null, e('span', null, '·'), e('span', null, item.notes)) : null
        )
      )
    );
  }

  function WardrobeGridApp(props) {
    const e = window.React.createElement;
    const { useEffect } = window.React;
    const {
      container, items, hasAnyItems, G, categoryName, itemPrimaryHex,
      onQuickView, onEdit, onDelete, onOpenStudio
    } = props;

    useEffect(() => {
      if (window.VestIQAnim) {
        window.VestIQAnim.animateCardsStagger(container, '.item-card');
      }
      if (window.VestIQ3D) {
        window.VestIQ3D.bindCardTilt(container.querySelectorAll('.item-card'));
      }
    }, [container, items]);

    if (!items.length) {
      return e(
        'div',
        { className: 'empty-state' },
        e('div', { className: 'empty-illustration' }, hasAnyItems ? '⌕' : '✎'),
        e('h3', null, hasAnyItems ? 'Nothing found just yet.' : 'Design your first dress or piece in 2D & 3D.'),
        e('p', null, hasAnyItems
          ? 'Try another search or category.'
          : 'Pick a garment template, choose your colours and patterns, view it in 3D, and save it to your wardrobe.'),
        !hasAnyItems
          ? e('button', { type: 'button', className: 'primary-button', onClick: onOpenStudio }, e('span', null, '＋'), ' Open Dress Studio')
          : null
      );
    }

    return e(
      window.React.Fragment,
      null,
      items.map(item => e(WardrobeCard, {
        key: item.id,
        item,
        G,
        categoryName,
        itemPrimaryHex,
        onQuickView,
        onEdit,
        onDelete
      }))
    );
  }

  function CollectionCard({ col, G, face, getCollectionPieces, onReuse, onQuickView3D, onDelete }) {
    const e = window.React.createElement;
    const pieces = getCollectionPieces(col);
    const dummySvg = G.renderDummyOutfitSvg(pieces, { face });

    return e(
      'article',
      { className: 'collection-card', 'data-collection-id': col.id },
      e(
        'div',
        { className: 'collection-stage' },
        e('span', { className: 'collection-occasion-pill' }, col.occasion || 'Casual'),
        e(
          'button',
          {
            type: 'button',
            className: 'collection-3d-btn',
            title: 'Inspect in 3D',
            onClick: () => onQuickView3D(col, pieces)
          },
          '3D Look'
        ),
        e('div', { className: 'collection-dummy-mini', dangerouslySetInnerHTML: { __html: dummySvg } })
      ),
      e(
        'div',
        { className: 'collection-body' },
        e(
          'div',
          { className: 'collection-head' },
          e('h3', null, col.name),
          e(
            'button',
            {
              type: 'button',
              className: 'chip-remove-btn',
              title: 'Remove from collections',
              'aria-label': `Remove ${col.name}`,
              onClick: () => onDelete(col)
            },
            '×'
          )
        ),
        e(
          'div',
          { className: 'collection-pieces-row' },
          pieces.length
            ? pieces.map(p => e(
              'span',
              { key: p.id, className: 'mini-piece-badge', title: p.name },
              e('span', { className: 'mini-piece-svg', dangerouslySetInnerHTML: { __html: G.renderGarmentSvg(p) } }),
              p.name
            ))
            : e('span', { className: 'empty-pieces-note' }, 'Pieces were removed from wardrobe')
        ),
        e(
          'div',
          { className: 'collection-actions' },
          e(
            'button',
            {
              type: 'button',
              className: 'primary-button full-button',
              onClick: () => onReuse(col.id)
            },
            e('span', null, '◷'),
            ' Use on a Day'
          )
        )
      )
    );
  }

  function CollectionsGridApp(props) {
    const e = window.React.createElement;
    const { useEffect } = window.React;
    const {
      container, collections, hasAnyCollections, G, face, getCollectionPieces,
      onReuse, onQuickView3D, onDelete, onCreateNew
    } = props;

    useEffect(() => {
      if (window.VestIQAnim) {
        window.VestIQAnim.animateCardsStagger(container, '.collection-card');
      }
      if (window.VestIQ3D) {
        window.VestIQ3D.bindCardTilt(container.querySelectorAll('.collection-card'));
      }
    }, [container, collections, face]);

    if (!collections.length) {
      return e(
        'div',
        { className: 'empty-state' },
        e('div', { className: 'empty-illustration' }, '★'),
        e('h3', null, hasAnyCollections ? 'No matches in this occasion yet.' : 'Save your favourite outfit matches here.'),
        e('p', null, hasAnyCollections
          ? 'Try another occasion filter or save a new match.'
          : 'While planning an outfit or viewing any calendar day, click “Save to Collections” to reuse your favourite dress combinations anytime.'),
        e(
          'button',
          { type: 'button', className: 'primary-button', onClick: onCreateNew },
          e('span', null, '＋'),
          ' Build a favourite match'
        )
      );
    }

    return e(
      window.React.Fragment,
      null,
      collections.map(col => e(CollectionCard, {
        key: col.id,
        col,
        G,
        face,
        getCollectionPieces,
        onReuse,
        onQuickView3D,
        onDelete
      }))
    );
  }

  function renderWardrobeGridReact(container, props) {
    const root = getRoot(container);
    if (!root) return false;
    root.render(window.React.createElement(WardrobeGridApp, { ...props, container }));
    return true;
  }

  function renderCollectionsGridReact(container, props) {
    const root = getRoot(container);
    if (!root) return false;
    root.render(window.React.createElement(CollectionsGridApp, { ...props, container }));
    return true;
  }

  window.VestIQReact = {
    hasReact,
    renderWardrobeGridReact,
    renderCollectionsGridReact
  };
})();
