(() => {
  'use strict';

  /**
   * Interactive 3D Stage & Volumetric Turntable Engine.
   * Renders 2D garment & dummy designs inside a rotatable 3D perspective stage
   * with extruded depth layers, dynamic studio specular lighting, and a 3D runway pedestal.
   */
  function createStageHtml(innerSvg, options = {}) {
    const isDummy = Boolean(options.isDummy);
    const spinning = Boolean(options.autoSpin);
    return `
      <div class="stage3d-viewport ${isDummy ? 'is-dummy' : 'is-garment'}">
        <div class="stage3d-hud">
          <span class="stage3d-badge">3D VIEW · Drag to rotate</span>
          <div class="stage3d-controls">
            <button type="button" class="stage3d-btn ${spinning ? 'active' : ''}" data-3d-spin title="Toggle 3D turntable spin">↻ Spin</button>
            <button type="button" class="stage3d-btn" data-3d-reset title="Reset 3D angle">⟲</button>
          </div>
        </div>
        <div class="stage3d-scene" data-3d-scene>
          <div class="stage3d-rig" data-3d-rig>
            <div class="stage3d-layer stage3d-depth-back">${innerSvg}</div>
            <div class="stage3d-layer stage3d-depth-mid">${innerSvg}</div>
            <div class="stage3d-layer stage3d-front">${innerSvg}</div>
            <div class="stage3d-sheen" data-3d-sheen></div>
            ${isDummy ? '<div class="stage3d-pedestal"><div class="pedestal-ring"></div><div class="pedestal-glow"></div></div>' : '<div class="stage3d-floor-shadow"></div>'}
          </div>
        </div>
      </div>
    `;
  }

  function mount3DStage(container, innerSvg, options = {}) {
    if (!container) return null;
    const prevState = container._vestiq3dState || {
      yaw: options.initialYaw ?? -14,
      pitch: options.initialPitch ?? 6,
      autoSpin: options.autoSpin ?? false
    };

    if (container._vestiq3dRaf) {
      cancelAnimationFrame(container._vestiq3dRaf);
      container._vestiq3dRaf = null;
    }

    container.innerHTML = createStageHtml(innerSvg, {
      isDummy: options.isDummy,
      autoSpin: prevState.autoSpin
    });

    const rig = container.querySelector('[data-3d-rig]');
    const scene = container.querySelector('[data-3d-scene]');
    const sheen = container.querySelector('[data-3d-sheen]');
    const spinBtn = container.querySelector('[data-3d-spin]');
    const resetBtn = container.querySelector('[data-3d-reset]');

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startYaw = prevState.yaw;
    let startPitch = prevState.pitch;

    function applyTransform() {
      if (!rig) return;
      rig.style.transform = `rotateX(${prevState.pitch.toFixed(2)}deg) rotateY(${prevState.yaw.toFixed(2)}deg)`;
      if (sheen) {
        const lightX = 50 + (prevState.yaw / 55) * 35;
        const lightY = 38 - (prevState.pitch / 30) * 25;
        sheen.style.background = `radial-gradient(circle at ${lightX.toFixed(1)}% ${lightY.toFixed(1)}%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.05) 38%, rgba(0,0,0,0.08) 100%)`;
      }
      container._vestiq3dState = prevState;
    }

    function tick() {
      if (prevState.autoSpin && !dragging) {
        prevState.yaw += 0.65;
        if (prevState.yaw > 180) prevState.yaw -= 360;
        applyTransform();
      }
      if (prevState.autoSpin && document.body.contains(rig)) {
        container._vestiq3dRaf = requestAnimationFrame(tick);
      } else {
        container._vestiq3dRaf = null;
      }
    }

    scene.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startYaw = prevState.yaw;
      startPitch = prevState.pitch;
      scene.setPointerCapture(e.pointerId);
      scene.classList.add('is-grabbing');
    });

    scene.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      prevState.yaw = startYaw + dx * 0.45;
      prevState.pitch = Math.max(-28, Math.min(28, startPitch - dy * 0.28));
      applyTransform();
    });

    const stopDrag = e => {
      if (!dragging) return;
      dragging = false;
      scene.classList.remove('is-grabbing');
      try { scene.releasePointerCapture(e.pointerId); } catch {}
    };
    scene.addEventListener('pointerup', stopDrag);
    scene.addEventListener('pointercancel', stopDrag);

    scene.addEventListener('dblclick', () => {
      prevState.yaw = -12;
      prevState.pitch = 5;
      applyTransform();
    });

    spinBtn?.addEventListener('click', () => {
      prevState.autoSpin = !prevState.autoSpin;
      spinBtn.classList.toggle('active', prevState.autoSpin);
      if (prevState.autoSpin && !container._vestiq3dRaf) {
        container._vestiq3dRaf = requestAnimationFrame(tick);
      }
    });

    resetBtn?.addEventListener('click', () => {
      prevState.autoSpin = false;
      prevState.yaw = -12;
      prevState.pitch = 5;
      spinBtn?.classList.remove('active');
      applyTransform();
    });

    applyTransform();
    if (prevState.autoSpin) {
      container._vestiq3dRaf = requestAnimationFrame(tick);
    }
    return prevState;
  }

  function bindCardTilt(cards) {
    cards.forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('pointermove', e => {
        if (card.classList.contains('dragging')) return;
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(700px) rotateX(${(-py * 5.5).toFixed(2)}deg) rotateY(${(px * 6.5).toFixed(2)}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  window.VestIQ3D = {
    mount3DStage,
    bindCardTilt
  };
})();
