/* ==========================================================================
   Sumit Gifts — Hero Three.js Scene
   Floating gift box, ceramic mug, cricket bat, and shuttlecock with crisp
   neo-brutalist outlines reacting smoothly to cursor movement.
   ========================================================================== */

(function (global) {
  'use strict';

  function addOutline(mesh, THREE, color) {
    if (!mesh.geometry) return;
    var edges = new THREE.EdgesGeometry(mesh.geometry, 28);
    var line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: color || 0x111111, linewidth: 1 })
    );
    mesh.add(line);
  }

  function makeMat(THREE, hex) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.45,
      metalness: 0.05
    });
  }

  function buildGiftBox(THREE) {
    var group = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.92, 1.15), makeMat(THREE, 0x1e40af));
    addOutline(body, THREE);
    group.add(body);

    var ribbonX = new THREE.Mesh(new THREE.BoxGeometry(1.19, 0.95, 0.24), makeMat(THREE, 0xffe135));
    addOutline(ribbonX, THREE);
    group.add(ribbonX);

    var ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 1.19), makeMat(THREE, 0xffe135));
    addOutline(ribbonZ, THREE);
    group.add(ribbonZ);

    var lid = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 1.28), makeMat(THREE, 0xffffff));
    lid.position.y = 0.56;
    addOutline(lid, THREE);
    group.add(lid);

    var bowMat = makeMat(THREE, 0xa83e1b);
    var bowGeo = new THREE.TorusGeometry(0.2, 0.075, 10, 20);
    var bowL = new THREE.Mesh(bowGeo, bowMat);
    bowL.position.set(-0.2, 0.78, 0);
    bowL.rotation.set(0.3, 0.4, 0.5);
    group.add(bowL);

    var bowR = new THREE.Mesh(bowGeo, bowMat);
    bowR.position.set(0.2, 0.78, 0);
    bowR.rotation.set(-0.3, -0.4, -0.5);
    group.add(bowR);

    group.position.set(-1.35, 0.35, 0.25);
    group.rotation.set(0.25, 0.55, -0.14);
    return group;
  }

  function buildMug(THREE) {
    var group = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 1.05, 24), makeMat(THREE, 0xffffff));
    addOutline(body, THREE);
    group.add(body);

    var printBand = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.54, 0.52, 24, 1, true), makeMat(THREE, 0x15803d));
    printBand.position.y = -0.02;
    group.add(printBand);

    var coffee = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), makeMat(THREE, 0x422514));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.48;
    group.add(coffee);

    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 10, 20, Math.PI * 1.2), makeMat(THREE, 0xffe135));
    handle.position.set(0.52, 0.02, 0);
    handle.rotation.z = -Math.PI * 0.6;
    group.add(handle);

    group.position.set(1.38, -0.45, 0.55);
    group.rotation.set(0.2, -0.65, 0.16);
    return group;
  }

  function buildCricketBat(THREE) {
    var group = new THREE.Group();
    var blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.75, 0.18), makeMat(THREE, 0xf2c887));
    addOutline(blade, THREE);
    group.add(blade);

    var sticker = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.2), makeMat(THREE, 0x111111));
    sticker.position.y = 0.22;
    group.add(sticker);

    var toe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.2), makeMat(THREE, 0x111111));
    toe.position.y = -0.86;
    group.add(toe);

    var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.9, 14), makeMat(THREE, 0x1e40af));
    handle.position.y = 1.28;
    addOutline(handle, THREE);
    group.add(handle);

    var ring = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 14), makeMat(THREE, 0xffe135));
    ring.position.y = 1.05;
    group.add(ring);

    group.position.set(0.15, 0.05, -0.5);
    group.rotation.set(0.12, -0.3, -0.52);
    return group;
  }

  function buildShuttlecock(THREE) {
    var group = new THREE.Group();
    var cork = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), makeMat(THREE, 0xffe135));
    cork.position.y = -0.32;
    group.add(cork);

    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.12, 16), makeMat(THREE, 0x1e40af));
    band.position.y = -0.18;
    addOutline(band, THREE);
    group.add(band);

    var skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.22, 0.72, 14, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.6 })
    );
    skirt.position.y = 0.2;
    addOutline(skirt, THREE);
    group.add(skirt);

    group.position.set(-0.22, -1.05, 0.85);
    group.rotation.set(0.35, 0.4, 0.58);
    return group;
  }

  function init() {
    var canvas = document.getElementById('hero-3d-canvas');
    var stage = document.getElementById('hero-stage');
    var hint = document.getElementById('hero-stage-hint');
    if (!canvas || !stage || !global.THREE) return;

    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      if (hint) hint.hidden = true;
      return;
    }

    var THREE = global.THREE;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    } catch (e) {
      // WebGL unavailable — keep crisp SVG fallback visible
      if (hint) hint.hidden = true;
      return;
    }

    var width = stage.clientWidth || 480;
    var height = stage.clientHeight || 360;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0.15, 6.4);

    // Crisp Studio Lighting
    var ambient = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambient);

    var dirMain = new THREE.DirectionalLight(0xffffff, 0.85);
    dirMain.position.set(4, 6, 6);
    scene.add(dirMain);

    var dirRim = new THREE.DirectionalLight(0xffe135, 0.45);
    dirRim.position.set(-5, -2, 3);
    scene.add(dirRim);

    // Root parallax group
    var root = new THREE.Group();
    scene.add(root);

    var gift = buildGiftBox(THREE);
    var mug = buildMug(THREE);
    var bat = buildCricketBat(THREE);
    var shuttle = buildShuttlecock(THREE);

    // Floating Neo-Brutalist Confetti Chips
    var chips = [];
    var chipColors = [0xffe135, 0x1e40af, 0x15803d, 0xa83e1b];
    for (var i = 0; i < 8; i++) {
      var chip = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.2, 0.08),
        makeMat(THREE, chipColors[i % chipColors.length])
      );
      addOutline(chip, THREE);
      var angle = (i / 8) * Math.PI * 2;
      chip.position.set(Math.cos(angle) * 2.15, Math.sin(angle) * 1.3, (i % 2 === 0 ? -0.9 : 0.7));
      chip.userData.baseY = chip.position.y;
      chip.userData.phase = i * 0.9;
      root.add(chip);
      chips.push(chip);
    }

    root.add(gift, mug, bat, shuttle);
    stage.classList.add('has-3d');

    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    var onMove = function (e) {
      var rect = stage.getBoundingClientRect();
      var cx = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX) - rect.left;
      var cy = (e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY) - rect.top;
      pointer.tx = ((cx / Math.max(rect.width, 1)) - 0.5) * 2;
      pointer.ty = ((cy / Math.max(rect.height, 1)) - 0.5) * 2;
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', function () {
      pointer.tx = 0;
      pointer.ty = 0;
    });

    var onResize = function () {
      var w = stage.clientWidth || 480;
      var h = stage.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    global.addEventListener('resize', onResize, { passive: true });

    var isVisible = true;
    if ('IntersectionObserver' in global) {
      var io = new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      io.observe(stage);
    }

    var clock = new THREE.Clock();
    var rafId = null;

    function animate() {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      var t = clock.getElapsedTime();
      pointer.x += (pointer.tx - pointer.x) * 0.07;
      pointer.y += (pointer.ty - pointer.y) * 0.07;

      root.rotation.y = pointer.x * 0.36;
      root.rotation.x = pointer.y * 0.22;

      gift.position.y = 0.35 + Math.sin(t * 1.4) * 0.14;
      gift.rotation.y = 0.55 + t * 0.28;

      mug.position.y = -0.45 + Math.cos(t * 1.65 + 1.0) * 0.12;
      mug.rotation.y = -0.65 + Math.sin(t * 0.7) * 0.3;

      bat.position.y = 0.05 + Math.sin(t * 1.15 + 2.0) * 0.11;
      bat.rotation.z = -0.52 + Math.cos(t * 0.85) * 0.12;

      shuttle.position.y = -0.95 + Math.sin(t * 2.05) * 0.15;
      shuttle.rotation.y = 0.4 + t * 0.45;

      chips.forEach(function (c) {
        c.position.y = c.userData.baseY + Math.sin(t * 1.8 + c.userData.phase) * 0.1;
        c.rotation.x = t * 0.7 + c.userData.phase;
        c.rotation.y = t * 0.9 + c.userData.phase;
      });

      renderer.render(scene, camera);
    }

    animate();

    global.addEventListener('beforeunload', function () {
      if (rafId) cancelAnimationFrame(rafId);
      renderer.dispose();
    });
  }

  global.SUMIT_HERO_3D = { init: init };
})(window);
