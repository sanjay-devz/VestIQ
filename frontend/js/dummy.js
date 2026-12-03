(() => {
  'use strict';

  function renderDummyFace(face = 'boy') {
    const isGirl = face === 'girl';

    const backHair = isGirl ? `
      <g class="dummy-hair-back">
        <path d="M136 40 C128 52 127 84 132 104 C136 108 143 106 146 98 L146 54 Z" fill="#3a2c25" stroke="#222520" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M184 40 C192 52 193 84 188 104 C184 108 177 106 174 98 L174 54 Z" fill="#3a2c25" stroke="#222520" stroke-width="1.8" stroke-linejoin="round"/>
      </g>
    ` : '';

    const hairCrown = isGirl ? `
      <g class="dummy-hair-front">
        <path d="M136 50
                 C134 30 146 19 160 19
                 C174 19 186 30 184 50
                 C181 40 172 34 162 34
                 C154 39 144 42 136 50 Z"
              fill="#3a2c25" stroke="#222520" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M148 27 Q160 23 172 28" fill="none" stroke="#644e42" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
      </g>
    ` : `
      <g class="dummy-hair-front">
        <path d="M137 49
                 C135 33 145 20 161 20
                 C176 20 185 31 183 49
                 C181 42 177 37 171 36
                 C164 39 152 38 144 35
                 C140 39 139 44 137 49 Z"
              fill="#2e2926" stroke="#222520" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M147 28 Q161 24 173 29" fill="none" stroke="#59504a" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
      </g>
    `;

    const faceFeatures = `
      <g class="dummy-face-features">
        <!-- Rosy cheeks -->
        <ellipse cx="145.5" cy="61.5" rx="4.2" ry="2.3" fill="#e5978a" fill-opacity="0.34"/>
        <ellipse cx="174.5" cy="61.5" rx="4.2" ry="2.3" fill="#e5978a" fill-opacity="0.34"/>

        <!-- Eyebrows -->
        <path d="${isGirl ? 'M146 46 Q151 43.5 156 46' : 'M145.5 46 Q151 44 156.5 46'}" fill="none" stroke="#2d2622" stroke-width="${isGirl ? '1.35' : '1.7'}" stroke-linecap="round"/>
        <path d="${isGirl ? 'M164 46 Q169 43.5 174 46' : 'M163.5 46 Q169 44 174.5 46'}" fill="none" stroke="#2d2622" stroke-width="${isGirl ? '1.35' : '1.7'}" stroke-linecap="round"/>

        <!-- Eyes & Catchlights -->
        <circle cx="151" cy="52.5" r="2.3" fill="#222520"/>
        <circle cx="151.7" cy="51.7" r="0.75" fill="#ffffff"/>
        <circle cx="169" cy="52.5" r="2.3" fill="#222520"/>
        <circle cx="169.7" cy="51.7" r="0.75" fill="#ffffff"/>
        ${isGirl ? `
          <path d="M148 51.2 L146 49.5 M172 51.2 L174 49.5" stroke="#222520" stroke-width="1.15" stroke-linecap="round"/>
        ` : ''}

        <!-- Nose -->
        <path d="M159.5 54 Q161.2 58.8 159.2 60.5" fill="none" stroke="#8f7f73" stroke-width="1.1" stroke-linecap="round"/>

        <!-- Warm Smiling Mouth -->
        <path d="M152.5 66.5 Q160 73.5 167.5 66.5" fill="none" stroke="${isGirl ? '#b45c58' : '#3a2f2b'}" stroke-width="${isGirl ? '1.8' : '1.7'}" stroke-linecap="round"/>
        <path d="M154.2 67.4 Q160 72.2 165.8 67.4 Z" fill="#ffffff" fill-opacity="0.85"/>
      </g>
    `;

    return { backHair, frontFace: `${faceFeatures}${hairCrown}` };
  }

  function renderDummyOutfitSvg(items = [], options = {}) {
    const G = window.WardrobeGarments;
    const { GARMENT_TEMPLATES, resolveItemZones, buildPatternDef, nextSvgUid } = G;
    const uid = nextSvgUid('dm');
    const face = options.face === 'girl' ? 'girl' : 'boy';
    const faceLayers = renderDummyFace(face);
    const defs = [];

    function itemFills(item, idx) {
      const tpl = GARMENT_TEMPLATES[item?.templateType] || GARMENT_TEMPLATES.dress;
      const zones = resolveItemZones(item);
      const map = {};
      for (const z of tpl.zones) {
        const built = buildPatternDef(`${uid}-${idx}-${z.key}`, zones[z.key]);
        if (built.def) defs.push(built.def);
        map[z.key] = built.fill;
      }
      return zoneKey => map[zoneKey] || map.primary || '#c8cac6';
    }

    function renderCustomOnDummy(item, f, idx) {
      const cat = item.category;
      let box = { x: 88, y: 108, w: 144, h: 170 };
      if (cat === 'bottoms') box = { x: 96, y: 222, w: 128, h: 295 };
      else if (cat === 'dresses') box = { x: 76, y: 106, w: 168, h: 325 };
      else if (cat === 'shoes') box = { x: 102, y: 472, w: 116, h: 72 };
      else if (cat === 'bags') box = { x: 232, y: 280, w: 74, h: 108 };

      const maskId = `${uid}-c-${idx}`;
      const filterId = `${uid}-cf-${idx}`;
      defs.push(`
        <filter id="${filterId}"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
        <mask id="${maskId}"><image href="${item.customSketch}" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" preserveAspectRatio="xMidYMid meet" filter="url(#${filterId})"/></mask>
      `);
      return `
        <g class="dummy-garment-layer">
          <rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="${f('primary')}" mask="url(#${maskId})"/>
          <image href="${item.customSketch}" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" preserveAspectRatio="xMidYMid meet" style="mix-blend-mode:multiply"/>
        </g>
      `;
    }

    function renderFittedGarment(item, idx) {
      const f = itemFills(item, idx);
      if (item.customSketch) return renderCustomOnDummy(item, f, idx);
      const t = item.templateType || 'tshirt';

      // SHOES (paired left & right feet)
      if (t === 'sneakers') {
        return `<g class="dummy-garment-layer">
          <path d="M119 496 Q131 502 141 496 L146 522 Q130 532 108 526 Q109 510 119 496 Z" fill="${f('primary')}"/>
          <path d="M108 524 Q128 532 147 522 L147 535 Q128 541 107 535 Z" fill="${f('accent')}"/>
          <path d="M113 514 Q127 518 143 512" stroke="${f('secondary')}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
          <path d="M201 496 Q189 502 179 496 L174 522 Q190 532 212 526 Q211 510 201 496 Z" fill="${f('primary')}"/>
          <path d="M212 524 Q192 532 173 522 L173 535 Q192 541 213 535 Z" fill="${f('accent')}"/>
          <path d="M207 514 Q193 518 177 512" stroke="${f('secondary')}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
          <g fill="none" stroke="#222520" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
            <path d="M119 496 Q131 502 141 496 L147 535 Q128 541 107 535 L108 524 Q109 510 119 496 Z"/>
            <path d="M108 524 Q128 532 147 522 M122 504 h12 M121 510 h14"/>
            <path d="M201 496 Q189 502 179 496 L173 535 Q192 541 213 535 L212 524 Q211 510 201 496 Z"/>
            <path d="M212 524 Q192 532 173 522 M198 504 h-12 M199 510 h-14"/>
          </g>
        </g>`;
      }
      if (t === 'boots') {
        return `<g class="dummy-garment-layer">
          <path d="M120 462 Q132 466 142 462 L146 522 L108 526 L114 494 Z" fill="${f('primary')}"/>
          <rect x="122" y="470" width="12" height="22" rx="3" fill="${f('secondary')}"/>
          <path d="M108 525 H147 V537 H108 Z" fill="${f('accent')}"/>
          <path d="M200 462 Q188 466 178 462 L174 522 L212 526 L206 494 Z" fill="${f('primary')}"/>
          <rect x="186" y="470" width="12" height="22" rx="3" fill="${f('secondary')}"/>
          <path d="M173 525 H212 V537 H173 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.8" stroke-linejoin="round">
            <path d="M120 462 Q132 466 142 462 L147 537 H108 L114 494 Z"/>
            <path d="M200 462 Q188 466 178 462 L173 537 H212 L206 494 Z"/>
            <path d="M108 525 H147 M173 525 H212"/>
          </g>
        </g>`;
      }
      if (t === 'heels') {
        return `<g class="dummy-garment-layer">
          <path d="M119 506 Q131 524 143 506 L146 534 Q128 541 110 534 Z" fill="${f('primary')}"/>
          <path d="M122 508 Q131 521 140 508 Q137 526 125 526 Z" fill="${f('secondary')}"/>
          <path d="M201 506 Q189 524 177 506 L174 534 Q192 541 210 534 Z" fill="${f('primary')}"/>
          <path d="M198 508 Q189 521 180 508 Q183 526 195 526 Z" fill="${f('secondary')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.8" stroke-linejoin="round">
            <path d="M119 506 Q131 524 143 506 L146 534 Q128 541 110 534 Z"/>
            <path d="M201 506 Q189 524 177 506 L174 534 Q192 541 210 534 Z"/>
          </g>
        </g>`;
      }

      // BOTTOMS
      if (t === 'pants') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 242 Q160 248 115 242 Z" fill="${f('secondary')}"/>
          <path d="M115 242 Q160 248 205 242 L214 294 L208 506 Q188 514 171 506 L160 308 L149 506 Q132 514 112 506 L106 294 Z" fill="${f('primary')}"/>
          <path d="M155 234 C146 228 144 238 154 238 M165 234 C174 228 176 238 166 238 M156 236 L151 256 M164 236 L169 256" stroke="${f('accent')}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <g fill="#000" fill-opacity="0.08">
            <path d="M115 242 L125 298 L119 506 L112 506 L106 294 Z"/>
            <path d="M205 242 L195 298 L201 506 L208 506 L214 294 Z"/>
          </g>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
            <path d="M117 224 Q160 230 203 224 L214 294 L208 506 Q188 514 171 506 L160 308 L149 506 Q132 514 112 506 L106 294 Z"/>
            <path d="M115 242 Q160 248 205 242 M116 233 Q160 239 204 233" stroke-width="1.2"/>
            <path d="M160 245 V308" stroke-width="1.2"/>
            <path d="M114 496 Q130 502 148 496 M172 496 Q190 502 206 496" stroke-width="1.1"/>
          </g>
        </g>`;
      }
      if (t === 'jeans') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 240 Q160 246 115 240 Z" fill="${f('secondary')}"/>
          <path d="M115 240 Q160 246 205 240 L212 294 L204 504 H174 L160 308 L146 504 H116 L108 294 Z" fill="${f('primary')}"/>
          <circle cx="160" cy="233" r="3" fill="${f('accent')}" stroke="#222520" stroke-width="1.1"/>
          <g fill="#000" fill-opacity="0.08">
            <path d="M115 240 L124 504 H116 L108 294 Z"/>
            <path d="M205 240 L212 294 L204 504 H196 Z"/>
          </g>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
            <path d="M117 224 Q160 230 203 224 L212 294 L204 504 H174 L160 308 L146 504 H116 L108 294 Z"/>
            <path d="M115 240 Q160 246 205 240 M160 243 V308" stroke-width="1.2"/>
            <path d="M114 244 Q128 254 132 268 M206 244 Q192 254 188 268" stroke-width="1.2"/>
            <path d="M117 494 H145 M175 494 H203" stroke-width="1" stroke-dasharray="3 2"/>
          </g>
        </g>`;
      }
      if (t === 'skirt') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 240 Q160 246 115 240 Z" fill="${f('secondary')}"/>
          <path d="M115 240 Q160 246 205 240 L236 420 Q160 434 84 420 Z" fill="${f('primary')}"/>
          <path d="M86 410 Q160 424 234 410 L236 420 Q160 434 84 420 Z" fill="${f('accent')}"/>
          <g fill="#000" fill-opacity="0.09">
            <path d="M128 242 L106 422 L118 424 L135 243 Z"/>
            <path d="M156 244 L152 426 L166 426 L164 244 Z"/>
            <path d="M185 243 L202 424 L214 422 L192 242 Z"/>
          </g>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M117 224 Q160 230 203 224 L236 420 Q160 434 84 420 Z"/>
            <path d="M115 240 Q160 246 205 240" stroke-width="1.3"/>
            <path d="M132 243 L112 421 M160 244 V426 M188 243 L208 421" stroke-width="1" stroke-opacity="0.65"/>
          </g>
        </g>`;
      }
      if (t === 'shorts') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 240 Q160 246 115 240 Z" fill="${f('secondary')}"/>
          <path d="M115 240 Q160 246 205 240 L214 334 H168 L160 298 L152 334 H106 Z" fill="${f('primary')}"/>
          <path d="M107 325 H153 L152 334 H106 Z M167 325 H213 L214 334 H168 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M117 224 Q160 230 203 224 L214 334 H168 L160 298 L152 334 H106 Z"/>
            <path d="M115 240 Q160 246 205 240 M160 243 V298" stroke-width="1.2"/>
          </g>
        </g>`;
      }

      // DRESSES
      if (t === 'dress') {
        return `<g class="dummy-garment-layer">
          <path d="M130 105 Q160 120 190 105 L220 116 L232 162 L208 172 L202 152 L201 226 H119 L118 152 L112 172 L88 162 L100 116 Z" fill="${f('secondary')}"/>
          <path d="M117 238 H203 L242 422 Q160 438 78 422 Z" fill="${f('primary')}"/>
          <path d="M118 225 H202 L203 238 H117 Z" fill="${f('accent')}"/>
          <g fill="#000" fill-opacity="0.08">
            <path d="M126 238 L106 424 L120 426 L136 238 Z"/>
            <path d="M184 238 L200 426 L214 424 L194 238 Z"/>
          </g>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M130 105 Q160 120 190 105 L220 116 L232 162 L208 172 L202 152 L201 226 L242 422 Q160 438 78 422 L119 226 L118 152 L112 172 L88 162 L100 116 Z"/>
            <path d="M118 226 H202 M117 238 H203" stroke-width="1.4"/>
            <path d="M136 240 L114 422 M160 240 V428 M184 240 L206 422" stroke-width="1" stroke-opacity="0.55"/>
          </g>
        </g>`;
      }
      if (t === 'sundress') {
        return `<g class="dummy-garment-layer">
          <path d="M122 106 H131 V146 H122 Z M189 106 H198 V146 H189 Z" fill="${f('accent')}"/>
          <path d="M118 142 Q160 154 202 142 L202 228 H118 Z" fill="${f('secondary')}"/>
          <path d="M116 238 H204 L244 424 Q160 440 76 424 Z" fill="${f('primary')}"/>
          <path d="M117 228 H203 L204 238 H116 Z" fill="${f('accent')}"/>
          <g fill="#000" fill-opacity="0.08">
            <path d="M130 238 L108 426 L122 428 L140 238 Z"/>
            <path d="M180 238 L198 428 L212 426 L190 238 Z"/>
          </g>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M122 106 H131 V143 Q160 152 189 143 V106 H198 V142 L202 142 L203 238 L244 424 Q160 440 76 424 L117 238 L118 142 L122 143 Z"/>
            <path d="M118 228 H202 M116 238 H204 M98 326 Q160 338 222 326" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'wrapdress') {
        return `<g class="dummy-garment-layer">
          <path d="M130 105 L160 168 L190 105 L220 118 L242 222 L218 228 L204 162 L202 226 L236 422 Q160 436 84 422 L118 226 L116 162 L102 228 L78 222 L100 118 Z" fill="${f('primary')}"/>
          <path d="M130 105 L139 107 L162 162 L160 168 L126 112 Z M190 105 L181 107 L158 162 L160 168 L194 112 Z" fill="${f('secondary')}"/>
          <path d="M117 224 H203 V238 H117 Z M188 232 L202 234 L208 286 L196 288 L188 244 L178 278 L168 274 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M130 105 L160 168 L190 105 L220 118 L242 222 L218 228 L204 162 L202 226 L236 422 Q160 436 84 422 L118 226 L116 162 L102 228 L78 222 L100 118 Z"/>
            <path d="M117 224 H203 M117 238 H203 M174 238 L146 424" stroke-width="1.3"/>
            <path d="M188 232 L202 234 L208 286 L196 288 L188 244 L178 278 L168 274 Z" stroke-width="1.4"/>
          </g>
        </g>`;
      }

      // TOPS
      if (t === 'tshirt') {
        return `<g class="dummy-garment-layer">
          <path d="M132 104 Q160 124 188 104 L222 118 L236 184 L208 194 L202 162 L203 248 Q160 256 117 248 L118 162 L112 194 L84 184 L98 118 Z" fill="${f('primary')}"/>
          <path d="M132 104 Q160 124 188 104 L184 114 Q160 132 136 114 Z" fill="${f('secondary')}"/>
          <path d="M84 184 L112 194 L114 186 L86 176 Z M236 184 L208 194 L206 186 L234 176 Z M117 240 Q160 248 203 240 L203 248 Q160 256 117 248 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M132 104 Q160 124 188 104 L222 118 L236 184 L208 194 L202 162 L203 248 Q160 256 117 248 L118 162 L112 194 L84 184 L98 118 Z"/>
            <path d="M136 114 Q160 132 184 114" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'shirt') {
        return `<g class="dummy-garment-layer">
          <path d="M134 102 Q160 112 186 102 L224 116 L248 274 L228 276 L208 164 L204 256 Q160 268 116 256 L112 164 L92 276 L72 274 L96 116 Z" fill="${f('primary')}"/>
          <path d="M154 116 H166 V260 H154 Z" fill="${f('accent')}"/>
          <path d="M136 98 Q160 105 184 98 L194 114 L176 132 L160 118 L144 132 L126 114 Z" fill="${f('secondary')}"/>
          <path d="M72 274 L92 276 L91 286 L71 284 Z M248 274 L228 276 L229 286 L249 284 Z" fill="${f('secondary')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M136 98 Q160 105 184 98 L224 116 L249 284 L229 286 L228 276 L208 164 L204 256 Q160 268 116 256 L112 164 L92 276 L91 286 L71 284 L96 116 Z"/>
            <path d="M136 98 L126 114 L144 132 L160 118 L176 132 L194 114 L184 98" stroke-width="1.5"/>
            <path d="M154 118 V260 M166 118 V260" stroke-width="1.1"/>
            <path d="M72 274 L92 276 M248 274 L228 276" stroke-width="1.3"/>
            ${[132, 162, 192, 222, 248].map(y => `<circle cx="160" cy="${y}" r="2.4" fill="#f7f5f0" stroke="#222520" stroke-width="1.1"/>`).join('')}
          </g>
        </g>`;
      }
      if (t === 'blouse') {
        return `<g class="dummy-garment-layer">
          <path d="M134 104 L160 140 L186 104 L224 118 L248 264 L224 268 L208 164 L203 248 Q160 258 117 248 L112 164 L96 268 L72 264 L96 118 Z" fill="${f('primary')}"/>
          <path d="M72 264 L96 268 L94 280 L70 276 Z M248 264 L224 268 L226 280 L250 276 Z" fill="${f('secondary')}"/>
          <path d="M160 140 L148 176 L156 178 L160 152 L164 178 L172 176 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M134 104 L160 140 L186 104 L224 118 L250 276 L226 280 L224 268 L208 164 L203 248 Q160 258 117 248 L112 164 L96 268 L94 280 L70 276 L96 118 Z"/>
            <path d="M160 140 L148 176 L156 178 L160 152 L164 178 L172 176 Z" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'sweater') {
        return `<g class="dummy-garment-layer">
          <path d="M132 104 Q160 122 188 104 L224 118 L249 272 L226 276 L208 166 L203 242 H117 L112 166 L94 276 L71 272 L96 118 Z" fill="${f('primary')}"/>
          <path d="M132 104 Q160 122 188 104 L183 116 Q160 132 137 116 Z" fill="${f('secondary')}"/>
          <path d="M71 272 L94 276 L92 286 L70 282 Z M249 272 L226 276 L228 286 L250 282 Z" fill="${f('secondary')}"/>
          <path d="M117 240 H203 V254 H117 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M132 104 Q160 122 188 104 L224 118 L250 282 L228 286 L226 276 L208 166 L203 254 H117 L112 166 L94 276 L92 286 L70 282 L96 118 Z"/>
            <path d="M117 240 H203 M112 166 L138 112 M208 166 L182 112" stroke-width="1.2"/>
          </g>
        </g>`;
      }

      // OUTERWEAR
      if (t === 'jacket') {
        return `<g class="dummy-garment-layer">
          <path d="M132 102 L92 118 L68 274 L94 278 L112 162 L114 260 H206 L208 162 L226 278 L252 274 L228 118 L188 102 Z" fill="${f('primary')}"/>
          <path d="M134 98 Q160 106 186 98 L196 118 L174 138 L160 120 L146 138 L124 118 Z" fill="${f('secondary')}"/>
          <path d="M68 274 L94 278 L93 288 L67 284 Z M252 274 L226 278 L227 288 L253 284 Z M114 248 H206 V260 H114 Z" fill="${f('secondary')}"/>
          <rect x="122" y="156" width="26" height="26" fill="${f('accent')}"/>
          <rect x="172" y="156" width="26" height="26" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M134 98 Q160 106 186 98 L228 118 L253 284 L227 288 L226 278 L208 162 L206 260 H114 L112 162 L94 278 L93 288 L67 284 L92 118 Z"/>
            <path d="M160 120 V260 M114 248 H206 M122 156 H148 V182 H122 Z M172 156 H198 V182 H172 Z" stroke-width="1.3"/>
            <path d="M134 98 L124 118 L146 138 L160 120 L174 138 L196 118 L186 98" stroke-width="1.5"/>
          </g>
        </g>`;
      }
      if (t === 'coat') {
        return `<g class="dummy-garment-layer">
          <path d="M132 100 L92 116 L68 274 L94 278 L112 162 L100 412 H220 L208 162 L226 278 L252 274 L228 116 L188 100 Z" fill="${f('primary')}"/>
          <path d="M136 96 L122 120 L140 132 L130 142 L160 174 L152 112 Z M184 96 L198 120 L180 132 L190 142 L160 174 L168 112 Z" fill="${f('secondary')}"/>
          <path d="M108 224 H212 V238 H108 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M136 96 Q160 102 184 96 L228 116 L252 274 L226 278 L208 162 L220 412 H100 L112 162 L94 278 L68 274 L92 116 Z"/>
            <path d="M160 174 V412 M108 224 H212 V238 H108 Z" stroke-width="1.3"/>
            <path d="M136 96 L122 120 L140 132 L130 142 L160 174 L190 142 L180 132 L198 120 L184 96" stroke-width="1.4"/>
          </g>
        </g>`;
      }

      // ACCESSORIES & BAGS
      if (t === 'belt') {
        return `<g class="dummy-garment-layer">
          <rect x="116" y="225" width="88" height="13" rx="2" fill="${f('primary')}" stroke="#222520" stroke-width="1.6"/>
          <rect x="148" y="222" width="16" height="19" rx="3" fill="${f('accent')}" stroke="#222520" stroke-width="1.6"/>
          <rect x="136" y="224" width="6" height="15" fill="${f('secondary')}" stroke="#222520" stroke-width="1.3"/>
        </g>`;
      }
      if (t === 'scarf') {
        return `<g class="dummy-garment-layer">
          <path d="M138 114 H156 L152 192 H134 Z M164 114 H182 L186 180 H168 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.6"/>
          <path d="M132 94 Q160 88 188 94 Q194 112 184 122 Q160 128 136 122 Q126 112 132 94 Z" fill="${f('secondary')}" stroke="#222520" stroke-width="1.7"/>
          <path d="M134 192 H152 V200 H134 Z M168 180 H186 V188 H168 Z" fill="${f('accent')}" stroke="#222520" stroke-width="1.2"/>
        </g>`;
      }
      if (t === 'chain') {
        return `<g class="dummy-garment-layer">
          <path d="M142 102 C142 134 152 150 160 156 C168 150 178 134 178 102" fill="none" stroke="${f('primary')}" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="160" cy="162" r="6.5" fill="${f('secondary')}" stroke="#222520" stroke-width="1.4"/>
          <circle cx="160" cy="162" r="3" fill="${f('accent')}"/>
        </g>`;
      }
      if (t === 'watch') {
        return `<g class="dummy-garment-layer">
          <rect x="70" y="270" width="17" height="10" rx="2" fill="${f('primary')}" stroke="#222520" stroke-width="1.4"/>
          <circle cx="78.5" cy="275" r="6" fill="${f('accent')}" stroke="#222520" stroke-width="1.4"/>
          <circle cx="78.5" cy="275" r="4" fill="${f('secondary')}"/>
        </g>`;
      }
      if (t === 'sunglasses') {
        return `<g class="dummy-garment-layer">
          <rect x="141" y="48" width="16" height="10" rx="3" fill="${f('secondary')}" stroke="${f('primary')}" stroke-width="2.4"/>
          <rect x="163" y="48" width="16" height="10" rx="3" fill="${f('secondary')}" stroke="${f('primary')}" stroke-width="2.4"/>
          <path d="M157 51 H163" stroke="${f('accent')}" stroke-width="2.4"/>
        </g>`;
      }
      if (t === 'bag') {
        return `<g class="dummy-garment-layer">
          <path d="M245 316 C245 292 275 292 275 316" fill="none" stroke="${f('secondary')}" stroke-width="3.5"/>
          <path d="M236 316 H286 L292 372 Q261 378 230 372 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.8"/>
          <path d="M236 316 H286 L284 338 Q261 344 238 338 Z" fill="${f('secondary')}" stroke="#222520" stroke-width="1.5"/>
          <rect x="256" y="334" width="10" height="8" rx="2" fill="${f('accent')}" stroke="#222520" stroke-width="1.2"/>
        </g>`;
      }
      if (t === 'backpack') {
        return `<g class="dummy-garment-layer">
          <path d="M104 128 Q160 112 216 128 L224 246 Q160 256 96 246 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.8"/>
          <path d="M112 110 L118 192 M208 110 L202 192" stroke="${f('accent')}" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M112 110 L118 192 M208 110 L202 192" stroke="#222520" stroke-width="1.4" stroke-linecap="round" fill="none"/>
        </g>`;
      }

      // NEW SHOES ON DUMMY
      if (t === 'oxford' || t === 'loafers') {
        const isLoafer = t === 'loafers';
        return `<g class="dummy-garment-layer">
          <path d="M120 502 Q131 516 141 502 L146 530 Q128 538 109 531 Q110 516 120 502 Z" fill="${f('primary')}"/>
          <path d="M109 530 Q128 538 146 530 V537 Q128 542 109 536 Z" fill="${f('accent')}"/>
          ${isLoafer ? `<rect x="118" y="514" width="18" height="6" rx="2" fill="${f('secondary')}"/>` : `<path d="M111 520 Q125 516 135 524" stroke="${f('secondary')}" stroke-width="1.8" fill="none"/>`}
          <path d="M200 502 Q189 516 179 502 L174 530 Q192 538 211 531 Q210 516 200 502 Z" fill="${f('primary')}"/>
          <path d="M211 530 Q192 538 174 530 V537 Q192 542 211 536 Z" fill="${f('accent')}"/>
          ${isLoafer ? `<rect x="184" y="514" width="18" height="6" rx="2" fill="${f('secondary')}"/>` : `<path d="M209 520 Q195 516 185 524" stroke="${f('secondary')}" stroke-width="1.8" fill="none"/>`}
          <g fill="none" stroke="#222520" stroke-width="1.8" stroke-linejoin="round">
            <path d="M120 502 Q131 516 141 502 L146 537 Q128 542 109 536 L109 529 Q110 516 120 502 Z"/>
            <path d="M200 502 Q189 516 179 502 L174 537 Q192 542 211 536 L211 529 Q210 516 200 502 Z"/>
          </g>
        </g>`;
      }
      if (t === 'hightop') {
        return `<g class="dummy-garment-layer">
          <path d="M120 474 Q131 478 142 474 L146 524 H108 L114 500 Z" fill="${f('primary')}"/>
          <path d="M108 524 H147 V537 H108 Z" fill="${f('accent')}"/>
          <path d="M200 474 Q189 478 178 474 L174 524 H212 L206 500 Z" fill="${f('primary')}"/>
          <path d="M173 524 H212 V537 H173 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.8" stroke-linejoin="round">
            <path d="M120 474 Q131 478 142 474 L147 537 H108 L114 500 Z M108 524 H147"/>
            <path d="M200 474 Q189 478 178 474 L173 537 H212 L206 500 Z M173 524 H212"/>
          </g>
        </g>`;
      }
      if (t === 'runningshoe') {
        return `<g class="dummy-garment-layer">
          <path d="M119 496 Q131 502 141 496 L146 521 Q128 530 107 525 Q108 508 119 496 Z" fill="${f('primary')}"/>
          <path d="M114 514 L142 508 L144 518 L112 522 Z" fill="${f('secondary')}"/>
          <path d="M107 524 Q128 531 147 521 L148 536 Q128 543 106 536 Z" fill="${f('accent')}"/>
          <path d="M201 496 Q189 502 179 496 L174 521 Q192 530 213 525 Q212 508 201 496 Z" fill="${f('primary')}"/>
          <path d="M206 514 L178 508 L176 518 L208 522 Z" fill="${f('secondary')}"/>
          <path d="M213 524 Q192 531 173 521 L172 536 Q192 543 214 536 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.8" stroke-linejoin="round">
            <path d="M119 496 Q131 502 141 496 L148 536 Q128 543 106 536 L107 524 Q108 508 119 496 Z"/>
            <path d="M201 496 Q189 502 179 496 L172 536 Q192 543 214 536 L213 524 Q212 508 201 496 Z"/>
          </g>
        </g>`;
      }
      if (t === 'sandals') {
        return `<g class="dummy-garment-layer">
          <path d="M110 530 Q128 537 146 530 V538 Q128 543 110 537 Z" fill="${f('accent')}"/>
          <path d="M112 525 Q128 531 144 525 L145 531 Q128 537 111 531 Z" fill="${f('secondary')}"/>
          <path d="M115 510 H141 V521 H115 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.4"/>
          <path d="M210 530 Q192 537 174 530 V538 Q192 543 210 537 Z" fill="${f('accent')}"/>
          <path d="M208 525 Q192 531 176 525 L175 531 Q192 537 209 531 Z" fill="${f('secondary')}"/>
          <path d="M179 510 H205 V521 H179 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.4"/>
        </g>`;
      }

      // NEW BOTTOMS ON DUMMY
      if (t === 'chinos') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 240 Q160 246 115 240 Z" fill="${f('secondary')}"/>
          <path d="M115 240 Q160 246 205 240 L212 294 L204 504 H174 L160 308 L146 504 H116 L108 294 Z" fill="${f('primary')}"/>
          <circle cx="160" cy="233" r="3" fill="${f('accent')}" stroke="#222520" stroke-width="1.1"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M117 224 Q160 230 203 224 L212 294 L204 504 H174 L160 308 L146 504 H116 L108 294 Z"/>
            <path d="M115 240 Q160 246 205 240 M160 243 V304 M131 252 V500 M189 252 V500" stroke-width="1.1" stroke-opacity="0.7"/>
          </g>
        </g>`;
      }
      if (t === 'cargopants') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 240 Q160 246 115 240 Z" fill="${f('accent')}"/>
          <path d="M115 240 Q160 246 205 240 L214 296 L208 506 H173 L160 308 L147 506 H112 L106 296 Z" fill="${f('primary')}"/>
          <path d="M104 334 H121 V382 H102 Z M216 334 H199 V382 H218 Z" fill="${f('secondary')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M117 224 Q160 230 203 224 L214 296 L208 506 H173 L160 308 L147 506 H112 L106 296 Z"/>
            <path d="M115 240 Q160 246 205 240 M104 334 H121 V382 H102 Z M216 334 H199 V382 H218 Z" stroke-width="1.4"/>
          </g>
        </g>`;
      }
      if (t === 'cargoshorts') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 240 Q160 246 115 240 Z" fill="${f('accent')}"/>
          <path d="M115 240 Q160 246 205 240 L215 344 H169 L160 298 L151 344 H105 Z" fill="${f('primary')}"/>
          <path d="M102 292 H120 V330 H100 Z M218 292 H200 V330 H220 Z" fill="${f('secondary')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M117 224 Q160 230 203 224 L215 344 H169 L160 298 L151 344 H105 Z"/>
            <path d="M102 292 H120 V330 H100 Z M218 292 H200 V330 H220 Z" stroke-width="1.4"/>
          </g>
        </g>`;
      }
      if (t === 'rippedjeans') {
        return `<g class="dummy-garment-layer">
          <path d="M117 224 Q160 230 203 224 L205 240 Q160 246 115 240 Z" fill="${f('secondary')}"/>
          <path d="M115 240 Q160 246 205 240 L212 294 L204 504 H174 L160 308 L146 504 H116 L108 294 Z" fill="${f('primary')}"/>
          <rect x="122" y="346" width="16" height="9" rx="2" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
          <rect x="182" y="378" width="16" height="12" rx="2" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M117 224 Q160 230 203 224 L212 294 L204 504 H174 L160 308 L146 504 H116 L108 294 Z"/>
            <path d="M115 240 Q160 246 205 240 M160 243 V308" stroke-width="1.2"/>
          </g>
        </g>`;
      }

      // NEW TOPS ON DUMMY
      if (t === 'polo') {
        return `<g class="dummy-garment-layer">
          <path d="M134 104 Q160 116 186 104 L222 118 L236 184 L208 194 L202 162 L203 248 Q160 256 117 248 L118 162 L112 194 L84 184 L98 118 Z" fill="${f('primary')}"/>
          <path d="M155 114 H165 V154 H155 Z" fill="${f('accent')}"/>
          <path d="M134 100 Q160 107 186 100 L192 114 L174 128 L160 116 L146 128 L128 114 Z" fill="${f('secondary')}"/>
          <path d="M84 184 L112 194 L114 186 L86 176 Z M236 184 L208 194 L206 186 L234 176 Z" fill="${f('secondary')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M134 100 Q160 107 186 100 L222 118 L236 184 L208 194 L202 162 L203 248 Q160 256 117 248 L118 162 L112 194 L84 184 L98 118 Z"/>
            <path d="M134 100 L128 114 L146 128 L160 116 L174 128 L192 114 L186 100 M155 116 V154 H165 V116" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'henley') {
        return `<g class="dummy-garment-layer">
          <path d="M132 104 Q160 120 188 104 L224 118 L249 272 L226 276 L208 166 L203 248 Q160 256 117 248 L112 166 L94 276 L71 272 L96 118 Z" fill="${f('primary')}"/>
          <path d="M132 104 Q160 120 188 104 L184 113 Q160 128 136 113 Z M71 272 L94 276 L92 286 L70 282 Z M249 272 L226 276 L228 286 L250 282 Z" fill="${f('secondary')}"/>
          <path d="M155 118 H165 V160 H155 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M132 104 Q160 120 188 104 L224 118 L250 282 L228 286 L226 276 L208 166 L203 248 Q160 256 117 248 L112 166 L94 276 L92 286 L70 282 L96 118 Z"/>
            <path d="M155 118 V160 H165 V118" stroke-width="1.2"/>
          </g>
        </g>`;
      }
      if (t === 'hoodie') {
        return `<g class="dummy-garment-layer">
          <path d="M130 104 C130 82 190 82 190 104 L226 118 L252 272 L226 276 L208 166 L205 244 H115 L112 166 L94 276 L68 272 L94 118 Z" fill="${f('primary')}"/>
          <path d="M132 104 C132 82 188 82 188 104 Q160 122 132 104 Z M130 198 H190 L198 242 H122 Z" fill="${f('secondary')}"/>
          <path d="M115 242 H205 V256 H115 Z M68 272 L94 276 L92 286 L66 282 Z M252 272 L226 276 L228 286 L254 282 Z" fill="${f('accent')}"/>
          <path d="M151 114 L148 152 M169 114 L172 152" stroke="${f('accent')}" stroke-width="2.4" stroke-linecap="round"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M130 104 C130 82 190 82 190 104 L226 118 L254 282 L228 286 L226 276 L208 166 L205 256 H115 L112 166 L94 276 L92 286 L66 282 L94 118 Z"/>
            <path d="M130 198 H190 L198 242 H122 Z M115 242 H205" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'turtleneck') {
        return `<g class="dummy-garment-layer">
          <path d="M142 102 L96 118 L71 272 L94 276 L112 166 L117 242 H203 L208 166 L226 276 L249 272 L224 118 L178 102 Z" fill="${f('primary')}"/>
          <path d="M143 84 Q160 88 177 84 L180 106 Q160 112 140 106 Z M71 272 L94 276 L92 286 L70 282 Z M249 272 L226 276 L228 286 L250 282 Z" fill="${f('secondary')}"/>
          <path d="M117 240 H203 V254 H117 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M143 84 Q160 88 177 84 L178 102 L224 118 L250 282 L228 286 L226 276 L208 166 L203 254 H117 L112 166 L94 276 L92 286 L70 282 L96 118 L142 102 Z"/>
            <path d="M140 106 Q160 112 180 106 M117 240 H203" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'campcollar') {
        return `<g class="dummy-garment-layer">
          <path d="M134 102 L98 118 L84 186 L112 194 L118 162 L116 252 Q160 260 204 252 L202 162 L208 194 L236 186 L222 118 L186 102 L160 134 Z" fill="${f('primary')}"/>
          <path d="M134 102 L160 134 L138 130 L126 114 Z M186 102 L160 134 L182 130 L194 114 Z" fill="${f('secondary')}"/>
          <rect x="171" y="146" width="18" height="20" rx="2" fill="${f('accent')}" stroke="#222520" stroke-width="1.2"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M134 102 L160 134 L186 102 L222 118 L236 186 L208 194 L202 162 L204 252 Q160 260 116 252 L118 162 L112 194 L84 186 L98 118 Z"/>
            <path d="M160 134 V256" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'baseballtee') {
        return `<g class="dummy-garment-layer">
          <path d="M132 104 Q160 120 188 104 L204 162 L203 248 Q160 258 117 248 L116 162 Z" fill="${f('primary')}"/>
          <path d="M132 104 L96 118 L76 228 L100 232 L116 162 Z M188 104 L224 118 L244 228 L220 232 L204 162 Z" fill="${f('secondary')}"/>
          <path d="M132 104 Q160 120 188 104 L184 113 Q160 127 136 113 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M132 104 Q160 120 188 104 L224 118 L244 228 L220 232 L204 162 L203 248 Q160 258 117 248 L116 162 L100 232 L76 228 L96 118 Z"/>
            <path d="M132 104 L116 162 M188 104 L204 162" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'tanktop') {
        return `<g class="dummy-garment-layer">
          <path d="M126 106 H138 Q160 144 182 106 H194 Q190 144 205 162 V248 Q160 256 115 248 V162 Q130 144 126 106 Z" fill="${f('primary')}"/>
          <path d="M135 106 H140 Q160 140 180 106 H185 Q160 148 135 106 Z" fill="${f('secondary')}"/>
          <path d="M115 241 Q160 248 205 241 V249 Q160 256 115 249 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M126 106 H138 Q160 144 182 106 H194 Q190 144 205 162 V249 Q160 256 115 249 V162 Q130 144 126 106 Z"/>
          </g>
        </g>`;
      }
      if (t === 'dressshirt_tie') {
        return `<g class="dummy-garment-layer">
          <path d="M134 102 Q160 112 186 102 L224 116 L248 274 L228 276 L208 164 L204 256 Q160 268 116 256 L112 164 L92 276 L72 274 L96 116 Z" fill="${f('primary')}"/>
          <path d="M136 98 Q160 105 184 98 L194 114 L176 132 L160 118 L144 132 L126 114 Z" fill="${f('secondary')}"/>
          <path d="M72 274 L92 276 L91 286 L71 284 Z M248 274 L228 276 L229 286 L249 284 Z" fill="${f('secondary')}"/>
          <path d="M154 112 H166 L163 124 H157 Z M157 124 H163 L168 228 L160 240 L152 228 Z" fill="${f('accent')}" stroke="#222520" stroke-width="1.3"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M136 98 Q160 105 184 98 L224 116 L249 284 L229 286 L228 276 L208 164 L204 256 Q160 268 116 256 L112 164 L92 276 L91 286 L71 284 L96 116 Z"/>
            <path d="M136 98 L126 114 L144 132 L160 118 L176 132 L194 114 L184 98" stroke-width="1.4"/>
          </g>
        </g>`;
      }

      // NEW OUTERWEAR ON DUMMY
      if (t === 'blazer') {
        return `<g class="dummy-garment-layer">
          <path d="M132 100 L90 116 L67 274 L93 278 L112 162 L106 270 Q148 276 160 264 Q172 276 214 270 L208 162 L227 278 L253 274 L230 116 L188 100 L160 182 Z" fill="${f('primary')}"/>
          <path d="M132 100 L120 124 L136 134 L126 144 L160 182 L144 108 Z M188 100 L200 124 L184 134 L194 144 L160 182 L176 108 Z" fill="${f('secondary')}"/>
          <path d="M174 152 L180 144 L186 149 L192 144 L197 152 Z" fill="${f('accent')}"/>
          <circle cx="160" cy="198" r="3" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
          <circle cx="160" cy="224" r="3" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M132 100 Q160 106 188 100 L230 116 L253 274 L227 278 L208 162 L214 270 Q172 276 160 264 Q148 276 106 270 L112 162 L93 278 L67 274 L90 116 Z"/>
            <path d="M160 182 V264 M132 100 L120 124 L136 134 L126 144 L160 182 L194 144 L184 134 L200 124 L188 100" stroke-width="1.4"/>
          </g>
        </g>`;
      }
      if (t === 'vest') {
        return `<g class="dummy-garment-layer">
          <path d="M130 104 L160 152 L190 104 L208 114 Q198 144 206 166 L202 248 L160 260 L118 248 L114 166 Q122 144 112 114 Z" fill="${f('primary')}"/>
          <path d="M130 104 L148 134 L114 140 Q120 124 112 114 Z M190 104 L172 134 L206 140 Q200 124 208 114 Z" fill="${f('secondary')}"/>
          ${[166, 188, 210, 232].map(y => `<circle cx="160" cy="${y}" r="2.6" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>`).join('')}
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M130 104 L160 152 L190 104 L208 114 Q198 144 206 166 L202 248 L160 260 L118 248 L114 166 Q122 144 112 114 Z"/>
            <path d="M160 152 V260" stroke-width="1.3"/>
          </g>
        </g>`;
      }
      if (t === 'zipjacket') {
        return `<g class="dummy-garment-layer">
          <path d="M132 104 Q160 118 188 104 L208 162 L206 248 H114 L112 162 Z" fill="${f('primary')}"/>
          <path d="M132 104 L92 118 L68 272 L94 276 L112 162 Z M188 104 L228 118 L252 272 L226 276 L208 162 Z" fill="${f('secondary')}"/>
          <path d="M134 96 Q160 103 186 96 L188 109 Q160 116 132 109 Z M114 244 H206 V258 H114 Z M68 272 L94 276 L92 286 L66 282 Z M252 272 L226 276 L228 286 L254 282 Z" fill="${f('accent')}"/>
          <g fill="none" stroke="#222520" stroke-width="1.9" stroke-linejoin="round">
            <path d="M134 96 Q160 103 186 96 L228 118 L254 282 L228 286 L226 276 L208 162 L206 258 H114 L112 162 L94 276 L92 286 L66 282 L92 118 Z"/>
            <path d="M160 110 V258 M114 244 H206" stroke-width="1.4"/>
          </g>
        </g>`;
      }

      // NEW BAGS & ACCESSORIES ON DUMMY
      if (t === 'messenger') {
        return `<g class="dummy-garment-layer">
          <path d="M126 106 L236 266" stroke="${f('secondary')}" stroke-width="6" stroke-linecap="round"/>
          <path d="M126 106 L236 266" stroke="#222520" stroke-width="1.3" stroke-linecap="round" fill="none"/>
          <rect x="216" y="256" width="54" height="42" rx="5" fill="${f('primary')}" stroke="#222520" stroke-width="1.8"/>
          <path d="M216 256 H270 V278 Q243 284 216 278 Z" fill="${f('secondary')}" stroke="#222520" stroke-width="1.4"/>
          <rect x="226" y="274" width="7" height="9" rx="1.5" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
          <rect x="253" y="274" width="7" height="9" rx="1.5" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
        </g>`;
      }
      if (t === 'totebag') {
        return `<g class="dummy-garment-layer">
          <path d="M244 316 C244 290 274 290 274 316" fill="none" stroke="${f('secondary')}" stroke-width="3.5"/>
          <path d="M234 316 H284 L280 374 H238 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.8"/>
          <path d="M237 360 H281 L280 374 H238 Z" fill="${f('accent')}" stroke="#222520" stroke-width="1.3"/>
          <rect x="245" y="316" width="5" height="58" fill="${f('secondary')}"/>
          <rect x="268" y="316" width="5" height="58" fill="${f('secondary')}"/>
        </g>`;
      }
      if (t === 'cap') {
        return `<g class="dummy-garment-layer">
          <path d="M136 38 C136 16 184 16 184 38 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.8"/>
          <path d="M135 37 Q162 29 198 41 Q174 49 135 37 Z" fill="${f('secondary')}" stroke="#222520" stroke-width="1.8"/>
          <circle cx="160" cy="21" r="2.2" fill="${f('accent')}"/>
        </g>`;
      }
      if (t === 'buckethat') {
        return `<g class="dummy-garment-layer">
          <path d="M142 18 Q160 14 178 18 L183 36 H137 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.7"/>
          <path d="M138 31 H182 L183 37 H137 Z" fill="${f('secondary')}" stroke="#222520" stroke-width="1.2"/>
          <path d="M137 37 H183 L195 47 Q160 52 125 47 Z" fill="${f('accent')}" stroke="#222520" stroke-width="1.7"/>
        </g>`;
      }
      if (t === 'tie') {
        return `<g class="dummy-garment-layer">
          <path d="M154 106 H166 L163 118 H157 Z" fill="${f('secondary')}" stroke="#222520" stroke-width="1.4"/>
          <path d="M157 118 H163 L168 220 L160 232 L152 220 Z" fill="${f('primary')}" stroke="#222520" stroke-width="1.5"/>
          <rect x="152" y="168" width="14" height="4" rx="1.5" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
        </g>`;
      }
      if (t === 'aviators') {
        return `<g class="dummy-garment-layer">
          <path d="M140 48 Q149 45 157 50 C158 58 152 62 146 60 C141 58 139 54 140 48 Z" fill="${f('secondary')}" stroke="${f('primary')}" stroke-width="1.8"/>
          <path d="M180 48 Q171 45 163 50 C162 58 168 62 174 60 C179 58 181 54 180 48 Z" fill="${f('secondary')}" stroke="${f('primary')}" stroke-width="1.8"/>
          <path d="M156 47 H164 M157 51 Q160 49 163 51" stroke="${f('accent')}" stroke-width="1.4" fill="none"/>
        </g>`;
      }
      if (t === 'chronograph') {
        return `<g class="dummy-garment-layer">
          <rect x="69" y="269" width="18" height="11" rx="2" fill="${f('primary')}" stroke="#222520" stroke-width="1.4"/>
          <circle cx="78" cy="274.5" r="6.5" fill="${f('accent')}" stroke="#222520" stroke-width="1.4"/>
          <circle cx="78" cy="274.5" r="4.4" fill="${f('secondary')}"/>
        </g>`;
      }
      if (t === 'bracelet') {
        return `<g class="dummy-garment-layer">
          <rect x="232" y="272" width="18" height="7" rx="3" fill="${f('primary')}" stroke="#222520" stroke-width="1.4"/>
          <rect x="238" y="272" width="6" height="7" rx="1.5" fill="${f('accent')}" stroke="#222520" stroke-width="1"/>
        </g>`;
      }
      if (t === 'wallet') {
        return `<g class="dummy-garment-layer">
          <rect x="180" y="252" width="22" height="16" rx="3" fill="${f('primary')}" stroke="#222520" stroke-width="1.5"/>
          <rect x="183" y="255" width="16" height="4" rx="1" fill="${f('secondary')}"/>
          <rect x="194" y="262" width="5" height="3" rx="1" fill="${f('accent')}"/>
        </g>`;
      }

      return '';
    }

    const layerOrder = item => {
      const cat = item.category;
      const t = item.templateType;
      if (t === 'backpack') return 5;
      if (cat === 'shoes') return 10;
      if (cat === 'bottoms') return 20;
      if (cat === 'dresses') return 30;
      if (cat === 'tops') return 40;
      if (t === 'tie') return 45;
      if (cat === 'outerwear') return 50;
      if (t === 'cap' || t === 'buckethat') return 65;
      return 60;
    };

    const sorted = [...items].filter(Boolean).sort((a, b) => layerOrder(a) - layerOrder(b));

    // Neutral 2D Human Dummy Silhouette (gender-neutral, symmetrical front view)
    const dummyBody = `
      <g class="dummy-figure">
        <!-- Head & Neck & Full Neutral Human Body -->
        <path d="M160 26
                 C173 26 182 35 182 50
                 C184 52 184 59 181 62
                 C179 71 175 78 172 81
                 L174 100
                 C186 105 206 107 218 116
                 C227 123 231 138 231 158
                 C235 180 237 204 239 224
                 C243 248 247 264 248 276
                 C254 290 257 308 252 322
                 C248 326 244 324 243 316
                 L242 302
                 C239 306 235 304 235 296
                 L234 276
                 C229 252 223 226 218 202
                 C214 184 210 172 206 164
                 C204 184 202 208 200 228
                 C205 246 210 266 209 288
                 C210 318 208 356 202 394
                 C206 420 206 446 200 472
                 L197 504
                 C202 514 210 524 210 532
                 C208 538 182 538 176 534
                 C172 528 176 516 180 504
                 L178 468
                 C174 442 175 418 177 394
                 C172 360 167 328 160 298
                 C153 328 148 360 143 394
                 C145 418 146 442 142 468
                 L140 504
                 C144 516 148 528 144 534
                 C138 538 112 538 110 532
                 C110 524 118 514 123 504
                 L120 472
                 C114 446 114 420 118 394
                 C112 356 110 318 111 288
                 C110 266 115 246 120 228
                 C118 208 116 184 114 164
                 C110 172 106 184 102 202
                 C97 226 91 252 86 276
                 L85 296
                 C85 304 81 306 78 302
                 L77 316
                 C76 324 72 326 68 322
                 C63 308 66 290 72 276
                 C73 264 77 248 81 224
                 C83 204 85 180 89 158
                 C89 138 93 123 102 116
                 C114 107 134 105 146 100
                 L148 81
                 C145 78 141 71 139 62
                 C136 59 136 52 138 50
                 C138 35 147 26 160 26 Z"
              fill="#f8f6f0"
              stroke="#222520"
              stroke-width="2.1"
              stroke-linejoin="round"
              stroke-linecap="round"/>
      </g>
    `;

    // Layer headwear/eyewear above face features
    const faceOverlay = sorted.filter(i => ['sunglasses', 'aviators', 'cap', 'buckethat'].includes(i.templateType));
    const bodyGarments = sorted.filter(i => !['sunglasses', 'aviators', 'cap', 'buckethat'].includes(i.templateType));
    const bodyMarkup = bodyGarments.map((item, idx) => renderFittedGarment(item, `b${idx}`)).join('');
    const headMarkup = faceOverlay.map((item, idx) => renderFittedGarment(item, `h${idx}`)).join('');

    return `
      <svg viewBox="0 0 320 560" class="dummy-svg" aria-hidden="true">
        <defs>${defs.join('')}</defs>
        <ellipse cx="160" cy="542" rx="68" ry="8" fill="#000" fill-opacity="0.06"/>
        ${faceLayers.backHair}
        ${dummyBody}
        ${faceLayers.frontFace}
        ${bodyMarkup}
        ${headMarkup}
      </svg>
    `;
  }


  window.WardrobeGarments.renderDummyOutfitSvg = renderDummyOutfitSvg;
})();
