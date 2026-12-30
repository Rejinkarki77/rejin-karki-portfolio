/* Subtle drifting crimson embers & volumetric portrait glow (zero deps, CSP-safe) */
(function () {
  'use strict';

  var canvas = document.getElementById('scene3d');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var hero = canvas.closest('.hero');
  if (!hero) return;

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return true;
  }

  var width = 0, height = 0, dpr = 1;
  function resize() {
    var r = hero.getBoundingClientRect();
    width = Math.max(320, r.width);
    height = Math.max(420, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  var particles = [];
  for (var i = 0; i < 48; i++) {
    particles.push({
      x: Math.random(),
      y: Math.random(),
      z: 0.3 + Math.random() * 0.85,
      r: 0.9 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.00014,
      vy: -0.00018 - Math.random() * 0.00038,
      alpha: 0.2 + Math.random() * 0.52,
      phase: Math.random() * Math.PI * 2
    });
  }

  var mx = 0, my = 0, tx = 0, ty = 0;
  hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; });

  var rafId = null, isVisible = true, t = 0;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    var dark = isDark();
    mx += (tx - mx) * 0.05;
    my += (ty - my) * 0.05;

    var rgb = dark ? '230, 57, 70' : '200, 35, 51';
    var gold = dark ? '233, 180, 76' : '184, 132, 30';

    /* Crisp drifting crimson + champagne-gold dust particles (no hazy blur) */
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (!reduced) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -0.04) { p.y = 1.04; p.x = Math.random(); }
        if (p.x < -0.04) p.x = 1.04;
        if (p.x > 1.04) p.x = -0.04;
      }
      var px = p.x * width + mx * 28 * p.z;
      var py = p.y * height + my * 18 * p.z;
      var twinkle = 0.7 + Math.sin(t * 2 + p.phase) * 0.3;
      var a = p.alpha * twinkle * (dark ? 0.75 : 0.35);
      var col = (i % 3 === 0) ? gold : rgb;

      ctx.beginPath();
      ctx.fillStyle = 'rgba(' + col + ', ' + a.toFixed(3) + ')';
      ctx.arc(px, py, p.r * p.z, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reduced && isVisible) {
      t += 0.015;
      rafId = requestAnimationFrame(draw);
    }
  }

  resize();
  window.addEventListener('resize', function () { resize(); if (reduced) draw(); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      isVisible = !!(entries[0] && entries[0].isIntersecting);
      if (isVisible && !reduced) { if (rafId) cancelAnimationFrame(rafId); draw(); }
      else if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    }, { threshold: 0.01 });
    io.observe(hero);
  }

  var mo = new MutationObserver(function () { if (reduced) draw(); });
  mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  draw();
})();
