(() => {
  'use strict';

  /**
   * Three.js WebGL 3D Garment & Dummy Turntable Engine
   * (with automatic CSS 3D perspective fallback when WebGL/Three.js is unavailable).
   */

  function svgToCanvasTexture(THREE, svgMarkup, isDummy) {
    return new Promise((resolve, reject) => {
      // Ensure explicit width/height attributes on <svg> so Image rasterizes crisply
      const viewBox = isDummy ? '0 0 320 560' : '0 0 320 380';
      const pxW = 640;
      const pxH = isDummy ? 1120 : 760;
      const prepared = svgMarkup.replace(
        '<svg ',
        `<svg xmlns="http://www.w3.org/2000/svg" width="${pxW}" height="${pxH}" `
      );
      const svgWithVb = prepared.includes('viewBox=')
        ? prepared
        : prepared.replace('<svg ', `<svg viewBox="${viewBox}" `);

      const blob = new Blob([svgWithVb], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = pxW;
        canvas.height = pxH;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, pxW, pxH);
        ctx.drawImage(img, 0, 0, pxW, pxH);
        URL.revokeObjectURL(url);

        const tex = new THREE.CanvasTexture(canvas);
        tex.encoding = THREE.sRGBEncoding || THREE.LinearEncoding;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      };
      img.onerror = err => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  function createCurvedGarmentGeometry(THREE, width, height) {
    const geo = new THREE.PlaneGeometry(width, height, 28, 18);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / (width / 2); // -1..1
      const ny = y / (height / 2); // -1..1
      // Gentle sculptural 3D torso/drape curvature
      const arch = Math.cos(nx * Math.PI * 0.48) * 0.34;
      const drape = Math.sin(ny * Math.PI) * 0.05;
      pos.setZ(i, arch + drape - 0.12);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function mountThreeJSStage(container, svgMarkup, options = {}) {
    const THREE = window.THREE;
    const isDummy = Boolean(options.isDummy);
    const prevState = container._vestiq3dState || {
      yaw: options.initialYaw ?? -0.28,
      pitch: options.initialPitch ?? 0.08,
      zoom: 1,
      autoSpin: options.autoSpin ?? false
    };

    // Clean up any previous WebGL loop/renderer on this container
    if (typeof container._vestiq3dCleanup === 'function') {
      container._vestiq3dCleanup();
    }

    container.innerHTML = `
      <div class="stage3d-viewport ${isDummy ? 'is-dummy' : 'is-garment'}">
        <div class="stage3d-hud">
          <span class="stage3d-badge">3D WEBGL · Drag to orbit</span>
          <div class="stage3d-controls">
            <button type="button" class="stage3d-btn ${prevState.autoSpin ? 'active' : ''}" data-3d-spin title="Toggle 360° turntable spin">↻ Spin</button>
            <button type="button" class="stage3d-btn" data-3d-reset title="Reset 3D angle">⟲</button>
          </div>
        </div>
        <div class="stage3d-scene stage3d-webgl-host" data-3d-scene></div>
      </div>
    `;

    const host = container.querySelector('[data-3d-scene]');
    const spinBtn = container.querySelector('[data-3d-spin]');
    const resetBtn = container.querySelector('[data-3d-reset]');

    const width = Math.max(200, host.clientWidth || (isDummy ? 220 : 300));
    const height = Math.max(260, host.clientHeight || (isDummy ? 330 : 340));

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return null; // Fallback to CSS 3D
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, isDummy ? 0.15 : 0.05, isDummy ? 5.6 : 4.3);

    // 3-point studio lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 0.72);
    keyLight.position.set(2.5, 4, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xa3bfa5, 0.55, 14);
    rimLight.position.set(-3, 2, -2);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const meshW = isDummy ? 2.0 : 2.2;
    const meshH = isDummy ? 3.5 : 2.6;
    const frontGeo = createCurvedGarmentGeometry(THREE, meshW, meshH);
    const backGeo = createCurvedGarmentGeometry(THREE, meshW, meshH);

    const frontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.FrontSide
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3cb,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.8,
      metalness: 0.02,
      side: THREE.BackSide
    });

    const frontMesh = new THREE.Mesh(frontGeo, frontMat);
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.position.z = -0.04;
    if (isDummy) {
      frontMesh.position.y = 0.16;
      backMesh.position.y = 0.16;
    }
    rootGroup.add(frontMesh);
    rootGroup.add(backMesh);

    const disposables = [frontGeo, backGeo, frontMat, backMat];

    if (isDummy) {
      const accentHex = getComputedStyle(document.documentElement).getPropertyValue('--green').trim() || '#526b56';
      const discGeo = new THREE.CylinderGeometry(1.12, 1.24, 0.12, 48);
      const discMat = new THREE.MeshStandardMaterial({ color: 0xeae7de, roughness: 0.45, metalness: 0.08 });
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.y = -1.65;
      rootGroup.add(disc);

      const ringGeo = new THREE.TorusGeometry(1.14, 0.025, 16, 64);
      const ringMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.35 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -1.58;
      rootGroup.add(ring);

      disposables.push(discGeo, discMat, ringGeo, ringMat);
    }

    let currentTex = null;
    svgToCanvasTexture(THREE, svgMarkup, isDummy)
      .then(tex => {
        if (!disposed) {
          currentTex = tex;
          frontMat.map = tex;
          frontMat.needsUpdate = true;
          backMat.map = tex;
          backMat.needsUpdate = true;
        } else {
          tex.dispose();
        }
      })
      .catch(() => {});

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startYaw = prevState.yaw;
    let startPitch = prevState.pitch;
    let disposed = false;
    let rafId = null;

    host.addEventListener('pointerdown', e => {
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startYaw = prevState.yaw;
      startPitch = prevState.pitch;
      host.setPointerCapture(e.pointerId);
      host.classList.add('is-grabbing');
    });

    host.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      prevState.yaw = startYaw + dx * 0.012;
      prevState.pitch = Math.max(-0.5, Math.min(0.5, startPitch + dy * 0.007));
      container._vestiq3dState = prevState;
    });

    const stopDrag = e => {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('is-grabbing');
      try { host.releasePointerCapture(e.pointerId); } catch {}
    };
    host.addEventListener('pointerup', stopDrag);
    host.addEventListener('pointercancel', stopDrag);

    host.addEventListener('wheel', e => {
      e.preventDefault();
      prevState.zoom = Math.max(0.75, Math.min(1.45, prevState.zoom - e.deltaY * 0.001));
      container._vestiq3dState = prevState;
    }, { passive: false });

    host.addEventListener('dblclick', () => {
      prevState.yaw = -0.22;
      prevState.pitch = 0.08;
      prevState.zoom = 1;
      container._vestiq3dState = prevState;
    });

    spinBtn?.addEventListener('click', () => {
      prevState.autoSpin = !prevState.autoSpin;
      spinBtn.classList.toggle('active', prevState.autoSpin);
      container._vestiq3dState = prevState;
    });

    resetBtn?.addEventListener('click', () => {
      prevState.autoSpin = false;
      prevState.yaw = -0.22;
      prevState.pitch = 0.08;
      prevState.zoom = 1;
      spinBtn?.classList.remove('active');
      container._vestiq3dState = prevState;
    });

    const resizeObs = new ResizeObserver(() => {
      if (disposed) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w > 20 && h > 20) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObs.observe(host);

    const clock = new THREE.Clock();
    function renderLoop() {
      if (disposed || !document.body.contains(renderer.domElement)) {
        cleanup();
        return;
      }
      const dt = clock.getDelta();
      if (prevState.autoSpin && !dragging) {
        prevState.yaw += dt * 0.9;
      }
      // Subtle floating levitation
      const t = clock.elapsedTime;
      rootGroup.position.y = Math.sin(t * 1.8) * 0.035;
      rootGroup.rotation.y += (prevState.yaw - rootGroup.rotation.y) * 0.16;
      rootGroup.rotation.x += (prevState.pitch - rootGroup.rotation.x) * 0.16;
      rootGroup.scale.setScalar(prevState.zoom);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    }

    function cleanup() {
      if (disposed) return;
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      if (currentTex) currentTex.dispose();
      disposables.forEach(d => d.dispose?.());
      renderer.dispose();
    }

    container._vestiq3dCleanup = cleanup;
    container._vestiq3dState = prevState;
    rafId = requestAnimationFrame(renderLoop);
    return prevState;
  }

  /* Fallback CSS 3D Volumetric Stage when Three.js / WebGL isn't loaded */
  function mountCSS3DStage(container, innerSvg, options = {}) {
    const isDummy = Boolean(options.isDummy);
    const prevState = container._vestiq3dState || {
      yaw: options.initialYaw ?? -14,
      pitch: options.initialPitch ?? 6,
      autoSpin: options.autoSpin ?? false
    };

    if (typeof container._vestiq3dCleanup === 'function') {
      container._vestiq3dCleanup();
    }

    container.innerHTML = `
      <div class="stage3d-viewport ${isDummy ? 'is-dummy' : 'is-garment'}">
        <div class="stage3d-hud">
          <span class="stage3d-badge">3D VIEW · Drag to rotate</span>
          <div class="stage3d-controls">
            <button type="button" class="stage3d-btn ${prevState.autoSpin ? 'active' : ''}" data-3d-spin>↻ Spin</button>
            <button type="button" class="stage3d-btn" data-3d-reset>⟲</button>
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
    let rafId = null;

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
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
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
      prevState.yaw = startYaw + (e.clientX - startX) * 0.45;
      prevState.pitch = Math.max(-28, Math.min(28, startPitch - (e.clientY - startY) * 0.28));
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

    spinBtn?.addEventListener('click', () => {
      prevState.autoSpin = !prevState.autoSpin;
      spinBtn.classList.toggle('active', prevState.autoSpin);
      if (prevState.autoSpin && !rafId) rafId = requestAnimationFrame(tick);
    });

    resetBtn?.addEventListener('click', () => {
      prevState.autoSpin = false;
      prevState.yaw = -12;
      prevState.pitch = 5;
      spinBtn?.classList.remove('active');
      applyTransform();
    });

    container._vestiq3dCleanup = () => { if (rafId) cancelAnimationFrame(rafId); };
    applyTransform();
    if (prevState.autoSpin) rafId = requestAnimationFrame(tick);
    return prevState;
  }

  function mount3DStage(container, innerSvg, options = {}) {
    if (!container) return null;
    if (typeof window.THREE !== 'undefined') {
      const result = mountThreeJSStage(container, innerSvg, options);
      if (result) return result;
    }
    return mountCSS3DStage(container, innerSvg, options);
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
