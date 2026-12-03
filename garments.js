(() => {
  'use strict';

  const PALETTE = [
    { name: 'Charcoal', hex: '#343633' },
    { name: 'Ivory', hex: '#f4f1ea' },
    { name: 'Heather Grey', hex: '#c8cac6' },
    { name: 'Oatmeal', hex: '#d8ceb9' },
    { name: 'Camel', hex: '#b6926c' },
    { name: 'Espresso', hex: '#5f4637' },
    { name: 'Sage', hex: '#6f856b' },
    { name: 'Forest', hex: '#3d5642' },
    { name: 'Sky Blue', hex: '#88acc8' },
    { name: 'Denim', hex: '#4f6d8e' },
    { name: 'Navy', hex: '#2a384e' },
    { name: 'Blush', hex: '#dca7a7' },
    { name: 'Terracotta', hex: '#b86250' },
    { name: 'Burgundy', hex: '#6f2e39' },
    { name: 'Mustard', hex: '#cfa84d' },
    { name: 'Lavender', hex: '#9e92b6' }
  ];

  const LEGACY_COLORS = {
    Black: '#343633',
    White: '#f4f1ea',
    Blue: '#6488ad',
    Navy: '#2a384e',
    Green: '#6f856b',
    Brown: '#8b6852',
    Beige: '#d2c2a6',
    Pink: '#dca7a7',
    Red: '#b86250',
    Yellow: '#cfa84d',
    Grey: '#a5a7a3',
    Multicolour: '#b5846e'
  };

  const PATTERNS = [
    { id: 'solid', label: 'Solid' },
    { id: 'stripes', label: 'Horizontal Stripes' },
    { id: 'vstripes', label: 'Vertical Stripes' },
    { id: 'pinstripe', label: 'Pinstripe' },
    { id: 'checks', label: 'Gingham Checks' },
    { id: 'plaid', label: 'Tartan Plaid' },
    { id: 'dots', label: 'Polka Dots' },
    { id: 'floral', label: 'Botanical Floral' },
    { id: 'houndstooth', label: 'Houndstooth' },
    { id: 'chevron', label: 'Chevron' },
    { id: 'ribbed', label: 'Ribbed Knit' },
    { id: 'tiedye', label: 'Soft Ombré' }
  ];

  const PATTERN_LABELS = Object.fromEntries(PATTERNS.map(p => [p.id, p.label]));

  const DEFAULT_PATTERN_CONFIG = {
    color: '#ffffff',
    scale: 1,
    angle: 0,
    opacity: 0.65
  };

  function makeZones(defs) {
    return defs.map(d => ({ ...d }));
  }

  // All templates share a crisp 320x380 technical flat-sketch coordinate system.
  const GARMENT_TEMPLATES = {
    dress: {
      id: 'dress',
      category: 'dresses',
      label: 'A-Line Dress',
      zones: makeZones([
        { key: 'primary', label: 'Skirt & Body', defaultColor: '#6f856b' },
        { key: 'secondary', label: 'Bodice & Sleeves', defaultColor: '#6f856b' },
        { key: 'accent', label: 'Waistband & Trim', defaultColor: '#f4f1ea' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M116 42 Q160 66 204 42 L236 62 L254 114 L224 128 L208 98 L204 148 L116 148 L112 98 L96 128 L66 114 L84 62 Z"/>
          </g>
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M116 164 L204 164 L258 326 Q160 344 62 326 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M115 146 L205 146 L206 166 L114 166 Z"/>
            <path d="M116 42 Q160 66 204 42 L198 51 Q160 73 122 51 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.08" pointer-events="none">
            <path d="M116 166 L102 328 L122 331 L130 166 Z"/>
            <path d="M156 166 L151 334 L169 334 L164 166 Z"/>
            <path d="M190 166 L198 331 L218 328 L204 166 Z"/>
            <path d="M84 62 L112 98 L96 128 L80 120 L95 94 Z"/>
            <path d="M236 62 L208 98 L224 128 L240 120 L225 94 Z"/>
          </g>
          <path d="M126 49 Q160 72 194 49 L190 36 Q160 44 130 36 Z" fill="#000" fill-opacity="0.12" pointer-events="none"/>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M116 42 Q160 66 204 42 L236 62 L254 114 L224 128 L208 98 L204 148 L206 164 L258 326 Q160 344 62 326 L114 164 L116 148 L112 98 L96 128 L66 114 L84 62 Z" stroke-width="2.3"/>
            <path d="M116 42 Q160 34 204 42" stroke-width="1.6"/>
            <path d="M122 51 Q160 73 198 51" stroke-width="1.3"/>
            <path d="M115 147 L205 147 M114 165 L206 165" stroke-width="1.6"/>
            <path d="M133 66 Q137 110 130 147 M187 66 Q183 110 190 147" stroke-width="1.1"/>
            <path d="M135 170 L118 326 M160 170 L160 332 M185 170 L202 326" stroke-width="1" stroke-opacity="0.55"/>
            <path d="M65 318 Q160 336 255 318" stroke-width="1.1" stroke-dasharray="4 3"/>
            <path d="M116 156 L204 156" stroke-width="1" stroke-dasharray="3 3"/>
          </g>
        `
      })
    },

    sundress: {
      id: 'sundress',
      category: 'dresses',
      label: 'Tiered Sundress',
      zones: makeZones([
        { key: 'primary', label: 'Skirt Tiers', defaultColor: '#dca7a7' },
        { key: 'secondary', label: 'Bodice', defaultColor: '#dca7a7' },
        { key: 'accent', label: 'Straps & Trim', defaultColor: '#f4f1ea' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M108 38 L120 38 L122 92 L110 92 Z"/>
            <path d="M200 38 L212 38 L210 92 L198 92 Z"/>
            <path d="M104 148 L216 148 L218 160 L102 160 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M106 88 Q160 102 214 88 L216 148 L104 148 Z"/>
          </g>
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M102 160 L218 160 L264 330 Q160 348 56 330 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.08" pointer-events="none">
            <path d="M102 160 L82 246 L98 248 L116 160 Z"/>
            <path d="M160 160 L153 336 L168 336 L165 160 Z"/>
            <path d="M204 160 L222 248 L238 246 L218 160 Z"/>
            <path d="M78 244 L66 331 L86 333 L94 245 Z"/>
            <path d="M226 245 L234 333 L254 331 L242 244 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M108 38 L120 38 L121 90 Q160 98 199 90 L200 38 L212 38 L211 89 L214 88 L218 160 L264 330 Q160 348 56 330 L102 160 L106 88 L109 89 Z" stroke-width="2.3"/>
            <path d="M106 105 Q160 112 214 105 M105 120 Q160 127 215 120 M105 135 Q160 142 215 135" stroke-width="1" stroke-dasharray="2.5 2.5"/>
            <path d="M104 148 L216 148 M102 160 L218 160" stroke-width="1.6"/>
            <path d="M79 243 Q160 258 241 243" stroke-width="1.7"/>
            <path d="M77 248 Q160 263 243 248" stroke-width="1" stroke-dasharray="3 3"/>
            <path d="M59 322 Q160 340 261 322" stroke-width="1.1" stroke-dasharray="4 3"/>
          </g>
        `
      })
    },

    wrapdress: {
      id: 'wrapdress',
      category: 'dresses',
      label: 'Wrap Dress',
      zones: makeZones([
        { key: 'primary', label: 'Main Dress', defaultColor: '#2a384e' },
        { key: 'secondary', label: 'Lapel & Cuffs', defaultColor: '#2a384e' },
        { key: 'accent', label: 'Waist Tie Belt', defaultColor: '#b6926c' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M116 40 L160 126 L204 40 L238 62 L262 174 L234 182 L212 102 L206 156 L248 326 Q160 344 72 326 L114 156 L108 102 L86 182 L58 174 L82 62 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M116 40 L127 40 L164 118 L160 128 L112 52 Z"/>
            <path d="M204 40 L193 40 L156 118 L160 128 L208 52 Z"/>
            <path d="M58 174 L86 182 L89 167 L61 159 Z"/>
            <path d="M262 174 L234 182 L231 167 L259 159 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M112 148 L208 148 L208 164 L112 164 Z"/>
            <path d="M196 158 L214 162 L224 222 L208 225 L196 174 L182 214 L168 208 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.09" pointer-events="none">
            <path d="M160 126 L206 156 L160 162 Z"/>
            <path d="M174 164 L132 332 L152 334 L186 164 Z"/>
            <path d="M82 62 L108 102 L89 167 L74 163 L93 98 Z"/>
            <path d="M238 62 L212 102 L231 167 L246 163 L227 98 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M116 40 L160 126 L204 40 L238 62 L262 174 L234 182 L212 102 L206 156 L248 326 Q160 344 72 326 L114 156 L108 102 L86 182 L58 174 L82 62 Z" stroke-width="2.3"/>
            <path d="M116 40 Q160 32 204 40" stroke-width="1.5"/>
            <path d="M126 42 L162 122 M194 42 L158 122" stroke-width="1.4"/>
            <path d="M112 148 L208 148 M112 164 L208 164" stroke-width="1.6"/>
            <path d="M180 164 L142 330" stroke-width="1.6"/>
            <path d="M196 158 L214 162 L224 222 L208 225 L196 174 L182 214 L168 208 Z" stroke-width="1.8"/>
            <path d="M61 159 L89 167 M259 159 L231 167" stroke-width="1.5"/>
            <path d="M75 318 Q160 336 245 318" stroke-width="1.1" stroke-dasharray="4 3"/>
          </g>
        `
      })
    },

    shirt: {
      id: 'shirt',
      category: 'tops',
      label: 'Button-Down Shirt',
      // Inspired directly by the uploaded button-down technical flat sketch
      zones: makeZones([
        { key: 'primary', label: 'Body & Sleeves', defaultColor: '#f4f1ea' },
        { key: 'secondary', label: 'Collar & Cuffs', defaultColor: '#f4f1ea' },
        { key: 'accent', label: 'Placket & Buttons', defaultColor: '#e4e0d5' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M116 44 L56 76 L32 292 L62 294 L82 148 L74 316 Q160 344 246 316 L238 148 L258 294 L288 292 L264 76 L204 44 Q160 64 116 44 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M151 74 L169 74 L169 330 L151 330 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M122 36 Q160 46 198 36 L214 62 L188 94 L160 74 L132 94 L106 62 Z"/>
            <path d="M32 292 L62 294 L60 314 L31 312 Z"/>
            <path d="M288 292 L258 294 L260 314 L289 312 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.07" pointer-events="none">
            <path d="M126 42 Q160 66 194 42 L188 54 Q160 72 132 54 Z"/>
            <path d="M56 76 L82 148 L64 294 L50 293 L64 148 Z"/>
            <path d="M264 76 L238 148 L256 294 L270 293 L256 148 Z"/>
            <path d="M74 316 Q160 335 246 316 L246 322 Q160 346 74 322 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M122 36 Q160 46 198 36 L204 44 L264 76 L288 292 L289 312 L260 314 L258 294 L238 148 L246 316 Q160 344 74 316 L82 148 L62 294 L60 314 L31 312 L32 292 L56 76 L116 44 Z" stroke-width="2.3"/>
            <path d="M122 36 L106 62 L132 94 L160 74 L188 94 L214 62 L198 36" stroke-width="2"/>
            <path d="M124 44 Q160 64 196 44" stroke-width="1.3"/>
            <path d="M151 74 L151 330 M169 74 L169 330" stroke-width="1.4"/>
            <path d="M154 78 L154 328 M166 78 L166 328" stroke-width="0.9" stroke-dasharray="3 2.5"/>
            <path d="M62 74 L118 48 M258 74 L202 48" stroke-width="1" stroke-dasharray="3 2.5"/>
            <path d="M82 148 Q73 108 75 70 M238 148 Q247 108 245 70" stroke-width="1.3"/>
            <path d="M85 144 Q77 107 79 72 M235 144 Q243 107 241 72" stroke-width="0.9" stroke-dasharray="3 2.5"/>
            <path d="M32 292 L62 294 M288 292 L258 294" stroke-width="1.6"/>
            <path d="M76 309 Q160 335 244 309" stroke-width="1" stroke-dasharray="3.5 2.5"/>
            ${[82, 118, 158, 198, 238, 278, 314].map(y => `
              <circle cx="160" cy="${y}" r="3.6" fill="#f7f5f0" stroke="#222520" stroke-width="1.2"/>
              <circle cx="158.7" cy="${y - 1.1}" r="0.6" fill="#222520"/>
              <circle cx="161.3" cy="${y - 1.1}" r="0.6" fill="#222520"/>
              <circle cx="158.7" cy="${y + 1.1}" r="0.6" fill="#222520"/>
              <circle cx="161.3" cy="${y + 1.1}" r="0.6" fill="#222520"/>
            `).join('')}
          </g>
        `
      })
    },

    tshirt: {
      id: 'tshirt',
      category: 'tops',
      label: 'Classic T-Shirt',
      zones: makeZones([
        { key: 'primary', label: 'Body & Sleeves', defaultColor: '#343633' },
        { key: 'secondary', label: 'Ribbed Collar', defaultColor: '#343633' },
        { key: 'accent', label: 'Sleeve & Hem Trim', defaultColor: '#343633' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M116 48 Q160 76 204 48 L244 68 L282 142 L242 162 L222 126 L224 318 L96 318 L98 126 L78 162 L38 142 L76 68 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M116 48 Q160 76 204 48 L196 60 Q160 88 124 60 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M38 142 L78 162 L84 150 L44 130 Z"/>
            <path d="M282 142 L242 162 L236 150 L276 130 Z"/>
            <path d="M96 304 L224 304 L224 318 L96 318 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.09" pointer-events="none">
            <path d="M124 54 Q160 78 196 54 L194 40 Q160 52 126 40 Z"/>
            <path d="M76 68 L98 126 L78 162 L66 156 L84 118 Z"/>
            <path d="M244 68 L222 126 L242 162 L254 156 L236 118 Z"/>
            <path d="M98 126 L112 318 L96 318 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M116 48 Q160 38 204 48 L244 68 L282 142 L242 162 L222 126 L224 318 L96 318 L98 126 L78 162 L38 142 L76 68 Z" stroke-width="2.3"/>
            <path d="M116 48 Q160 76 204 48" stroke-width="1.6"/>
            <path d="M124 58 Q160 86 196 58" stroke-width="1.4"/>
            <path d="M44 132 L83 152 M276 132 L237 152" stroke-width="1.1" stroke-dasharray="3 2.5"/>
            <path d="M97 306 L223 306" stroke-width="1.1" stroke-dasharray="3.5 2.5"/>
            <path d="M78 72 L114 52 M242 72 L206 52" stroke-width="1" stroke-dasharray="3 2.5"/>
          </g>
        `
      })
    },

    blouse: {
      id: 'blouse',
      category: 'tops',
      label: 'Gathered Blouse',
      zones: makeZones([
        { key: 'primary', label: 'Body & Sleeves', defaultColor: '#f4f1ea' },
        { key: 'secondary', label: 'Neckline & Cuffs', defaultColor: '#dca7a7' },
        { key: 'accent', label: 'Tie Ribbon', defaultColor: '#dca7a7' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M122 46 L160 98 L198 46 L252 72 L276 266 L240 272 L226 144 L222 316 Q160 330 98 316 L94 144 L80 272 L44 266 L68 72 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M122 46 Q160 54 198 46 L160 98 Z"/>
            <path d="M44 266 L80 272 L78 292 L43 286 Z"/>
            <path d="M276 266 L240 272 L242 292 L277 286 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M160 98 L142 152 L154 156 L160 118 L166 156 L178 152 Z"/>
            <circle cx="160" cy="98" r="7"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.08" pointer-events="none">
            <path d="M68 72 L94 144 L76 268 L58 265 Z"/>
            <path d="M252 72 L226 144 L244 268 L262 265 Z"/>
            <path d="M126 92 L118 220 L132 220 Z"/>
            <path d="M194 92 L202 220 L188 220 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M122 46 Q160 38 198 46 L252 72 L276 266 L277 286 L242 292 L240 272 L226 144 L222 316 Q160 330 98 316 L94 144 L80 272 L78 292 L43 286 L44 266 L68 72 Z" stroke-width="2.3"/>
            <path d="M122 46 L160 98 L198 46" stroke-width="1.6"/>
            <path d="M160 98 L142 152 L154 156 L160 118 L166 156 L178 152 Z" stroke-width="1.6"/>
            <circle cx="160" cy="98" r="7" stroke-width="1.6"/>
            <path d="M44 266 L80 272 M276 266 L240 272" stroke-width="1.6"/>
            <path d="M98 306 Q160 320 222 306" stroke-width="1" stroke-dasharray="3.5 2.5"/>
          </g>
        `
      })
    },

    sweater: {
      id: 'sweater',
      category: 'tops',
      label: 'Crewneck Sweater',
      zones: makeZones([
        { key: 'primary', label: 'Knit Body', defaultColor: '#88acc8' },
        { key: 'secondary', label: 'Ribbed Collar & Cuffs', defaultColor: '#6d91ad' },
        { key: 'accent', label: 'Ribbed Hem', defaultColor: '#6d91ad' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M114 48 Q160 74 206 48 L256 76 L284 282 L252 288 L230 144 L224 294 L96 294 L90 144 L68 288 L36 282 L64 76 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M114 48 Q160 74 206 48 L198 66 Q160 90 122 66 Z"/>
            <path d="M36 282 L68 288 L66 308 L34 302 Z"/>
            <path d="M284 282 L252 288 L254 308 L286 302 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M96 294 L224 294 L224 318 L96 318 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.08" pointer-events="none">
            <path d="M64 76 L90 144 L68 288 L54 285 L72 142 Z"/>
            <path d="M256 76 L230 144 L252 288 L266 285 L248 142 Z"/>
            <path d="M122 58 Q160 80 198 58 L194 42 Q160 52 126 42 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M114 48 Q160 36 206 48 L256 76 L286 302 L254 308 L252 288 L230 144 L224 318 L96 318 L90 144 L68 288 L66 308 L34 302 L64 76 Z" stroke-width="2.3"/>
            <path d="M114 48 Q160 74 206 48 M122 66 Q160 90 198 66" stroke-width="1.6"/>
            <path d="M90 144 L124 56 M230 144 L196 56" stroke-width="1.4"/>
            <path d="M96 294 L224 294 M36 282 L68 288 M284 282 L252 288" stroke-width="1.6"/>
            <path d="M106 296 v20 M116 296 v20 M126 296 v20 M136 296 v20 M146 296 v20 M156 296 v20 M166 296 v20 M176 296 v20 M186 296 v20 M196 296 v20 M206 296 v20 M216 296 v20" stroke-width="0.9" stroke-opacity="0.5"/>
          </g>
        `
      })
    },

    pants: {
      id: 'pants',
      category: 'bottoms',
      label: 'Wide-Leg Sweatpants',
      // Inspired directly by the uploaded sweatpants technical flat sketch
      zones: makeZones([
        { key: 'primary', label: 'Main Fabric', defaultColor: '#c8cac6' },
        { key: 'secondary', label: 'Waistband', defaultColor: '#c8cac6' },
        { key: 'accent', label: 'Drawstring & Trim', defaultColor: '#f4f1ea' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M106 32 Q160 38 214 32 L218 60 Q160 66 102 60 Z"/>
          </g>
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M102 60 Q160 66 218 60 L234 114 L256 326 Q258 342 246 346 Q210 352 174 344 Q166 336 168 322 L160 156 L152 322 Q154 336 146 344 Q110 352 74 346 Q62 342 64 326 L86 114 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M153 47 C138 38 134 52 150 53 Z M167 47 C182 38 186 52 170 53 Z"/>
            <path d="M153 50 L144 86 L150 87 L158 51 Z M167 50 L176 86 L170 87 L162 51 Z"/>
            <circle cx="160" cy="49" r="3.5"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.1" pointer-events="none">
            <path d="M102 60 L118 118 L92 332 L72 330 L88 114 Z"/>
            <path d="M158 64 L160 156 L148 318 L142 316 L152 152 Z"/>
            <path d="M218 60 L204 118 L228 332 L246 330 L232 114 Z"/>
            <path d="M74 324 Q110 332 146 324 L146 336 Q110 344 74 336 Z"/>
            <path d="M174 324 Q210 332 246 324 L246 336 Q210 344 174 336 Z"/>
            <path d="M126 64 L144 126 L150 124 Z"/>
            <path d="M194 64 L176 126 L170 124 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M106 32 Q160 38 214 32 L218 60 L234 114 L256 326 Q258 342 246 346 Q210 352 174 344 Q166 336 168 322 L160 156 L152 322 Q154 336 146 344 Q110 352 74 346 Q62 342 64 326 L86 114 L102 60 Z" stroke-width="2.3"/>
            <path d="M106 32 Q160 27 214 32" stroke-width="1.5"/>
            <path d="M104 42 Q160 48 216 42 M103 51 Q160 57 217 51 M102 60 Q160 66 218 60" stroke-width="1.2"/>
            <path d="M103 64 Q97 95 86 116 M217 64 Q223 95 234 116" stroke-width="1.5"/>
            <path d="M160 64 L160 156" stroke-width="1.3"/>
            <path d="M153 47 C138 38 134 52 150 53 M167 47 C182 38 186 52 170 53" stroke-width="1.5"/>
            <path d="M154 50 L144 86 L150 87 L158 51 M166 50 L176 86 L170 87 L162 51" stroke-width="1.5"/>
            <circle cx="160" cy="49" r="3.5" stroke-width="1.5"/>
            <path d="M132 72 Q144 108 150 132 M188 72 Q176 108 170 132" stroke-width="1" stroke-opacity="0.65"/>
            <path d="M116 184 Q128 245 144 300 M204 184 Q192 245 176 300" stroke-width="1" stroke-opacity="0.6"/>
            <path d="M70 326 Q108 338 148 326 M172 326 Q212 338 250 326" stroke-width="1.3"/>
            <path d="M72 338 Q110 347 147 338 M173 338 Q210 347 248 338" stroke-width="1.1"/>
          </g>
        `
      })
    },

    jeans: {
      id: 'jeans',
      category: 'bottoms',
      label: 'Tailored Jeans',
      zones: makeZones([
        { key: 'primary', label: 'Denim Legs', defaultColor: '#4f6d8e' },
        { key: 'secondary', label: 'Waistband & Pockets', defaultColor: '#4f6d8e' },
        { key: 'accent', label: 'Stitching & Button', defaultColor: '#cfa84d' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M100 58 L220 58 L236 122 L238 338 L178 338 L160 154 L142 338 L82 338 L84 122 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M102 36 Q160 44 218 36 L220 58 Q160 66 100 58 Z"/>
            <path d="M98 62 Q122 68 128 96 L92 98 Z"/>
            <path d="M222 62 Q198 68 192 96 L228 98 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <circle cx="160" cy="48" r="5"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.09" pointer-events="none">
            <path d="M100 58 L112 338 L82 338 L84 122 Z"/>
            <path d="M220 58 L236 122 L238 338 L208 338 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M102 36 Q160 44 218 36 L236 122 L238 338 L178 338 L160 154 L142 338 L82 338 L84 122 Z" stroke-width="2.3"/>
            <path d="M100 58 Q160 66 220 58" stroke-width="1.6"/>
            <path d="M160 58 L160 148 M160 60 Q174 88 172 128 L160 132" stroke-width="1.3"/>
            <path d="M97 64 Q124 72 130 98 M223 64 Q196 72 190 98" stroke-width="1.5"/>
            <path d="M116 36 v24 M204 36 v24 M138 38 v24 M182 38 v24" stroke-width="2"/>
            <circle cx="160" cy="48" r="5" stroke-width="1.5"/>
            <path d="M84 326 H140 M180 326 H236" stroke-width="1.1" stroke-dasharray="3.5 2.5"/>
          </g>
        `
      })
    },

    skirt: {
      id: 'skirt',
      category: 'bottoms',
      label: 'Pleated Midi Skirt',
      zones: makeZones([
        { key: 'primary', label: 'Pleated Skirt', defaultColor: '#b6926c' },
        { key: 'secondary', label: 'Waistband', defaultColor: '#9c7956' },
        { key: 'accent', label: 'Hem Trim', defaultColor: '#b6926c' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M108 42 Q160 48 212 42 L214 66 Q160 72 106 66 Z"/>
          </g>
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M106 66 Q160 72 214 66 L264 316 Q160 338 56 316 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M58 304 Q160 326 262 304 L264 316 Q160 338 56 316 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.1" pointer-events="none">
            <path d="M118 68 L84 320 L102 323 L128 69 Z"/>
            <path d="M144 70 L132 326 L150 327 L154 70 Z"/>
            <path d="M174 70 L178 327 L194 325 L184 69 Z"/>
            <path d="M200 68 L220 322 L238 318 L208 67 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M108 42 Q160 48 212 42 L264 316 Q160 338 56 316 Z" stroke-width="2.3"/>
            <path d="M106 66 Q160 72 214 66" stroke-width="1.6"/>
            <path d="M122 68 L92 320 M142 70 L130 326 M160 71 L160 328 M178 70 L190 326 M198 68 L228 320" stroke-width="1.1"/>
            <path d="M58 306 Q160 328 262 306" stroke-width="1.1" stroke-dasharray="4 3"/>
          </g>
        `
      })
    },

    shorts: {
      id: 'shorts',
      category: 'bottoms',
      label: 'Tailored Shorts',
      zones: makeZones([
        { key: 'primary', label: 'Main Fabric', defaultColor: '#d8ceb9' },
        { key: 'secondary', label: 'Waistband', defaultColor: '#c5b9a2' },
        { key: 'accent', label: 'Cuffs & Button', defaultColor: '#5f4637' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M98 76 Q160 84 222 76 L224 100 Q160 108 96 100 Z"/>
          </g>
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M96 100 Q160 108 224 100 L246 254 L172 260 L160 198 L148 260 L74 254 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M74 254 L148 260 L146 274 L72 268 Z"/>
            <path d="M246 254 L172 260 L174 274 L248 268 Z"/>
            <circle cx="160" cy="89" r="4.5"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.08" pointer-events="none">
            <path d="M96 100 L110 256 L74 254 Z"/>
            <path d="M224 100 L246 254 L210 256 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M98 76 Q160 84 222 76 L248 268 L174 274 L160 198 L146 274 L72 268 Z" stroke-width="2.3"/>
            <path d="M96 100 Q160 108 224 100" stroke-width="1.6"/>
            <path d="M160 100 L160 192 M160 104 Q172 132 170 166 L160 170" stroke-width="1.3"/>
            <path d="M74 254 L148 260 M246 254 L172 260" stroke-width="1.5"/>
            <path d="M94 104 Q114 128 112 162 M226 104 Q206 128 208 162" stroke-width="1.2"/>
            <circle cx="160" cy="89" r="4.5" stroke-width="1.4"/>
          </g>
        `
      })
    },

    jacket: {
      id: 'jacket',
      category: 'outerwear',
      label: 'Utility Jacket',
      zones: makeZones([
        { key: 'primary', label: 'Body & Sleeves', defaultColor: '#3d5642' },
        { key: 'secondary', label: 'Collar & Cuffs', defaultColor: '#334837' },
        { key: 'accent', label: 'Pockets & Hardware', defaultColor: '#cfa84d' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M116 42 L54 74 L30 282 L64 286 L84 148 L78 308 L242 308 L236 148 L256 286 L290 282 L266 74 L204 42 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M122 36 Q160 44 198 36 L216 64 L186 96 L160 72 L134 96 L104 64 Z"/>
            <path d="M30 282 L64 286 L62 304 L28 300 Z"/>
            <path d="M290 282 L256 286 L258 304 L292 300 Z"/>
            <path d="M78 292 L242 292 L242 308 L78 308 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M98 134 H142 V176 H98 Z M178 134 H222 V176 H178 Z"/>
            ${[90, 134, 178, 222, 266].map(y => `<circle cx="160" cy="${y}" r="4.5"/>`).join('')}
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.1" pointer-events="none">
            <path d="M54 74 L84 148 L64 286 L46 284 Z"/>
            <path d="M266 74 L236 148 L256 286 L274 284 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M122 36 Q160 44 198 36 L204 42 L266 74 L292 300 L258 304 L256 286 L236 148 L242 308 L78 308 L84 148 L64 286 L62 304 L28 300 L54 74 L116 42 Z" stroke-width="2.3"/>
            <path d="M122 36 L104 64 L134 96 L160 72 L186 96 L216 64 L198 36" stroke-width="2"/>
            <path d="M160 72 V308 M152 76 V292 M168 76 V292" stroke-width="1.3"/>
            <path d="M98 134 H142 V176 H98 Z M98 148 H142" stroke-width="1.5"/>
            <path d="M178 134 H222 V176 H178 Z M178 148 H222" stroke-width="1.5"/>
            <path d="M78 292 H242 M30 282 L64 286 M290 282 L256 286" stroke-width="1.5"/>
            ${[90, 134, 178, 222, 266].map(y => `<circle cx="160" cy="${y}" r="4.5" stroke-width="1.4"/>`).join('')}
          </g>
        `
      })
    },

    coat: {
      id: 'coat',
      category: 'outerwear',
      label: 'Trench Coat',
      zones: makeZones([
        { key: 'primary', label: 'Coat Body', defaultColor: '#b6926c' },
        { key: 'secondary', label: 'Lapels & Cuffs', defaultColor: '#a37e59' },
        { key: 'accent', label: 'Belt & Buttons', defaultColor: '#5f4637' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M116 36 L58 68 L34 276 L64 280 L84 144 L72 346 L248 346 L236 144 L256 280 L286 276 L262 68 L204 36 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M124 30 L102 68 L128 84 L112 96 L154 146 L160 146 L152 62 Z"/>
            <path d="M196 30 L218 68 L192 84 L208 96 L166 146 L160 146 L168 62 Z"/>
            <path d="M34 276 L64 280 L62 296 L32 292 Z"/>
            <path d="M286 276 L256 280 L258 296 L288 292 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M84 166 H236 V184 H84 Z"/>
            <rect x="148" y="162" width="18" height="26" rx="3"/>
            ${[138, 198, 242].map(y => `<circle cx="144" cy="${y}" r="4.2"/><circle cx="178" cy="${y}" r="4.2"/>`).join('')}
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.09" pointer-events="none">
            <path d="M58 68 L84 144 L64 280 L48 278 Z"/>
            <path d="M262 68 L236 144 L256 280 L272 278 Z"/>
            <path d="M84 184 H236 V192 H84 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M124 30 Q160 38 196 30 L262 68 L288 292 L258 296 L256 280 L236 144 L248 346 L72 346 L84 144 L64 280 L62 296 L32 292 L58 68 Z" stroke-width="2.3"/>
            <path d="M124 30 L102 68 L128 84 L112 96 L160 146 L208 96 L192 84 L218 68 L196 30" stroke-width="1.8"/>
            <path d="M160 146 V346" stroke-width="1.5"/>
            <path d="M84 166 H236 V184 H84 Z" stroke-width="1.8"/>
            <rect x="148" y="162" width="18" height="26" rx="3" stroke-width="1.6"/>
            <path d="M90 218 L126 232 M230 218 L194 232" stroke-width="1.5"/>
            ${[138, 198, 242].map(y => `<circle cx="144" cy="${y}" r="4.2" stroke-width="1.3"/><circle cx="178" cy="${y}" r="4.2" stroke-width="1.3"/>`).join('')}
          </g>
        `
      })
    },

    sneakers: {
      id: 'sneakers',
      category: 'shoes',
      label: 'Classic Low Sneaker',
      // Inspired directly by the uploaded skate sneaker line art
      zones: makeZones([
        { key: 'primary', label: 'Upper & Tongue', defaultColor: '#343633' },
        { key: 'secondary', label: 'Side Stripe & Heel', defaultColor: '#f4f1ea' },
        { key: 'accent', label: 'Midsole & Laces', defaultColor: '#f4f1ea' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M24 226 Q28 202 64 190 Q98 176 124 156 L176 90 Q192 78 214 102 L226 122 L274 146 Q296 164 294 202 L286 226 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M120 198 C158 198 176 154 220 150 L282 138 L280 156 L222 168 C178 174 160 212 114 212 Z"/>
            <path d="M250 132 Q278 130 288 158 L278 164 Q270 144 246 144 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M20 226 Q155 236 296 202 L298 238 Q160 280 22 262 Q16 246 20 226 Z"/>
            <path d="M108 166 L140 158 L138 170 L106 178 Z M122 150 L156 142 L154 154 L120 162 Z M136 134 L172 126 L170 138 L134 146 Z M150 118 L188 110 L186 122 L148 130 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.08" pointer-events="none">
            <path d="M20 248 Q160 264 297 224 L298 238 Q160 280 22 262 Z"/>
            <path d="M180 94 Q202 106 218 124 L268 144 Q244 156 216 148 Q192 124 176 96 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M20 226 Q28 202 64 190 Q98 176 124 156 L176 90 Q192 78 214 102 L226 122 L274 146 Q296 164 294 202 L298 238 Q160 280 22 262 Q16 246 20 226 Z" stroke-width="2.4"/>
            <path d="M20 226 Q155 236 294 202" stroke-width="2.2"/>
            <path d="M19 235 Q155 245 296 211" stroke-width="3.2"/>
            <path d="M208 228 L204 263" stroke-width="1.6"/>
            <path d="M98 180 Q118 204 126 226" stroke-width="1.5"/>
            <path d="M120 198 C158 198 176 154 220 150 L282 138 L280 156 L222 168 C178 174 160 212 114 212 Z" stroke-width="1.6"/>
            <path d="M108 166 L140 158 L138 170 L106 178 Z M122 150 L156 142 L154 154 L120 162 Z M136 134 L172 126 L170 138 L134 146 Z M150 118 L188 110 L186 122 L148 130 Z" stroke-width="1.6"/>
            <path d="M174 96 L206 120 L134 196" stroke-width="1.4"/>
            <path d="M214 128 Q242 154 278 148" stroke-width="1.5"/>
            <circle cx="204" cy="126" r="2.2" fill="#222520"/>
          </g>
        `
      })
    },

    boots: {
      id: 'boots',
      category: 'shoes',
      label: 'Chelsea Ankle Boot',
      zones: makeZones([
        { key: 'primary', label: 'Leather Upper', defaultColor: '#5f4637' },
        { key: 'secondary', label: 'Elastic Gusset', defaultColor: '#343633' },
        { key: 'accent', label: 'Sole & Heel', defaultColor: '#252422' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M104 66 Q142 74 176 66 L186 196 Q216 220 264 238 Q284 248 282 272 L86 272 L96 156 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M126 78 L158 78 L164 168 Q144 182 124 168 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M84 272 L284 272 L284 294 L182 294 L168 284 L144 284 L142 308 L84 308 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.12" pointer-events="none">
            <path d="M104 66 L124 272 L86 272 L96 156 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M104 66 Q142 74 176 66 L186 196 Q216 220 264 238 Q284 248 284 294 L182 294 L168 284 L144 284 L142 308 L84 308 L86 272 L96 156 Z" stroke-width="2.3"/>
            <path d="M126 78 L158 78 L164 168 Q144 182 124 168 Z" stroke-width="1.6"/>
            <path d="M86 272 H284" stroke-width="2"/>
            <path d="M86 266 H282" stroke-width="1" stroke-dasharray="3 2.5"/>
          </g>
        `
      })
    },

    heels: {
      id: 'heels',
      category: 'shoes',
      label: 'Classic Pump',
      zones: makeZones([
        { key: 'primary', label: 'Upper', defaultColor: '#b86250' },
        { key: 'secondary', label: 'Insole Lining', defaultColor: '#e8d8c4' },
        { key: 'accent', label: 'Heel & Sole', defaultColor: '#4e332c' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M62 128 Q112 186 184 226 L142 232 Q84 202 58 140 Z"/>
          </g>
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M50 132 Q62 122 72 142 Q112 206 182 222 Q232 224 274 244 Q282 254 272 266 L192 266 Q136 260 92 206 L52 178 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M54 176 L88 198 L76 288 L58 288 L56 202 Z"/>
            <path d="M174 264 L274 262 L274 270 L174 270 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.1" pointer-events="none">
            <path d="M50 132 L78 196 L56 180 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M50 132 Q62 122 72 142 Q112 206 182 222 Q232 224 274 244 Q282 254 274 270 L174 270 Q136 262 88 202 L76 288 L58 288 L56 188 L50 174 Z" stroke-width="2.3"/>
            <path d="M68 136 Q116 188 184 222" stroke-width="1.3"/>
          </g>
        `
      })
    },

    bag: {
      id: 'bag',
      category: 'bags',
      label: 'Structured Handbag',
      zones: makeZones([
        { key: 'primary', label: 'Bag Body', defaultColor: '#5f4637' },
        { key: 'secondary', label: 'Flap & Handles', defaultColor: '#4c3629' },
        { key: 'accent', label: 'Clasp & Trim', defaultColor: '#cfa84d' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M72 136 H248 L264 306 Q160 318 56 306 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M72 136 H248 L242 204 Q160 220 78 204 Z"/>
            <path d="M108 136 C108 58 212 58 212 136 L194 136 C194 82 126 82 126 136 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <rect x="146" y="194" width="28" height="24" rx="5"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.1" pointer-events="none">
            <path d="M78 204 Q160 222 242 204 L242 214 Q160 232 78 214 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M72 136 H248 L264 306 Q160 318 56 306 Z" stroke-width="2.3"/>
            <path d="M72 136 L78 204 Q160 220 242 204 L248 136" stroke-width="1.8"/>
            <path d="M108 136 C108 58 212 58 212 136 M126 136 C126 82 194 82 194 136" stroke-width="2.2"/>
            <rect x="146" y="194" width="28" height="24" rx="5" stroke-width="1.8"/>
          </g>
        `
      })
    },

    backpack: {
      id: 'backpack',
      category: 'bags',
      label: 'Daypack',
      zones: makeZones([
        { key: 'primary', label: 'Main Pack', defaultColor: '#2a384e' },
        { key: 'secondary', label: 'Front Pocket', defaultColor: '#3d5170' },
        { key: 'accent', label: 'Straps & Zips', defaultColor: '#b6926c' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M90 88 Q160 56 230 88 L254 304 Q160 322 66 304 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <rect x="92" y="182" width="136" height="96" rx="14"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M134 74 C134 40 186 40 186 74 L174 76 C174 54 146 54 146 76 Z"/>
            <rect x="108" y="200" width="104" height="8" rx="4"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.1" pointer-events="none">
            <path d="M90 88 L108 310 L66 304 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M90 88 Q160 56 230 88 L254 304 Q160 322 66 304 Z" stroke-width="2.3"/>
            <rect x="92" y="182" width="136" height="96" rx="14" stroke-width="1.8"/>
            <path d="M134 74 C134 40 186 40 186 74" stroke-width="2"/>
            <path d="M104 204 H216" stroke-width="1.6"/>
          </g>
        `
      })
    },

    belt: {
      id: 'belt',
      category: 'accessories',
      label: 'Stitched Belt',
      zones: makeZones([
        { key: 'primary', label: 'Leather Strap', defaultColor: '#5f4637' },
        { key: 'secondary', label: 'Keeper Loop', defaultColor: '#4a3529' },
        { key: 'accent', label: 'Metal Buckle', defaultColor: '#cfa84d' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M26 164 H284 L298 190 L284 216 H26 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <rect x="96" y="160" width="18" height="60" rx="3"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M40 150 H92 V230 H40 Z M52 164 V216 H80 V164 Z" fill-rule="evenodd"/>
            <rect x="38" y="186" width="26" height="8" rx="4"/>
          </g>
        `,
        shading: ``,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M26 164 H284 L298 190 L284 216 H26 Z" stroke-width="2.2"/>
            <path d="M118 172 H278 M118 208 H278" stroke-width="1" stroke-dasharray="3.5 2.5"/>
            <rect x="96" y="160" width="18" height="60" rx="3" stroke-width="1.8"/>
            <rect x="40" y="150" width="52" height="80" rx="6" stroke-width="2.2"/>
            <circle cx="230" cy="190" r="3" fill="#222520"/>
            <circle cx="248" cy="190" r="3" fill="#222520"/>
            <circle cx="266" cy="190" r="3" fill="#222520"/>
          </g>
        `
      })
    },

    scarf: {
      id: 'scarf',
      category: 'accessories',
      label: 'Draped Scarf',
      zones: makeZones([
        { key: 'primary', label: 'Scarf Body', defaultColor: '#b86250' },
        { key: 'secondary', label: 'Wrap Fold', defaultColor: '#9b4f40' },
        { key: 'accent', label: 'Fringe & Border', defaultColor: '#f4f1ea' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M96 106 L146 112 L138 308 L82 302 Z"/>
            <path d="M174 112 L224 106 L238 282 L182 288 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M88 64 Q160 44 232 64 Q244 96 226 118 Q160 132 94 118 Q76 96 88 64 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M82 302 L138 308 L138 326 L82 320 Z"/>
            <path d="M182 288 L238 282 L238 300 L182 296 Z"/>
          </g>
        `,
        shading: `
          <g fill="#000" fill-opacity="0.09" pointer-events="none">
            <path d="M94 118 Q160 132 226 118 L224 134 Q160 148 96 134 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M88 64 Q160 44 232 64 Q244 96 226 118 L238 282 L182 288 L172 124 L148 124 L138 308 L82 302 L94 118 Q76 96 88 64 Z" stroke-width="2.2"/>
            <path d="M94 118 Q160 132 226 118" stroke-width="1.6"/>
            <path d="M88 304 v22 M98 305 v22 M108 306 v22 M118 307 v22 M128 308 v22" stroke-width="1.3"/>
            <path d="M188 288 v20 M198 287 v20 M208 286 v20 M218 285 v20 M228 284 v20" stroke-width="1.3"/>
          </g>
        `
      })
    },

    watch: {
      id: 'watch',
      category: 'accessories',
      label: 'Classic Watch',
      zones: makeZones([
        { key: 'primary', label: 'Watch Strap', defaultColor: '#5f4637' },
        { key: 'secondary', label: 'Watch Dial', defaultColor: '#f4f1ea' },
        { key: 'accent', label: 'Case & Bezel', defaultColor: '#cfa84d' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M134 38 H186 L194 134 H126 Z M126 246 H194 L186 342 H134 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <circle cx="160" cy="190" r="66"/>
            <rect x="224" y="180" width="14" height="20" rx="3"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <circle cx="160" cy="190" r="52"/>
          </g>
        `,
        shading: ``,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M134 38 H186 L194 134 H126 Z M126 246 H194 L186 342 H134 Z" stroke-width="2.2"/>
            <circle cx="160" cy="190" r="66" stroke-width="2.3"/>
            <circle cx="160" cy="190" r="52" stroke-width="1.6"/>
            <path d="M160 150 V190 L186 206" stroke-width="2.5"/>
            <circle cx="160" cy="190" r="4" fill="#222520"/>
          </g>
        `
      })
    },

    chain: {
      id: 'chain',
      category: 'accessories',
      label: 'Pendant Chain',
      zones: makeZones([
        { key: 'primary', label: 'Chain Link', defaultColor: '#cfa84d' },
        { key: 'secondary', label: 'Pendant Frame', defaultColor: '#cfa84d' },
        { key: 'accent', label: 'Center Stone', defaultColor: '#6f856b' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="none" stroke="${zoneFill('primary')}" stroke-width="10" stroke-linecap="round">
            <path d="M84 62 C84 188 122 252 160 278 C198 252 236 188 236 62"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <circle cx="160" cy="306" r="28"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <path d="M160 288 L174 306 L160 324 L146 306 Z"/>
          </g>
        `,
        shading: ``,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M84 62 C84 188 122 252 160 278 C198 252 236 188 236 62" stroke-width="2"/>
            <circle cx="160" cy="306" r="28" stroke-width="2.2"/>
            <path d="M160 288 L174 306 L160 324 L146 306 Z" stroke-width="1.6"/>
          </g>
        `
      })
    },

    sunglasses: {
      id: 'sunglasses',
      category: 'accessories',
      label: 'Sunglasses',
      zones: makeZones([
        { key: 'primary', label: 'Frame', defaultColor: '#343633' },
        { key: 'secondary', label: 'Lenses', defaultColor: '#5f4637' },
        { key: 'accent', label: 'Bridge & Hinges', defaultColor: '#cfa84d' }
      ]),
      render: ({ zoneFill }) => ({
        fills: `
          <g class="garment-zone" data-zone="primary" fill="${zoneFill('primary')}">
            <path d="M34 150 H144 V206 C142 246 66 250 56 206 L46 174 H34 Z M286 150 H176 V206 C178 246 254 250 264 206 L274 174 H286 Z"/>
          </g>
          <g class="garment-zone" data-zone="secondary" fill="${zoneFill('secondary')}">
            <path d="M56 164 H132 V202 C130 234 76 236 66 202 Z M264 164 H188 V202 C190 234 244 236 254 202 Z"/>
          </g>
          <g class="garment-zone" data-zone="accent" fill="${zoneFill('accent')}">
            <rect x="142" y="160" width="36" height="14" rx="5"/>
          </g>
        `,
        shading: `
          <g fill="#fff" fill-opacity="0.22" pointer-events="none">
            <path d="M72 172 L96 172 L76 214 L66 204 Z"/>
            <path d="M204 172 L228 172 L208 214 L198 204 Z"/>
          </g>
        `,
        lineArt: `
          <g fill="none" stroke="#222520" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
            <path d="M34 150 H144 V206 C142 246 66 250 56 206 L46 174 H34 Z M286 150 H176 V206 C178 246 254 250 264 206 L274 174 H286 Z" stroke-width="2.2"/>
            <rect x="142" y="160" width="36" height="14" rx="5" stroke-width="1.8"/>
          </g>
        `
      })
    }
  };

  let svgCounter = 0;

  function normalizeColorHex(colorOrHex, fallback = '#6f856b') {
    if (!colorOrHex) return fallback;
    if (/^#[0-9a-f]{6}$/i.test(colorOrHex)) return colorOrHex.toLowerCase();
    return LEGACY_COLORS[colorOrHex] || fallback;
  }

  function nearestColorName(hex) {
    const clean = normalizeColorHex(hex);
    const exact = PALETTE.find(p => p.hex.toLowerCase() === clean);
    if (exact) return exact.name;
    const r1 = parseInt(clean.slice(1, 3), 16);
    const g1 = parseInt(clean.slice(3, 5), 16);
    const b1 = parseInt(clean.slice(5, 7), 16);
    let best = PALETTE[0].name;
    let minDist = Infinity;
    for (const p of PALETTE) {
      const r2 = parseInt(p.hex.slice(1, 3), 16);
      const g2 = parseInt(p.hex.slice(3, 5), 16);
      const b2 = parseInt(p.hex.slice(5, 7), 16);
      const dist = (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
      if (dist < minDist) {
        minDist = dist;
        best = p.name;
      }
    }
    return best;
  }

  function buildDefaultZones(templateType, baseColorHex = null, pattern = 'solid', patternConfig = null) {
    const tpl = GARMENT_TEMPLATES[templateType] || GARMENT_TEMPLATES.dress;
    const zones = {};
    tpl.zones.forEach((z, idx) => {
      const hex = idx === 0 && baseColorHex ? normalizeColorHex(baseColorHex) : z.defaultColor;
      zones[z.key] = {
        color: hex,
        pattern: idx === 0 ? (pattern || 'solid') : 'solid',
        patternConfig: { ...DEFAULT_PATTERN_CONFIG, ...(idx === 0 ? patternConfig : null) }
      };
    });
    return zones;
  }

  function resolveItemZones(item) {
    const tpl = GARMENT_TEMPLATES[item?.templateType] || GARMENT_TEMPLATES.dress;
    const fallbackHex = normalizeColorHex(item?.colorHex || item?.color, tpl.zones[0]?.defaultColor);
    const basePattern = item?.pattern || 'solid';
    const baseCfg = { ...DEFAULT_PATTERN_CONFIG, ...(item?.patternConfig || {}) };

    const resolved = {};
    tpl.zones.forEach((z, idx) => {
      const saved = item?.zones?.[z.key];
      if (saved) {
        resolved[z.key] = {
          color: normalizeColorHex(saved.color, z.defaultColor),
          pattern: saved.pattern || 'solid',
          patternConfig: { ...DEFAULT_PATTERN_CONFIG, ...(saved.patternConfig || {}) }
        };
      } else {
        resolved[z.key] = {
          color: idx === 0 ? fallbackHex : (item?.colorHex || item?.color ? fallbackHex : z.defaultColor),
          pattern: idx === 0 ? basePattern : 'solid',
          patternConfig: idx === 0 ? baseCfg : { ...DEFAULT_PATTERN_CONFIG }
        };
      }
    });
    return resolved;
  }

  function buildPatternDef(id, zoneSpec) {
    const pat = zoneSpec.pattern || 'solid';
    const base = normalizeColorHex(zoneSpec.color);
    const cfg = { ...DEFAULT_PATTERN_CONFIG, ...(zoneSpec.patternConfig || {}) };
    const ink = normalizeColorHex(cfg.color, '#ffffff');
    const op = Math.max(0.1, Math.min(1, Number(cfg.opacity) || 0.65));
    const scale = Math.max(0.4, Math.min(2.5, Number(cfg.scale) || 1));
    const angle = Number(cfg.angle) || 0;

    if (pat === 'solid') return { def: '', fill: base };

    if (pat === 'tiedye') {
      return {
        def: `<linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(${angle}, 0.5, 0.5)">
          <stop offset="0%" stop-color="${base}"/>
          <stop offset="52%" stop-color="${ink}" stop-opacity="${op}"/>
          <stop offset="100%" stop-color="${base}"/>
        </linearGradient>`,
        fill: `url(#${id})`
      };
    }

    const transform = `scale(${scale}) rotate(${angle})`;
    let w = 24;
    let h = 24;
    let content = '';

    if (pat === 'stripes') {
      w = 24; h = 24;
      content = `<rect y="0" width="24" height="8" fill="${ink}" fill-opacity="${op}"/>`;
    } else if (pat === 'vstripes') {
      w = 24; h = 24;
      content = `<rect x="0" width="8" height="24" fill="${ink}" fill-opacity="${op}"/>`;
    } else if (pat === 'pinstripe') {
      w = 18; h = 18;
      content = `<rect x="0" width="2" height="18" fill="${ink}" fill-opacity="${op}"/>`;
    } else if (pat === 'checks') {
      w = 28; h = 28;
      content = `
        <rect x="0" y="0" width="28" height="14" fill="${ink}" fill-opacity="${(op * 0.45).toFixed(2)}"/>
        <rect x="0" y="0" width="14" height="28" fill="${ink}" fill-opacity="${(op * 0.45).toFixed(2)}"/>
      `;
    } else if (pat === 'plaid') {
      w = 36; h = 36;
      content = `
        <rect x="0" y="4" width="36" height="6" fill="${ink}" fill-opacity="${(op * 0.55).toFixed(2)}"/>
        <rect x="4" y="0" width="6" height="36" fill="${ink}" fill-opacity="${(op * 0.55).toFixed(2)}"/>
        <rect x="0" y="20" width="36" height="2" fill="${ink}" fill-opacity="${op}"/>
        <rect x="20" y="0" width="2" height="36" fill="${ink}" fill-opacity="${op}"/>
      `;
    } else if (pat === 'dots') {
      w = 24; h = 24;
      content = `
        <circle cx="6" cy="6" r="3.4" fill="${ink}" fill-opacity="${op}"/>
        <circle cx="18" cy="18" r="3.4" fill="${ink}" fill-opacity="${op}"/>
      `;
    } else if (pat === 'floral') {
      w = 36; h = 36;
      content = `
        <g fill="${ink}" fill-opacity="${op}">
          <circle cx="10" cy="7" r="2.6"/><circle cx="13" cy="10" r="2.6"/><circle cx="10" cy="13" r="2.6"/><circle cx="7" cy="10" r="2.6"/>
          <circle cx="28" cy="25" r="2.6"/><circle cx="31" cy="28" r="2.6"/><circle cx="28" cy="31" r="2.6"/><circle cx="25" cy="28" r="2.6"/>
        </g>
        <circle cx="10" cy="10" r="1.8" fill="${base}"/>
        <circle cx="28" cy="28" r="1.8" fill="${base}"/>
      `;
    } else if (pat === 'houndstooth') {
      w = 24; h = 24;
      content = `<path d="M0 0h12v6l6-6h6v12l-6 6v6h-6v-6l-6 6H0v-12l6-6H0z" fill="${ink}" fill-opacity="${(op * 0.72).toFixed(2)}"/>`;
    } else if (pat === 'chevron') {
      w = 28; h = 20;
      content = `<path d="M0 14 L14 2 L28 14" fill="none" stroke="${ink}" stroke-opacity="${op}" stroke-width="4.5" stroke-linecap="square"/>`;
    } else if (pat === 'ribbed') {
      w = 8; h = 20;
      content = `<rect x="0" width="2.5" height="20" fill="${ink}" fill-opacity="${(op * 0.38).toFixed(2)}"/>`;
    }

    return {
      def: `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="${transform}">
        <rect width="${w}" height="${h}" fill="${base}"/>
        ${content}
      </pattern>`,
      fill: `url(#${id})`
    };
  }

  function renderGarmentSvg(item, options = {}) {
    const tpl = GARMENT_TEMPLATES[item?.templateType] || GARMENT_TEMPLATES.dress;
    const zones = resolveItemZones(item);
    const uid = `g${++svgCounter}`;
    const interactive = Boolean(options.interactive);
    const activeZone = options.activeZone || null;

    const defs = [];
    const fillMap = {};
    for (const z of tpl.zones) {
      const built = buildPatternDef(`${uid}-${z.key}`, zones[z.key]);
      if (built.def) defs.push(built.def);
      fillMap[z.key] = built.fill;
    }

    if (item?.customSketch) {
      const primaryFill = fillMap.primary || normalizeColorHex(zones.primary?.color);
      return `
        <svg viewBox="0 0 320 380" class="${interactive ? 'studio-svg interactive-svg' : 'garment-svg'}" aria-hidden="true">
          <defs>
            ${defs.join('')}
            <filter id="${uid}-alpha-white">
              <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/>
            </filter>
            <mask id="${uid}-sketch-mask">
              <image href="${item.customSketch}" x="20" y="20" width="280" height="340" preserveAspectRatio="xMidYMid meet" filter="url(#${uid}-alpha-white)"/>
            </mask>
          </defs>
          <rect x="20" y="20" width="280" height="340" fill="${primaryFill}" mask="url(#${uid}-sketch-mask)"/>
          <image href="${item.customSketch}" x="20" y="20" width="280" height="340" preserveAspectRatio="xMidYMid meet" style="mix-blend-mode:multiply"/>
        </svg>
      `;
    }

    const layers = tpl.render({
      zoneFill: key => fillMap[key] || fillMap.primary || '#c8cac6',
      interactive,
      activeZone
    });

    return `
      <svg viewBox="0 0 320 380" class="${interactive ? 'studio-svg interactive-svg' : 'garment-svg'}" ${interactive ? 'data-studio-svg="true"' : 'aria-hidden="true"'}>
        <defs>${defs.join('')}</defs>
        ${layers.fills}
        ${layers.shading || ''}
        ${layers.lineArt}
      </svg>
    `;
  }

  function renderDummyOutfitSvg(items = []) {
    const uid = `dm${++svgCounter}`;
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
          <path d="M112 110 L118 192 M208 110 L202 192" stroke="${f('accent')}" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M112 110 L118 192 M208 110 L202 192" stroke="#222520" stroke-width="1.4" stroke-linecap="round" fill="none"/>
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
      if (cat === 'outerwear') return 50;
      return 60;
    };

    const sorted = [...items].filter(Boolean).sort((a, b) => layerOrder(a) - layerOrder(b));
    const garmentsMarkup = sorted.map((item, idx) => renderFittedGarment(item, idx)).join('');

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

    return `
      <svg viewBox="0 0 320 560" class="dummy-svg" aria-hidden="true">
        <defs>${defs.join('')}</defs>
        <ellipse cx="160" cy="542" rx="68" ry="8" fill="#000" fill-opacity="0.06"/>
        ${dummyBody}
        ${garmentsMarkup}
      </svg>
    `;
  }

  function processUploadedSketch(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Unsupported image format.'));
        img.onload = () => {
          const maxDim = 560;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          // Flood-fill near-white background connected to edges so color/pattern stays inside garment
          const imageData = ctx.getImageData(0, 0, w, h);
          const data = imageData.data;
          const visited = new Uint8Array(w * h);
          const stack = [];
          const isBg = idx => {
            const o = idx * 4;
            return data[o] > 232 && data[o + 1] > 232 && data[o + 2] > 232;
          };

          for (let x = 0; x < w; x++) {
            stack.push(x, (h - 1) * w + x);
          }
          for (let y = 0; y < h; y++) {
            stack.push(y * w, y * w + (w - 1));
          }

          while (stack.length) {
            const idx = stack.pop();
            if (idx < 0 || idx >= w * h || visited[idx]) continue;
            visited[idx] = 1;
            if (!isBg(idx)) continue;
            data[idx * 4 + 3] = 0;
            const x = idx % w;
            const y = (idx - x) / w;
            if (x > 0) stack.push(idx - 1);
            if (x < w - 1) stack.push(idx + 1);
            if (y > 0) stack.push(idx - w);
            if (y < h - 1) stack.push(idx + w);
          }
          ctx.putImageData(imageData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  window.WardrobeGarments = {
    PALETTE,
    LEGACY_COLORS,
    PATTERNS,
    PATTERN_LABELS,
    DEFAULT_PATTERN_CONFIG,
    GARMENT_TEMPLATES,
    normalizeColorHex,
    nearestColorName,
    buildDefaultZones,
    resolveItemZones,
    renderGarmentSvg,
    renderDummyOutfitSvg,
    processUploadedSketch
  };
})();
