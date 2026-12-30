(function () {
  'use strict';

  /* ───────── Theme toggle ───────── */
  var root = document.documentElement;

  /* ───────── Cinematic opening preloader (0% -> 100%) ───────── */
  var loader = document.getElementById('introLoader');
  var loaderCount = document.getElementById('loaderCount');
  var loaderFill = document.getElementById('loaderFill');
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (loader && !prefersReduced) {
    var pct = 0;
    var startTs = performance.now();
    var duration = 950;
    function tickLoader(now) {
      var p = Math.min(1, (now - startTs) / duration);
      var eased = 1 - Math.pow(1 - p, 2.2);
      pct = Math.round(eased * 100);
      if (loaderCount) loaderCount.textContent = pct + '%';
      if (loaderFill) loaderFill.style.width = pct + '%';
      if (p < 1) {
        requestAnimationFrame(tickLoader);
      } else {
        loader.classList.add('is-done');
        document.body.classList.add('is-revealed');
        setTimeout(function () { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 650);
      }
    }
    requestAnimationFrame(tickLoader);
  } else {
    if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
    document.body.classList.add('is-revealed');
  }
  var toggle = document.getElementById('themeToggle');
  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function syncToggle() {
    if (!toggle) return;
    toggle.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      syncToggle();
    });
    syncToggle();
  }

  /* ───────── Mobile menu toggle ───────── */
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');
  function closeMenu() {
    if (!navToggle || !navLinks) return;
    navLinks.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = navLinks.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeMenu();
    });
    document.addEventListener('click', function (e) {
      if (navLinks.classList.contains('is-open') && !navLinks.contains(e.target) && e.target !== navToggle) {
        closeMenu();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ───────── Active section in nav ───────── */
  var links = Array.prototype.slice.call(document.querySelectorAll('#navLinks a'));
  var map = {};
  links.forEach(function (a) {
    var href = a.getAttribute('href');
    if (href && href.charAt(0) === '#') map[href.slice(1)] = a;
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = map[en.target.id];
        if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-32% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* ───────── Toast + copy email ───────── */
  var toast = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }
  var copyBtn = document.getElementById('copyEmail');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = 'rejinkarki28@gmail.com';
      function fallback() {
        var t = document.createElement('textarea');
        t.value = email; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(t);
        showToast(ok ? 'Email address copied' : 'Copy failed. Select the address and copy it.');
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { showToast('Email address copied'); }, fallback);
      } else { fallback(); }
    });
  }

  /* ───────── Certificate viewer ───────── */
  var CERTS = {
    'ethical-hacking': {
      title: 'Cyber Security and Ethical Hacking v2026 (Udemy)',
      img: 'assets/certs/ethical-hacking.jpg',
      verify: 'https://ude.my/UC-30f0172a-863b-44e9-ba84-fa23fdfc7bb0'
    },
    'network-hacking': {
      title: 'Learn Network Hacking From Scratch (Udemy)',
      img: 'assets/certs/network-hacking.jpg',
      verify: 'https://ude.my/UC-d5c7d493-3deb-4f1a-a49e-52a2e074be4f'
    },
    'ibm-skillsbuild': {
      title: 'Level Up Cybersecurity with Generative AI (IBM SkillsBuild)',
      img: 'assets/certs/ibm-skillsbuild.jpg',
      verify: null
    }
  };
  var dlg = document.getElementById('viewer');
  var vImg = document.getElementById('viewerImg');
  var vTitle = document.getElementById('viewerTitle');
  var vFoot = document.getElementById('viewerFoot');
  var lastTrigger = null;

  function openCert(key, trigger) {
    var c = CERTS[key];
    if (!c || !dlg) return;
    lastTrigger = trigger;
    vImg.src = c.img;
    vImg.alt = c.title;
    vTitle.textContent = c.title;
    vFoot.innerHTML = '';
    if (c.verify) {
      var a = document.createElement('a');
      a.className = 'text-link';
      a.href = c.verify; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = 'Verify this certificate online';
      vFoot.appendChild(a);
    }
    document.body.classList.add('is-locked');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  if (dlg) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-cert]'), function (btn) {
      btn.addEventListener('click', function () { openCert(btn.getAttribute('data-cert'), btn); });
    });
    document.getElementById('viewerClose').addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () {
      document.body.classList.remove('is-locked');
      vImg.removeAttribute('src');
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* ───────── Fanned arc projects scroll reveal + filter + detail modal ───────── */
  var arcStage = document.getElementById('arcStage');
  var arcCards = Array.prototype.slice.call(document.querySelectorAll('#projectGrid .arc-card'));
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));

  if (arcStage) {
    if ('IntersectionObserver' in window && !prefersReduced) {
      var aio = new IntersectionObserver(function (entries) {
        if (entries[0] && entries[0].isIntersecting) {
          arcStage.classList.add('is-fanned');
          aio.disconnect();
        }
      }, { threshold: 0.16 });
      aio.observe(arcStage);
    } else {
      arcStage.classList.add('is-fanned');
    }
  }

  if (filterBtns.length && arcCards.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        arcCards.forEach(function (card) {
          card.hidden = !(cat === 'all' || card.getAttribute('data-cat') === cat);
        });
      });
    });
  }

  var PROJECTS = {
    'nexaflow': {
      meta: 'Nexaflow · 2026',
      title: 'AI agents with human approval',
      desc: 'A team of AI agents that researches businesses, drafts outreach and marketing posts, and checks each draft for false claims before a person reviews it. A separate lead-reply agent drafts answers to website enquiries and never sends them itself.',
      points: ['Research, draft, claim check, and human gate workflow', 'Lead-reply agent never sends responses without human review'],
      tags: ['AI agents', 'Claim checking', 'Human approval', 'Nexaflow']
    },
    'phishing': {
      meta: 'Machine learning · Mar to May 2026',
      title: 'Phishing and log anomaly detection',
      desc: 'Trained models to classify phishing emails and flag unusual log activity, using sender patterns, header anomalies and request frequency.',
      points: ['Precision and recall checked against manual review', 'Notes on where AI should support an analyst'],
      tags: ['Python', 'scikit-learn']
    },
    'invoice': {
      meta: 'Automation · Sep 2026',
      title: 'Invoice Automation Suite',
      desc: 'A pipeline that extracts invoice data from PDFs, flags duplicate and high-value invoices, and feeds a dashboard.',
      points: ['SQLite schema and pytest suite', 'All 20 sample invoices parsed and validated'],
      tags: ['Python', 'pdfplumber', 'SQLite', 'pytest']
    },
    'log-analyzer': {
      meta: 'Security tool · Sep 2026',
      title: 'Security Log Analyzer',
      desc: 'Parses OpenSSH authentication logs and flags brute-force attempts, credential stuffing and watchlisted IP addresses.',
      points: ['Sliding-window thresholds, explainable rules', '10 automated tests for edge cases'],
      tags: ['Python', 'pytest']
    },
    'siem': {
      meta: 'Security lab · Feb to Apr 2026',
      title: 'Home-lab SIEM and log monitoring',
      desc: 'Wazuh deployed across two networked virtual machines to centralise and monitor system events.',
      points: ['Simulated attacks, each alert checked against source IPs and timestamps', 'Reusable incident write-up template'],
      tags: ['Wazuh', 'Virtual machines']
    }
  };

  var pm = document.getElementById('projectModal');
  var pmMeta = document.getElementById('pmMeta');
  var pmTitle = document.getElementById('pmTitle');
  var pmDesc = document.getElementById('pmDesc');
  var pmList = document.getElementById('pmList');
  var pmTags = document.getElementById('pmTags');
  var pmTrigger = null;

  if (pm) {
    arcCards.forEach(function (card) {
      card.addEventListener('click', function () {
        var data = PROJECTS[card.getAttribute('data-project')];
        if (!data) return;
        pmTrigger = card;
        pmMeta.textContent = data.meta;
        pmTitle.textContent = data.title;
        pmDesc.textContent = data.desc;
        pmList.innerHTML = '';
        data.points.forEach(function (pt) {
          var li = document.createElement('li'); li.textContent = pt; pmList.appendChild(li);
        });
        pmTags.innerHTML = '';
        data.tags.forEach(function (tg) {
          var li = document.createElement('li'); li.textContent = tg; pmTags.appendChild(li);
        });
        document.body.classList.add('is-locked');
        if (pm.showModal) pm.showModal(); else pm.setAttribute('open', '');
      });
    });
    document.getElementById('pmClose').addEventListener('click', function () { pm.close ? pm.close() : pm.removeAttribute('open'); });
    pm.addEventListener('click', function (e) { if (e.target === pm) pm.close(); });
    pm.addEventListener('close', function () {
      document.body.classList.remove('is-locked');
      if (pmTrigger) pmTrigger.focus();
    });
  }

  /* ───────── Opposite 3D parallax for REJIN / KARKI background name ───────── */
  var heroSection = document.getElementById('top');
  var bnTop = document.querySelector('.hero-backdrop-name .bn-top');
  var bnBot = document.querySelector('.hero-backdrop-name .bn-bottom');
  if (heroSection && bnTop && bnBot && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReduced) {
    setTimeout(function () { document.body.classList.add('is-hero-active'); }, 2200);
    heroSection.addEventListener('pointermove', function (e) {
      var r = heroSection.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      bnTop.style.setProperty('--p1x', (-nx * 36).toFixed(1) + 'px');
      bnTop.style.setProperty('--p1y', (-ny * 20).toFixed(1) + 'px');
      bnBot.style.setProperty('--p2x', (nx * 36).toFixed(1) + 'px');
      bnBot.style.setProperty('--p2y', (ny * 20).toFixed(1) + 'px');
    });
    heroSection.addEventListener('pointerleave', function () {
      bnTop.style.setProperty('--p1x', '0px');
      bnTop.style.setProperty('--p1y', '0px');
      bnBot.style.setProperty('--p2x', '0px');
      bnBot.style.setProperty('--p2y', '0px');
    });
  }

  /* ───────── Bold 3D tilt (mouse only, off for reduced motion) ───────── */
  var canTilt = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
                !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canTilt) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tilt]'), function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 8;
      var zone = el.closest('[data-tilt-zone]') || el;
      var frame = null;
      function move(e) {
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(function () {
          var r = zone.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          el.style.setProperty('--ry', ((px - 0.5) * 2 * max).toFixed(2) + 'deg');
          el.style.setProperty('--rx', ((0.5 - py) * 2 * max).toFixed(2) + 'deg');
          var er = el.getBoundingClientRect();
          el.style.setProperty('--gx', (e.clientX - er.left) + 'px');
          el.style.setProperty('--gy', (e.clientY - er.top) + 'px');
          el.classList.add('is-tilting');
        });
      }
      function leave() {
        if (frame) cancelAnimationFrame(frame);
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.classList.remove('is-tilting');
      }
      zone.addEventListener('pointermove', move);
      zone.addEventListener('pointerleave', leave);
    });
  }
})();
