/* Subtle architectural drafting arcs in hero background (zero black, zero gradients, CSP-safe) */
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
    return root.getAttribute('data-theme') === 'dark';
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

  var mx = 0, my = 0, tx = 0, ty = 0;
  hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; });

  var rafId = null, isVisible = true;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    var dark = isDark();
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;

    var crimson = dark ? 'rgba(91, 155, 240, 0.22)' : 'rgba(200, 35, 51, 0.14)';
    var gold = dark ? 'rgba(232, 185, 89, 0.20)' : 'rgba(184, 132, 30, 0.18)';

    var cx = width * 0.5 + mx * 12;
    var cy = height * 0.52 + my * 8;
    var radius = Math.min(width, height) * 0.39;

    ctx.strokeStyle = crimson;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI * 0.84, Math.PI * 0.18);
    ctx.stroke();

    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.16, Math.PI * 0.08, Math.PI * 0.88);
    ctx.stroke();

    if (!reduced && isVisible) {
      rafId = requestAnimationFrame(draw);
    }
  }

  resize();
  window.addEventListener('resize', function () { resize(); draw(); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      isVisible = !!(entries[0] && entries[0].isIntersecting);
      if (isVisible && !reduced) {
        if (rafId) cancelAnimationFrame(rafId);
        draw();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }, { threshold: 0.01 });
    io.observe(hero);
  }

  var mo = new MutationObserver(function () { draw(); });
  mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  draw();
})();
