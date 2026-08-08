/* ============================================================
   BOB DUNBAR — interactions
   1) Three.js molten obsidian orb + drifting embers (hero)
   2) 3D-tilt album covers · scroll reveals · counters
   3) nav · mobile menu · form. Respects reduced motion.
   ============================================================ */
(function () {
  'use strict';
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. HERO — the forge
     --------------------------------------------------------- */
  function initForge() {
    var hero = document.getElementById('hero');
    var canvas = document.getElementById('forge');
    if (!hero || !canvas || !window.THREE) { if (hero) hero.classList.add('no-webgl'); return; }

    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { hero.classList.add('no-webgl'); return; }
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(50, 2, 0.1, 100);
    camera.position.set(0, 0, 6);

    var group = new THREE.Group();
    scene.add(group);

    // craggy obsidian orb
    function noise(x, y, z) {
      return Math.sin(x * 1.5 + y * 0.7) * 0.5 + Math.sin(y * 1.9 + z * 1.3) * 0.3 +
             Math.sin(z * 2.3 + x * 1.1) * 0.2 + Math.sin((x + y + z) * 3.1) * 0.14;
    }
    var geo = new THREE.IcosahedronGeometry(2.15, 5);
    var p = geo.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      var d = 1 + noise(v.x, v.y, v.z) * 0.16;
      v.multiplyScalar(d);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    var mat = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: 0.82, metalness: 0.42, emissive: 0x24090a, emissiveIntensity: 0.55, flatShading: true });
    var orb = new THREE.Mesh(geo, mat);
    group.add(orb);

    // lighting: molten key + amber rim + cool fill
    var key = new THREE.PointLight(0xff6a1a, 2.4, 0);
    key.position.set(4.5, 3, 4);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xffc24b, 1.35);
    rim.position.set(-4, 1.5, -3);
    scene.add(rim);
    scene.add(new THREE.AmbientLight(0x20222e, 0.7));
    var crimson = new THREE.PointLight(0xe01e37, 1.1, 0);
    crimson.position.set(-2, -3, 2);
    scene.add(crimson);

    // drifting embers
    var EM = 260;
    var eGeo = new THREE.BufferGeometry();
    var ePos = new Float32Array(EM * 3), eVel = new Float32Array(EM);
    for (var e = 0; e < EM; e++) {
      ePos[e * 3] = (Math.random() - 0.5) * 9;
      ePos[e * 3 + 1] = (Math.random() - 0.5) * 8;
      ePos[e * 3 + 2] = (Math.random() - 0.5) * 5;
      eVel[e] = 0.004 + Math.random() * 0.01;
    }
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    var eMat = new THREE.PointsMaterial({ color: 0xff7a2a, size: 0.06, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    var embers = new THREE.Points(eGeo, eMat);
    scene.add(embers);

    function layout() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      if (camera.aspect < 0.95) { group.position.set(0, 0.6, 0); group.scale.setScalar(0.82); }
      else { group.position.set(2.05, 0.1, 0); group.scale.setScalar(1); }
    }
    layout();
    window.addEventListener('resize', layout);

    var mx = 0, my = 0, tmx = 0, tmy = 0, scrollF = 0;
    window.addEventListener('pointermove', function (ev) {
      tmx = (ev.clientX / window.innerWidth - 0.5);
      tmy = (ev.clientY / window.innerHeight - 0.5);
    }, { passive: true });

    function frame(dr) {
      // embers rise
      var ap = eGeo.attributes.position;
      for (var i = 0; i < EM; i++) {
        var y = ap.getY(i) + eVel[i];
        if (y > 4.2) { y = -4.2; ap.setX(i, (Math.random() - 0.5) * 9); }
        ap.setY(i, y);
      }
      ap.needsUpdate = true;
      embers.rotation.y += 0.0006;

      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      orb.rotation.y += 0.0016;
      group.rotation.y = mx * 0.5 + scrollF * 0.6;
      group.rotation.x = my * 0.4;
      renderer.render(scene, camera);
    }

    if (REDUCE) { frame(0); window.addEventListener('resize', function () { frame(0); }); return; }

    var raf = 0, running = false;
    function loop() {
      raf = requestAnimationFrame(loop);
      var rect = hero.getBoundingClientRect();
      scrollF = Math.min(Math.max(-rect.top / (rect.height || 1), 0), 1);
      frame();
    }
    function start() { if (!running) { running = true; loop(); } }
    function stop() { if (running) { running = false; cancelAnimationFrame(raf); } }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (x) { x.isIntersecting ? start() : stop(); }); }, { threshold: 0 }).observe(hero);
    } else { start(); }
    window.addEventListener('pagehide', function () { stop(); geo.dispose(); mat.dispose(); eGeo.dispose(); eMat.dispose(); renderer.dispose(); });
  }

  /* ---------------------------------------------------------
     2. 3D-tilt album covers
     --------------------------------------------------------- */
  function initTilt() {
    if (REDUCE) return;
    var cards = document.querySelectorAll('[data-tilt]');
    cards.forEach(function (card) {
      var art = card.querySelector('.disc-art');
      if (!art) return;
      card.addEventListener('pointermove', function (ev) {
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width - 0.5;
        var py = (ev.clientY - r.top) / r.height - 0.5;
        art.style.transform = 'rotateY(' + (px * 16) + 'deg) rotateX(' + (-py * 16) + 'deg) translateZ(0)';
      });
      card.addEventListener('pointerleave', function () { art.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     3. reveals + counters
     --------------------------------------------------------- */
  function reveal(scope, stagger) {
    var items = scope.querySelectorAll('[data-a]');
    for (var i = 0; i < items.length; i++) {
      if (!REDUCE && stagger) items[i].style.transitionDelay = (i * 70) + 'ms';
      items[i].classList.add('in');
    }
  }
  function count(scope) {
    var nums = scope.querySelectorAll('[data-count]');
    for (var i = 0; i < nums.length; i++) {
      (function (el) {
        if (el.dataset.done) return; el.dataset.done = '1';
        var to = parseFloat(el.dataset.count);
        if (REDUCE) { el.textContent = to; return; }
        var start = null, dur = 1100;
        function step(ts) {
          if (start === null) start = ts;
          var q = Math.min((ts - start) / dur, 1);
          el.textContent = Math.round(to * (1 - Math.pow(1 - q, 3)));
          if (q < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      })(nums[i]);
    }
  }
  function initReveals() {
    var hero = document.querySelector('.hero');
    if (hero) reveal(hero, true);
    var sections = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      sections.forEach(function (s) { reveal(s, false); count(s); }); return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { reveal(en.target, true); count(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------------------------------------------------------
     4. nav · progress · menu · form · year
     --------------------------------------------------------- */
  function initChrome() {
    var nav = document.getElementById('nav');
    var progress = document.querySelector('[data-progress]');
    var doc = document.documentElement;
    function onScroll() {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 10);
      if (progress) { var max = doc.scrollHeight - doc.clientHeight; progress.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')'; }
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    var toggle = document.getElementById('navToggle'), menu = document.getElementById('mobileMenu');
    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });
      menu.addEventListener('click', function (ev) { if (ev.target.closest('a')) { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); } });
    }

    var form = document.getElementById('quoteForm');
    if (form) {
      var status = form.querySelector('[data-status]');
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var name = form.name.value.trim(), email = form.email.value.trim(), need = form.need.value, details = form.details.value.trim();
        var emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), ok = true;
        form.name.classList.toggle('invalid', !name); if (!name) ok = false;
        form.email.classList.toggle('invalid', !emailOk); if (!emailOk) ok = false;
        if (!ok) { status.textContent = 'Add your name and a valid email.'; status.classList.add('is-error'); return; }
        status.classList.remove('is-error'); status.textContent = 'Opening your email app…';
        var subject = encodeURIComponent('Project — ' + need);
        var body = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\nNeed: ' + need + '\n\n' + (details || 'The project: '));
        window.location.href = 'mailto:bob@bobdunbarmusic.com?subject=' + subject + '&body=' + body;
      });
    }
    var year = document.querySelector('[data-year]');
    if (year) year.textContent = new Date().getFullYear();
  }

  function boot() { initChrome(); initForge(); initTilt(); initReveals(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
