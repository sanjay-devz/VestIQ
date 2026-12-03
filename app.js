(() => {
  'use strict';
  const CATEGORIES = [
    { id: 'tops', label: 'Tops', icon: '◉' }, { id: 'bottoms', label: 'Bottoms', icon: '⌑' },
    { id: 'outerwear', label: 'Outerwear', icon: '♧' }, { id: 'dresses', label: 'Dresses', icon: '♙' },
    { id: 'shoes', label: 'Shoes', icon: '◒' }, { id: 'accessories', label: 'Accessories', icon: '✧' },
    { id: 'bags', label: 'Bags', icon: '▱' }
  ];
  const COLORS = { Black:'#444441', White:'#f4f2ed', Blue:'#718caa', Navy:'#394c69', Green:'#71856d', Brown:'#98765d', Beige:'#c9b99c', Pink:'#d39b9c', Red:'#b86158', Yellow:'#d6bc69', Grey:'#a5a7a3', Multicolour:'#bd907a' };
  const TEMPLATES = {
    tops:[['tshirt','T-shirt'],['shirt','Shirt'],['blouse','Blouse'],['sweater','Sweater']],
    bottoms:[['pants','Pants'],['jeans','Jeans'],['skirt','Skirt'],['shorts','Shorts']],
    outerwear:[['jacket','Jacket'],['coat','Coat']], dresses:[['dress','Dress']],
    shoes:[['sneakers','Sneakers'],['boots','Boots'],['heels','Heels']],
    accessories:[['belt','Belt'],['watch','Watch'],['chain','Chain'],['scarf','Scarf'],['sunglasses','Sunglasses']],
    bags:[['bag','Handbag'],['backpack','Backpack']]
  };
  const PATTERN_LABELS = { solid:'Solid',stripes:'Stripes',checks:'Checks',dots:'Polka dots',floral:'Floral',plaid:'Plaid' };
  const DB_NAME = 'closet-companion';
  const DB_VERSION = 1;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const newId = () => globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const state = { items: [], outfits: [], db: null, filter: 'all', search: '', sort: 'recent', calendarView: 'week', cursor: startOfWeek(new Date()), selectedDate: null, toastTimer: null };

  function startOfWeek(date) { const d = new Date(date); d.setHours(0,0,0,0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
  function dateKey(date) { const d = new Date(date); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  function fromKey(key) { const [y,m,d] = key.split('-').map(Number); return new Date(y,m-1,d,12); }
  function todayKey() { return dateKey(new Date()); }
  function dateLabel(key, opts = { weekday:'long', month:'long', day:'numeric' }) { return fromKey(key).toLocaleDateString(undefined,opts); }
  function safe(text) { return String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function categoryName(id) { return CATEGORIES.find(c => c.id === id)?.label || 'Other'; }
  function toast(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => el.classList.remove('show'), 2500); }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB is unavailable'));
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => request.result.createObjectStore('workspace');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local database'));
    });
  }
  function readWorkspace(db) { return new Promise((resolve, reject) => { const req = db.transaction('workspace').objectStore('workspace').get('data'); req.onsuccess = () => resolve(req.result || {items:[],outfits:[]}); req.onerror = () => reject(req.error); }); }
  function saveWorkspace() {
    if (!state.db) return Promise.resolve();
    return new Promise((resolve, reject) => { const tx = state.db.transaction('workspace','readwrite'); tx.objectStore('workspace').put({items:state.items,outfits:state.outfits},'data'); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
  }

  function render() {
    renderNavigation(); renderFilters(); renderItems(); renderStats();
    if ($('#planner-view').classList.contains('active')) renderCalendar();
  }
  function renderNavigation() {
    $('#nav-item-count').textContent = state.items.length;
    $('#category-nav').innerHTML = CATEGORIES.map(c => `<button class="cat-link" data-filter="${c.id}"><span class="cat-dot"></span>${c.label}<span class="cat-count">${state.items.filter(i=>i.category===c.id).length}</span></button>`).join('');
    $$('.cat-link').forEach(b => b.addEventListener('click', () => { switchView('wardrobe'); setFilter(b.dataset.filter); }));
  }
  function renderFilters() {
    const filters = [{id:'all',label:'All pieces'},...CATEGORIES];
    $('#filter-row').innerHTML = filters.map(f => `<button class="filter-chip ${state.filter===f.id?'active':''}" data-filter="${f.id}">${f.label}</button>`).join('');
    $$('.filter-chip').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
    $('#collection-subtitle').textContent = state.items.length ? `${state.items.length} piece${state.items.length===1?'':'s'} in your personal collection.` : 'A little collection goes a long way.';
  }
  function setFilter(filter) { state.filter = filter; renderFilters(); renderItems(); }
  function garmentSvg(item, preview=false) {
    const color=COLORS[item.color]||COLORS.Grey, type=item.templateType||'tshirt';
    const uid=preview?'preview':String(item.id||'item').replace(/[^a-z0-9_-]/gi,'');
    const patterns={
      solid:'',stripes:'<path d="M0 4h100M0 14h100" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>',
      checks:'<path d="M0 0h100v5H0zM0 10h100v5H0zM0 0h5v100H0zM10 0h5v100h-5z" fill="#fff" fill-opacity=".52"/>',
      dots:'<circle cx="4" cy="4" r="2.1" fill="#fff" fill-opacity=".65"/><circle cx="14" cy="14" r="2.1" fill="#fff" fill-opacity=".65"/>',
      floral:'<path d="M5 5c-5-4-6 3 0 4 6-1 5-8 0-4zm10 10c-5-4-6 3 0 4 6-1 5-8 0-4z" fill="#fff" fill-opacity=".68"/>',
      plaid:'<path d="M0 4h100M0 12h100M4 0v100M12 0v100" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>'
    };
    let shape='';
    if(type==='pants'||type==='jeans') shape='<path d="M24 10h52l-3 28-7 51H48l-2-39-4 39H23l-2-51z"/><path d="M24 17h52M50 18v15m-7-15v7m13-7v7" fill="none" stroke="#fff" stroke-opacity=".68" stroke-width="2"/><path d="M46 39v16" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>';
    else if(type==='skirt') shape='<path d="M34 12h32l15 75H19z"/><path d="M34 19h32M30 40h40" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="2"/>';
    else if(type==='shorts') shape='<path d="M24 13h52l-3 27-5 42H49l-2-29-4 29H27l-6-42z"/><path d="M24 20h52M47 20v32" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="2"/>';
    else if(type==='dress') shape='<path d="M38 9h24l8 17 12 10-9 10-8-6 8 42H27l8-42-8 6-9-10 12-10z"/><path d="M34 30h32" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>';
    else if(type==='jacket'||type==='coat') shape=type==='coat'?'<path d="M35 8h30l10 13 9 14-10 7-7-9 4 58H29l4-58-7 9-10-7 9-14z"/><path d="m38 10 12 17 12-17M50 27v58m-9-41 9 9 9-9" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>':'<path d="M36 10h28l10 9 12 18-12 8-7-10 4 47H29l4-47-7 10-12-8 12-18z"/><path d="m39 11 11 16 11-16M50 27v54m-8-39 8 8 8-8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>';
    else if(type==='boots') shape='<path d="M34 10h25v42c0 8 9 10 20 14l7 7v10H25v-9l9-8z"/><path d="M34 52h25M27 76h57" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>';
    else if(type==='heels') shape='<path d="M19 62c14 0 22-5 29-22h10c2 10 7 16 19 20l8 8v8H18c-5 0-8-4-8-8s3-6 9-6z"/><path d="M65 67h8l3 16h-8zM18 76h67" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>';
    else if(type==='sneakers') shape='<path d="M15 58c13 0 19-5 25-20h10c2 12 9 17 20 19l13 5v12H18c-5 0-8-4-8-8 0-5 2-8 5-8z"/><path d="M20 70h61M48 50l7 5m-12-2 7 5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>';
    else if(type==='belt') shape='<path d="M8 39h84v22H8z"/><rect x="39" y="34" width="22" height="32" rx="4" fill="none" stroke="#fff" stroke-width="4"/><path d="M67 48h15" stroke="#fff" stroke-width="3"/>';
    else if(type==='watch') shape='<path d="M42 5h16l5 25H37zM37 68h26l-5 27H42z"/><circle cx="50" cy="49" r="24"/><circle cx="50" cy="49" r="17" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2"/><path d="M50 35v15l10 6" fill="none" stroke="#fff" stroke-width="2"/>';
    else if(type==='chain') shape='<path d="M26 23c0 30 9 51 24 63 15-12 24-33 24-63" fill="none" stroke="currentColor" stroke-width="6"/><path d="M50 82v11m-7-4h14" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
    else if(type==='scarf') shape='<path d="M25 10h50l-9 80-17-18-17 18z"/><path d="M31 20h38" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>';
    else if(type==='sunglasses') shape='<path d="M10 37h13l4 5 4-5h18v20c-1 13-27 15-30 0l-2-10h-7zm80 0H77l-4 5-4-5H51v20c1 13 27 15 30 0l2-10h7zM46 43h8"/><path d="M16 43h24v12c-1 8-17 9-19 0zm44 0h24l-5 12c-2 8-18 7-19 0z" fill="#fff" fill-opacity=".28"/>';
    else if(type==='bag'||type==='backpack') shape=type==='backpack'?'<path d="M27 30h46l8 56H19z"/><path d="M36 31c0-24 28-24 28 0M29 48h42v22H29z" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>':'<path d="M22 34h56l7 51H15z"/><path d="M34 34c0-25 32-25 32 0M24 48h52" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>';
    else shape=type==='shirt'?'<path d="M34 12 20 20 9 38l14 9 8-10-5 39h48l-5-39 8 10 14-9-11-18-14-8-5 9H39z"/><path d="m39 12 11 14 11-14m-11 14v59m-4-50 4 5 4-5m-4 15 4 5 4-5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>':type==='blouse'?'<path d="M34 12 20 20 9 38l14 9 8-10-5 39h48l-5-39 8 10 14-9-11-18-14-8-5 9H39z"/><path d="m39 12 11 16 11-16m-11 16v50" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>':type==='sweater'?'<path d="M34 12 20 20 9 38l14 9 8-10-5 39h48l-5-39 8 10 14-9-11-18-14-8-5 9H39z"/><path d="M40 20c0 11 20 11 20 0M25 71h50M14 37l10 7m52 0 10-7" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"/>':'<path d="M34 12 20 20 9 38l14 9 8-10-5 39h48l-5-39 8 10 14-9-11-18-14-8-5 9H39z"/><path d="M40 20c0 11 20 11 20 0M50 30v40" fill="none" stroke="#fff" stroke-opacity=".78" stroke-width="2"/>';
    const pat=item.pattern||'solid';
    return `<svg viewBox="0 0 100 100" aria-hidden="true" style="color:${color}"><defs><pattern id="cloth-${uid}" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${color}"/>${patterns[pat]||''}</pattern></defs><g fill="url(#cloth-${uid})" stroke="${color}" stroke-width="1.5" stroke-linejoin="round">${shape}</g></svg>`;
  }
  function itemCard(item) {
    const color = COLORS[item.color] || COLORS.Grey;
    const templateLabel=(TEMPLATES[item.category]||[]).find(t=>t[0]===item.templateType)?.[1]||categoryName(item.category);
    const patternLabel=PATTERN_LABELS[item.pattern||'solid'];
    return `<article class="item-card" draggable="true" data-item-id="${safe(item.id)}" aria-label="${safe(item.name)}, ${categoryName(item.category)}">
      <div class="item-art" style="background:${color}22"><span class="item-category-tag">${safe(templateLabel)}</span><button class="item-more" data-item-action="${safe(item.id)}" aria-label="Edit or remove ${safe(item.name)}">···</button><div class="art-swatch">${garmentSvg(item)}</div></div>
      <div class="item-meta"><div class="item-name">${safe(item.name)}</div><div class="item-detail"><span class="colour-dot" style="background:${color}"></span>${safe(item.color)}<span>·</span>${safe(patternLabel)}${item.notes?`<span>·</span>${safe(item.notes)}`:''}</div></div></article>`;
  }
  function renderItems() {
    const query = state.search.trim().toLowerCase();
    let items = state.items.filter(i => (state.filter==='all'||i.category===state.filter) && (!query||`${i.name} ${i.color} ${i.notes||''}`.toLowerCase().includes(query)));
    if (state.sort==='az') items.sort((a,b)=>a.name.localeCompare(b.name)); else items.sort((a,b)=>b.createdAt-a.createdAt);
    const grid=$('#item-grid');
    if (!items.length) {
      const filtered=state.items.length>0;
      grid.innerHTML=`<div class="empty-state"><div class="empty-illustration">${filtered?'⌕':'✳'}</div><h3>${filtered?'Nothing found just yet.':'A wardrobe that feels like you.'}</h3><p>${filtered?'Try another search or category.':'Add your favourite pieces and start making them work together.'}</p>${filtered?'':'<button class="primary-button" id="empty-add">＋ Add your first piece</button>'}</div>`;
      $('#empty-add')?.addEventListener('click',()=>openItemDialog()); return;
    }
    grid.innerHTML=items.map(itemCard).join('');
    $$('.item-card').forEach(card=>card.addEventListener('dragstart',e=>{card.classList.add('dragging');e.dataTransfer.setData('text/plain',card.dataset.itemId);e.dataTransfer.effectAllowed='copy';}));
    $$('.item-card').forEach(card=>card.addEventListener('dragend',()=>card.classList.remove('dragging')));
    $$('.item-more').forEach(btn=>btn.addEventListener('click',e=>{e.stopPropagation();editOrDelete(btn.dataset.itemAction);}));
  }
  function renderStats() {
    $('#stat-total').textContent=state.items.length;
    $('#stat-outfits').textContent=state.outfits.length;
    const next=state.outfits.filter(o=>o.date>=todayKey()).sort((a,b)=>a.date.localeCompare(b.date))[0];
    $('#stat-next').textContent=next?dateLabel(next.date,{month:'short',day:'numeric'}):'—';
  }

  function switchView(name) {
    $$('.view').forEach(v=>v.classList.toggle('active',v.id===`${name}-view`));
    $$('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
    $('#breadcrumb-current').textContent=name==='wardrobe'?'MY WARDROBE':'OUTFIT PLANNER';
    if(name==='planner') renderCalendar();
    $('.sidebar').classList.remove('open');
  }
  function updateTemplateChoices(preferred) {
    const category=$('#item-category').value;const choices=TEMPLATES[category]||[];
    $('#item-template').innerHTML=choices.map(([id,label])=>`<option value="${id}">${label}</option>`).join('');
    $('#item-template').value=choices.some(t=>t[0]===preferred)?preferred:choices[0]?.[0]||'tshirt';
    updateGarmentPreview();
  }
  function updateGarmentPreview() {
    const item={id:'preview',category:$('#item-category').value,templateType:$('#item-template').value,color:$('#item-color').value,pattern:$('#item-pattern').value};
    $('#template-preview').innerHTML=garmentSvg(item,true);
    const label=(TEMPLATES[item.category]||[]).find(t=>t[0]===item.templateType)?.[1]||'Item';
    $('#preview-caption').textContent=`${label} · ${PATTERN_LABELS[item.pattern]}`;
    $$('.color-choice').forEach(b=>b.classList.toggle('selected',b.dataset.color===$('#item-color').value));
  }
  function openItemDialog(item=null) {
    const dialog=$('#item-dialog'); $('#item-dialog-title').textContent=item?'Edit your piece':'A piece you love';
    $('#item-id').value=item?.id||''; $('#item-name').value=item?.name||''; $('#item-category').value=item?.category||'tops'; $('#item-color').value=item?.color||'Black'; $('#item-pattern').value=item?.pattern||'solid'; $('#item-notes').value=item?.notes||'';
    updateTemplateChoices(item?.templateType);updateGarmentPreview();
    $('#save-item').textContent=item?'Save changes':'Save to wardrobe'; dialog.showModal(); $('#item-name').focus();
  }
  function editOrDelete(id) {
    const item=state.items.find(i=>i.id===id); if(!item)return;
    const choice=window.prompt(`“${item.name}”\nType E to edit or D to remove.`, 'E');
    if(choice?.toLowerCase()==='e') openItemDialog(item);
    else if(choice?.toLowerCase()==='d') {
      if(!window.confirm(`Remove “${item.name}” from your wardrobe? It will also be removed from planned outfits.`)) return;
      state.items=state.items.filter(i=>i.id!==id); state.outfits=state.outfits.map(o=>({...o,itemIds:o.itemIds.filter(x=>x!==id)})); persist('Piece removed from your wardrobe.');
    }
  }
  function openOutfitDialog(date=todayKey(), itemIds=[]) {
    $('#outfit-date').value=date; $('#outfit-name').value='';
    const picked=new Set(itemIds); const picker=$('#outfit-picker');
    if(!state.items.length) picker.innerHTML='<div class="picker-item"><span class="picker-meta"><b>Your wardrobe is waiting for its first pieces.</b><small>Add clothes before planning an outfit.</small></span></div>';
    else picker.innerHTML=state.items.slice().sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name)).map(i=>`<label class="picker-item"><input type="checkbox" value="${safe(i.id)}" ${picked.has(i.id)?'checked':''}><span class="picker-art" style="background:${(COLORS[i.color]||COLORS.Grey)}22;color:${COLORS[i.color]||COLORS.Grey}">${CATEGORIES.find(c=>c.id===i.category)?.icon||'✧'}</span><span class="picker-meta"><b>${safe(i.name)}</b><small>${safe(categoryName(i.category))} · ${safe(i.color)}</small></span></label>`).join('');
    updatePickedCount(); $$('#outfit-picker input').forEach(input=>input.addEventListener('change',updatePickedCount));
    $('#outfit-dialog').showModal();
  }
  function updatePickedCount() { const n=$$('#outfit-picker input:checked').length; $('#picked-count').textContent=`${n} selected`; }
  function openDayDialog(date) {
    state.selectedDate=date; $('#day-dialog-title').textContent=dateLabel(date); renderDayOutfits(); $('#day-dialog').showModal();
  }
  function renderDayOutfits() {
    const outfits=state.outfits.filter(o=>o.date===state.selectedDate);
    $('#day-outfits').innerHTML=outfits.length?outfits.map(o=>`<div class="day-outfit-row"><span class="nav-icon">✦</span><div class="outfit-copy"><b>${safe(o.name)}</b><small>${o.itemIds.map(id=>state.items.find(i=>i.id===id)?.name).filter(Boolean).map(safe).join(' · ')||'No pieces selected yet'}</small></div><button class="remove-outfit" data-remove-outfit="${safe(o.id)}">Remove</button></div>`).join(''):'<div class="empty-state" style="padding:28px 12px"><div class="empty-illustration">◷</div><h3>No outfit planned yet</h3><p>Pick a look for this day and tomorrow-you will thank you.</p></div>';
    $$('[data-remove-outfit]').forEach(b=>b.addEventListener('click',()=>{state.outfits=state.outfits.filter(o=>o.id!==b.dataset.removeOutfit);persist('Outfit removed.');renderDayOutfits();}));
  }

  function renderCalendar() {
    const calendar=$('#calendar');
    if(state.calendarView==='week') {
      const start=startOfWeek(state.cursor); const end=new Date(start); end.setDate(end.getDate()+6);
      $('#calendar-title').textContent=`${start.toLocaleDateString(undefined,{month:'short',day:'numeric'})} – ${end.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}`;
      const heads=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);return `<div class="weekday-head">${d.toLocaleDateString(undefined,{weekday:'short'}).toUpperCase()}<small>${d.toLocaleDateString(undefined,{month:'short',day:'numeric'})}</small></div>`;}).join('');
      const days=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);return dayCell(dateKey(d));}).join('');
      calendar.innerHTML=`<div class="week-grid">${heads}${days}</div>`;
    } else {
      const first=new Date(state.cursor.getFullYear(),state.cursor.getMonth(),1,12); $('#calendar-title').textContent=first.toLocaleDateString(undefined,{month:'long',year:'numeric'});
      const offset=(first.getDay()+6)%7; const begin=new Date(first);begin.setDate(first.getDate()-offset);
      const heads=Array.from({length:7},(_,i)=>{const d=new Date(begin);d.setDate(d.getDate()+i);return `<div class="weekday-head">${d.toLocaleDateString(undefined,{weekday:'short'}).toUpperCase()}</div>`;}).join('');
      const days=Array.from({length:42},(_,i)=>{const d=new Date(begin);d.setDate(d.getDate()+i);return dayCell(dateKey(d),d.getMonth()!==first.getMonth());}).join('');
      calendar.innerHTML=`<div class="month-grid">${heads}${days}</div>`;
    }
    $$('.day-cell').forEach(cell=>{
      cell.addEventListener('click',e=>{if(e.target.closest('.day-outfit-card')){openDayDialog(cell.dataset.date);return;}openDayDialog(cell.dataset.date);});
      cell.addEventListener('dragover',e=>{e.preventDefault();cell.classList.add('drag-over');});
      cell.addEventListener('dragleave',()=>cell.classList.remove('drag-over'));
      cell.addEventListener('drop',e=>{e.preventDefault();cell.classList.remove('drag-over');const id=e.dataTransfer.getData('text/plain');if(id)addItemToDay(id,cell.dataset.date);});
    });
  }
  function dayCell(date, otherMonth=false) {
    const d=fromKey(date);const outfits=state.outfits.filter(o=>o.date===date);const today=date===todayKey();
    const cards=outfits.map(o=>{const pieces=o.itemIds.map(id=>state.items.find(i=>i.id===id)).filter(Boolean);const dots=pieces.slice(0,5).map(i=>`<i style="background:${COLORS[i.color]||COLORS.Grey}"></i>`).join('');return `<div class="day-outfit-card" data-date="${date}"><div class="day-outfit-name">${safe(o.name)}</div><div class="scheduled-pieces">${dots}</div><div class="day-outfit-meta">${pieces.length} piece${pieces.length===1?'':'s'}</div></div>`;}).join('');
    return `<div class="day-cell ${today?'today':''} ${otherMonth?'other-month':''}" data-date="${date}"><div class="day-number">${d.getDate()}</div>${cards}<div class="day-add-hint">＋ plan a look</div></div>`;
  }
  function addItemToDay(id,date) {
    const item=state.items.find(i=>i.id===id);if(!item)return;
    let outfit=state.outfits.find(o=>o.date===date);
    if(!outfit){outfit={id:newId(),name:'Outfit of the day',date,itemIds:[]};state.outfits.push(outfit);}
    if(!outfit.itemIds.includes(id))outfit.itemIds.push(id);
    persist(`${item.name} added to ${dateLabel(date,{month:'short',day:'numeric'})}.`);
  }
  function movePeriod(amount) {
    const d=new Date(state.cursor);
    if(state.calendarView==='week')d.setDate(d.getDate()+amount*7);else d.setMonth(d.getMonth()+amount);
    state.cursor=d;renderCalendar();
  }
  function persist(message) { saveWorkspace().then(()=>{render();if(message)toast(message);}).catch(()=>toast('Could not save to this browser. Check available storage.')); }
  function exportData() {
    const payload={app:'Closet Companion',version:1,exportedAt:new Date().toISOString(),items:state.items,outfits:state.outfits};
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`closet-companion-backup-${todayKey()}.json`;a.click();URL.revokeObjectURL(url);toast('Your wardrobe backup is ready.');
  }
  async function importData(file) {
    try {
      const data=JSON.parse(await file.text());
      if(!data||!Array.isArray(data.items)||!Array.isArray(data.outfits)||!data.items.every(i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&CATEGORIES.some(c=>c.id===i.category))||!data.outfits.every(o=>o&&typeof o.id==='string'&&typeof o.name==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(o.date)&&Array.isArray(o.itemIds))) throw new Error('That file does not look like a Closet Companion backup.');
      if(!window.confirm(`Restore ${data.items.length} pieces and ${data.outfits.length} planned outfits? This replaces the wardrobe currently saved in this browser.`))return;
      state.items=data.items.map(i=>({...i,createdAt:Number(i.createdAt)||Date.now()}));
      const validIds=new Set(state.items.map(i=>i.id));state.outfits=data.outfits.map(o=>({...o,itemIds:o.itemIds.filter(id=>validIds.has(id))}));
      await saveWorkspace();render();renderCalendar();toast('Your wardrobe has been restored.');
    } catch(err) { toast(err.message||'Could not read that backup file.'); }
  }
  function bindEvents() {
    $$('.nav-link').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));
    $('#mobile-menu').addEventListener('click',()=>$('.sidebar').classList.toggle('open'));
    $('#add-item-button').addEventListener('click',()=>openItemDialog());
    $('#item-category').innerHTML=CATEGORIES.map(c=>`<option value="${c.id}">${c.label}</option>`).join('');
    $('#color-palette').innerHTML=Object.entries(COLORS).map(([name,color])=>`<button type="button" class="color-choice" data-color="${name}" aria-label="${name}" title="${name}" style="--swatch:${color}"></button>`).join('');
    updateTemplateChoices();
    $('#item-category').addEventListener('change',()=>updateTemplateChoices());
    ['#item-template','#item-color','#item-pattern'].forEach(selector=>$(selector).addEventListener('change',updateGarmentPreview));
    $('#color-palette').addEventListener('click',e=>{const choice=e.target.closest('.color-choice');if(!choice)return;$('#item-color').value=choice.dataset.color;updateGarmentPreview();});
    $$('[data-close]').forEach(b=>b.addEventListener('click',()=>$('#'+b.dataset.close).close()));
    $('#item-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#item-id').value;const current=state.items.find(i=>i.id===id);const item={id:id||newId(),name:$('#item-name').value.trim(),category:$('#item-category').value,templateType:$('#item-template').value,color:$('#item-color').value,pattern:$('#item-pattern').value,notes:$('#item-notes').value.trim(),createdAt:current?.createdAt||Date.now()};if(current)state.items=state.items.map(i=>i.id===id?item:i);else state.items.push(item);$('#item-dialog').close();persist(current?'Your changes are saved.':'A new favourite, added to your wardrobe.');});
    $('#search-input').addEventListener('input',e=>{state.search=e.target.value;renderItems();});
    $('#sort-select').addEventListener('change',e=>{state.sort=e.target.value;renderItems();});
    $('#planner-add-outfit').addEventListener('click',()=>openOutfitDialog());
    $('#day-add-outfit').addEventListener('click',()=>{const date=state.selectedDate;$('#day-dialog').close();openOutfitDialog(date);});
    $('#outfit-form').addEventListener('submit',e=>{e.preventDefault();if(!state.items.length){toast('Add a few pieces to your wardrobe first.');return;}const ids=$$('#outfit-picker input:checked').map(i=>i.value);if(!ids.length){toast('Choose at least one piece for this outfit.');return;}const date=$('#outfit-date').value;if(!date){toast('Choose a date for your outfit.');return;}state.outfits.push({id:newId(),name:$('#outfit-name').value.trim(),date,itemIds:ids});$('#outfit-dialog').close();state.cursor=state.calendarView==='week'?startOfWeek(fromKey(date)):fromKey(date);persist('Your outfit is on the calendar.');switchView('planner');});
    $('#today-button').addEventListener('click',()=>{state.cursor=state.calendarView==='week'?startOfWeek(new Date()):new Date();renderCalendar();});
    $('#prev-period').addEventListener('click',()=>movePeriod(-1));$('#next-period').addEventListener('click',()=>movePeriod(1));
    $$('.view-toggle button').forEach(b=>b.addEventListener('click',()=>{state.calendarView=b.dataset.calendarView;$$('.view-toggle button').forEach(x=>x.classList.toggle('selected',x===b));state.cursor=state.calendarView==='week'?startOfWeek(state.cursor):new Date(state.cursor.getFullYear(),state.cursor.getMonth(),1,12);renderCalendar();}));
    $('#export-button').addEventListener('click',exportData);$('#import-button').addEventListener('click',()=>$('#import-file').click());$('#import-file').addEventListener('change',e=>{const f=e.target.files[0];if(f)importData(f);e.target.value='';});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.sidebar').classList.remove('open');});
  }
  async function init() {
    bindEvents();
    try { state.db=await openDb();const data=await readWorkspace(state.db);state.items=Array.isArray(data.items)?data.items:[];state.outfits=Array.isArray(data.outfits)?data.outfits:[]; }
    catch { toast('Local storage is unavailable. Your changes may not be saved after closing this page.'); }
    render();renderCalendar();
  }
  init();
})();
