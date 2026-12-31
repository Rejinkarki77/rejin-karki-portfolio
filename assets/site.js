(function () {
  'use strict';

  var root = document.documentElement;
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── Loading Screen -> Shared-Element FLIP Morph into Hero ───────── */
  var loader = document.getElementById('introLoader');
  var loaderCount = document.getElementById('loaderCount');
  var loaderFill = document.getElementById('loaderFill');
  var ghostFirst = document.getElementById('loaderGhostFirst');
  var ghostLast = document.getElementById('loaderGhostLast');
  var heroFirst = document.getElementById('heroNameFirst');
  var heroLast = document.getElementById('heroNameLast');

  function pinWordToAnchor(heroEl, anchorEl) {
    if (!heroEl || !anchorEl) return;
    heroEl.style.transition = 'none';
    heroEl.style.transform = 'none';
    var hr = heroEl.getBoundingClientRect();
    var ar = anchorEl.getBoundingClientRect();
    if (!hr.width || !ar.width) return;
    var dx = ar.left - hr.left;
    var dy = ar.top - hr.top;
    var scale = ar.width / hr.width;
    heroEl.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0) scale(' + scale.toFixed(4) + ')';
  }

  var canMorph = loader && ghostFirst && ghostLast && heroFirst && heroLast && !prefersReduced && window.scrollY < 80;

  if (canMorph) {
    document.body.classList.add('is-loading');

    /* Wait for fonts or next frame so metrics match Fraunces accurately */
    var alignLogo = function () {
      if (!document.body.classList.contains('is-loading')) return;
      pinWordToAnchor(heroFirst, ghostFirst);
      pinWordToAnchor(heroLast, ghostLast);
    };
    alignLogo();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(alignLogo);
    }
    window.addEventListener('resize', alignLogo);

    var startTs = performance.now();
    var duration = 880;
    function tickLoader(now) {
      var p = Math.min(1, (now - startTs) / duration);
      var eased = 1 - Math.pow(1 - p, 2.2);
      var pct = Math.round(eased * 100);
      if (loaderCount) loaderCount.textContent = pct + '%';
      if (loaderFill) loaderFill.style.width = pct + '%';
      if (p < 1) {
        requestAnimationFrame(tickLoader);
      } else {
        /* Release FLIP transforms so Rejin & Karki glide smoothly into hero anatomy positions */
        window.removeEventListener('resize', alignLogo);
        void heroFirst.offsetWidth;
        document.body.classList.remove('is-loading');
        document.body.classList.add('is-morphing');
        loader.classList.add('is-fading');

        heroFirst.style.transition = '';
        heroLast.style.transition = '';
        heroFirst.style.transform = '';
        heroLast.style.transform = '';

        setTimeout(function () {
          document.body.classList.remove('is-morphing');
          document.body.classList.add('is-revealed', 'is-hero-active');
          if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
        }, 1120);
      }
    }
    requestAnimationFrame(tickLoader);
  } else {
    if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
    document.body.classList.add('is-revealed', 'is-hero-active');
  }

  /* ───────── Theme toggle (defaults to Warm Ivory/Crimson/Gold, toggles to Blue theme) ───────── */
  var toggle = document.getElementById('themeToggle');
  function isDark() {
    return root.getAttribute('data-theme') === 'dark';
  }
  function syncToggle() {
    if (!toggle) return;
    toggle.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to blue theme');
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('rk-theme', next); } catch (e) {}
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

  /* ───────── Smart Scroll Header: hides on scroll down, glides back on scroll up ───────── */
  var siteNav = document.querySelector('.site-nav');
  if (siteNav) {
    var lastY = window.scrollY || 0;
    var navRaf = null;
    function updateNavVisibility() {
      navRaf = null;
      var y = window.scrollY || 0;
      var delta = y - lastY;
      var menuOpen = navLinks && navLinks.classList.contains('is-open');
      if (y < 72 || menuOpen) {
        siteNav.classList.remove('is-hidden');
      } else if (delta > 8 && y > 100) {
        siteNav.classList.add('is-hidden');
      } else if (delta < -6) {
        siteNav.classList.remove('is-hidden');
      }
      lastY = y;
    }
    window.addEventListener('scroll', function () {
      if (!navRaf) navRaf = requestAnimationFrame(updateNavVisibility);
    }, { passive: true });
    siteNav.addEventListener('focusin', function () {
      siteNav.classList.remove('is-hidden');
    });
  }

  /* ───────── Active section in nav ───────── */
  var links = Array.prototype.slice.call(document.querySelectorAll('#navLinks a'));
  var navMap = {};
  links.forEach(function (a) {
    var href = a.getAttribute('href');
    if (href && href.charAt(0) === '#') navMap[href.slice(1)] = a;
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = navMap[en.target.id];
        if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-32% 0px -60% 0px' });
    Object.keys(navMap).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* ───────── Floating Back-to-Top button (appears only after scrolling down) ───────── */
  var backToTop = document.getElementById('backToTop');
  if (backToTop) {
    var bttRaf = null;
    function syncBackToTop() {
      bttRaf = null;
      backToTop.classList.toggle('is-visible', (window.scrollY || 0) > 360);
    }
    window.addEventListener('scroll', function () {
      if (!bttRaf) bttRaf = requestAnimationFrame(syncBackToTop);
    }, { passive: true });
    syncBackToTop();
  }

  /* ───────── Research Interests: Continuous Scrubbed Sticky Depth Stack ───────── */
  var rqCards = Array.prototype.slice.call(document.querySelectorAll('#rqStack .rq-card'));
  var rqCounter = document.getElementById('rqCounter');
  var rqTrackFill = document.getElementById('rqTrackFill');

  if (rqCards.length && !prefersReduced) {
    var rqRaf = null;
    function updateResearchStack() {
      rqRaf = null;
      var mobile = window.innerWidth <= 860;
      var baseTop = mobile ? 82 : 104;
      var stepTop = mobile ? 14 : 20;

      var activeIdx = 0;
      for (var i = 0; i < rqCards.length; i++) {
        var card = rqCards[i];
        var inner = card.firstElementChild;
        if (!inner) continue;

        var coverDepth = 0;
        var myRect = card.getBoundingClientRect();
        var stickyTop = baseTop + i * stepTop;

        if (myRect.top <= stickyTop + 48) {
          activeIdx = i;
        }

        for (var j = i + 1; j < rqCards.length; j++) {
          var nextRect = rqCards[j].getBoundingClientRect();
          var nextSticky = baseTop + j * stepTop;
          var startY = nextSticky + window.innerHeight * (mobile ? 0.42 : 0.52);
          var t = (startY - nextRect.top) / (startY - nextSticky);
          coverDepth += Math.max(0, Math.min(1, t));
        }

        var scale = Math.max(mobile ? 0.90 : 0.84, 1 - coverDepth * (mobile ? 0.035 : 0.052));
        var liftY = -coverDepth * (mobile ? 6 : 10);
        var rotX = mobile ? 0 : -coverDepth * 2.4;
        var opacity = Math.max(0.32, 1 - coverDepth * 0.28);
        var blur = mobile ? 0 : Math.min(3.2, coverDepth * 1.15);

        inner.style.setProperty('--rq-scale', scale.toFixed(4));
        inner.style.setProperty('--rq-y', liftY.toFixed(1) + 'px');
        inner.style.setProperty('--rq-rx', rotX.toFixed(2) + 'deg');
        inner.style.setProperty('--rq-opacity', opacity.toFixed(3));
        inner.style.setProperty('--rq-blur', blur.toFixed(2) + 'px');
      }

      if (rqCounter) rqCounter.textContent = '0' + (activeIdx + 1) + ' / 0' + rqCards.length;
      if (rqTrackFill) rqTrackFill.style.width = (((activeIdx + 1) / rqCards.length) * 100) + '%';
    }

    window.addEventListener('scroll', function () {
      if (!rqRaf) rqRaf = requestAnimationFrame(updateResearchStack);
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (!rqRaf) rqRaf = requestAnimationFrame(updateResearchStack);
    });
    updateResearchStack();
  }

  /* ───────── Reusable FLIP Pop-From-Card Modal Controller ───────── */
  function createFlipModal(dlg, closeBtn, onAfterClose) {
    var activeTrigger = null;
    var isClosing = false;
    var closeTimer = null;

    function computeFlip(trigger) {
      if (!trigger) {
        dlg.style.setProperty('--flip-x', '0px');
        dlg.style.setProperty('--flip-y', '24px');
        dlg.style.setProperty('--flip-sx', '0.9');
        dlg.style.setProperty('--flip-sy', '0.9');
        return;
      }
      var tr = trigger.getBoundingClientRect();
      var dr = dlg.getBoundingClientRect();
      if (!dr.width || !dr.height) return;
      var dx = (tr.left + tr.width / 2) - (dr.left + dr.width / 2);
      var dy = (tr.top + tr.height / 2) - (dr.top + dr.height / 2);
      var sx = Math.max(0.28, Math.min(0.86, tr.width / dr.width));
      var sy = Math.max(0.28, Math.min(0.86, tr.height / dr.height));
      dlg.style.setProperty('--flip-x', dx.toFixed(1) + 'px');
      dlg.style.setProperty('--flip-y', dy.toFixed(1) + 'px');
      dlg.style.setProperty('--flip-sx', sx.toFixed(3));
      dlg.style.setProperty('--flip-sy', sy.toFixed(3));
    }

    function open(trigger) {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      isClosing = false;
      activeTrigger = trigger || null;
      dlg.classList.remove('is-open', 'is-closing');
      document.body.classList.add('is-locked');

      if (!dlg.open) {
        if (dlg.showModal) dlg.showModal();
        else dlg.setAttribute('open', '');
      }

      if (prefersReduced) {
        dlg.classList.add('is-open');
        return;
      }

      dlg.style.transition = 'none';
      dlg.style.transform = 'none';
      computeFlip(activeTrigger);
      dlg.style.transform = '';
      void dlg.offsetWidth;
      dlg.style.transition = '';

      requestAnimationFrame(function () {
        dlg.classList.add('is-open');
      });
    }

    function close() {
      if (isClosing || !dlg.open) return;
      isClosing = true;
      if (prefersReduced) {
        finishClose();
        return;
      }
      computeFlip(activeTrigger);
      dlg.classList.remove('is-open');
      dlg.classList.add('is-closing');
      closeTimer = setTimeout(finishClose, 260);
    }

    function finishClose() {
      closeTimer = null;
      isClosing = false;
      dlg.classList.remove('is-open', 'is-closing');
      if (dlg.close) dlg.close();
      else dlg.removeAttribute('open');
      document.body.classList.remove('is-locked');
      if (onAfterClose) onAfterClose();
      if (activeTrigger && activeTrigger.focus) activeTrigger.focus();
    }

    if (closeBtn) closeBtn.addEventListener('click', close);
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) close();
    });
    dlg.addEventListener('cancel', function (e) {
      e.preventDefault();
      close();
    });

    return { open: open, close: close };
  }

  /* ───────── Certificate Viewer (FLIP zoom from circular cert picture) ───────── */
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
  var certDlg = document.getElementById('viewer');
  var vImg = document.getElementById('viewerImg');
  var vTitle = document.getElementById('viewerTitle');
  var vFoot = document.getElementById('viewerFoot');
  var certOrbitStage = document.getElementById('certOrbitStage');
  var certItems = Array.prototype.slice.call(document.querySelectorAll('#certOrbitStage .cert-orbit-item'));

  if (certOrbitStage && certItems.length) {
    certItems.forEach(function (item) {
      item.addEventListener('pointerenter', function () { certOrbitStage.classList.add('is-orbit-paused'); });
      item.addEventListener('pointerleave', function () {
        if (!certDlg || !certDlg.open) certOrbitStage.classList.remove('is-orbit-paused');
      });
    });
  }

  if (certDlg) {
    var certModal = createFlipModal(certDlg, document.getElementById('viewerClose'), function () {
      vImg.removeAttribute('src');
      if (certOrbitStage) certOrbitStage.classList.remove('is-orbit-paused');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cert]'), function (btn) {
      btn.addEventListener('click', function () {
        var c = CERTS[btn.getAttribute('data-cert')];
        if (!c) return;
        if (certOrbitStage) certOrbitStage.classList.add('is-orbit-paused');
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
        certModal.open(btn);
      });
    });
  }

  /* ───────── Fanned Arc Projects: Scroll Reveal + Filter + Soft Pop-From-Card Modal ───────── */
  var arcStage = document.getElementById('arcStage');
  var arcSlots = Array.prototype.slice.call(document.querySelectorAll('#projectGrid .arc-slot'));
  var arcCards = Array.prototype.slice.call(document.querySelectorAll('#projectGrid .arc-card'));
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));

  if (arcStage) {
    if ('IntersectionObserver' in window && !prefersReduced) {
      var aio = new IntersectionObserver(function (entries) {
        if (entries[0] && entries[0].isIntersecting) {
          arcStage.classList.add('is-fanned');
          aio.disconnect();
        }
      }, { threshold: 0.05 });
      aio.observe(arcStage);
    } else {
      arcStage.classList.add('is-fanned');
    }
  }

  if (filterBtns.length && arcSlots.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        arcSlots.forEach(function (slot) {
          slot.hidden = !(cat === 'all' || slot.getAttribute('data-cat') === cat);
        });
      });
    });
  }

  var PROJECTS = {
    'nexaflow': {
      meta: 'Nexaflow — 2026',
      title: 'AI agents with human approval',
      desc: 'A team of AI agents that researches businesses, drafts outreach and marketing posts, and checks each draft for false claims before a person reviews it. A separate lead-reply agent drafts answers to website enquiries and never sends them itself.',
      points: ['Research, draft, claim check, and human gate workflow', 'Lead-reply agent never sends responses without human review'],
      tags: ['AI agents', 'Claim checking', 'Human approval', 'Nexaflow']
    },
    'phishing': {
      meta: 'Machine learning — Mar to May 2026',
      title: 'Phishing and log anomaly detection',
      desc: 'Trained models to classify phishing emails and flag unusual log activity, using sender patterns, header anomalies and request frequency.',
      points: ['Precision and recall checked against manual review', 'Notes on where AI should support an analyst'],
      tags: ['Python', 'scikit-learn']
    },
    'invoice': {
      meta: 'Automation — Sep 2026',
      title: 'Invoice Automation Suite',
      desc: 'A pipeline that extracts invoice data from PDFs, flags duplicate and high-value invoices, and feeds a dashboard.',
      points: ['SQLite schema and pytest suite', 'All 20 sample invoices parsed and validated'],
      tags: ['Python', 'pdfplumber', 'SQLite', 'pytest']
    },
    'log-analyzer': {
      meta: 'Security tool — Sep 2026',
      title: 'Security Log Analyzer',
      desc: 'Parses OpenSSH authentication logs and flags brute-force attempts, credential stuffing and watchlisted IP addresses.',
      points: ['Sliding-window thresholds, explainable rules', '10 automated tests for edge cases'],
      tags: ['Python', 'pytest']
    },
    'siem': {
      meta: 'Security lab — Feb to Apr 2026',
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

  if (pm) {
    var projectModal = createFlipModal(pm, document.getElementById('pmClose'));
    arcCards.forEach(function (card) {
      card.addEventListener('click', function () {
        var data = PROJECTS[card.getAttribute('data-project')];
        if (!data) return;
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
        projectModal.open(card);
      });
    });
  }

  /* ───────── About Me: 4 Hover-Grow Purpose Cards ───────── */
  var aboutChapters = document.getElementById('aboutChapters');
  var aboutPanels = Array.prototype.slice.call(document.querySelectorAll('#aboutChapters .about-panel'));
  if (aboutChapters && aboutPanels.length) {
    function setActiveAboutPanel(target) {
      aboutPanels.forEach(function (panel) {
        var active = panel === target;
        panel.classList.toggle('is-active', active);
        panel.setAttribute('aria-expanded', active ? 'true' : 'false');
      });
    }
    function clearAboutPanels() {
      aboutPanels.forEach(function (panel) {
        panel.classList.remove('is-active');
        panel.setAttribute('aria-expanded', 'false');
      });
    }

    aboutPanels.forEach(function (panel) {
      panel.setAttribute('aria-expanded', 'false');
      panel.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'touch' && window.innerWidth > 860) setActiveAboutPanel(panel);
      });
      panel.addEventListener('click', function () {
        if (panel.classList.contains('is-active')) clearAboutPanels();
        else setActiveAboutPanel(panel);
      });
      panel.addEventListener('focus', function () { setActiveAboutPanel(panel); });
      panel.addEventListener('blur', function () {
        setTimeout(function () {
          if (!aboutChapters.contains(document.activeElement)) clearAboutPanels();
        }, 0);
      });
      panel.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (panel.classList.contains('is-active')) clearAboutPanels();
          else setActiveAboutPanel(panel);
        }
      });
    });

    /* Return all cards smoothly back to normal equal width when pointer leaves */
    aboutChapters.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch' && window.innerWidth > 860) clearAboutPanels();
    });
  }

  /* ───────── Tap-to-expand timeline rows for touch/mobile devices ───────── */
  Array.prototype.forEach.call(document.querySelectorAll('.more-list > li'), function (item) {
    item.setAttribute('aria-expanded', 'false');
    item.addEventListener('click', function () {
      var expanded = item.classList.toggle('is-expanded');
      item.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var expanded = item.classList.toggle('is-expanded');
        item.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
    });
  });

  /* ───────── Skills Board: Dynamic Connecting Wires + Directional Hover/Tap Animation ───────── */
  var skillsBoard = document.getElementById('skillsBoard');
  var skillsSvg = document.getElementById('skillsWires');
  var skillCards = Array.prototype.slice.call(document.querySelectorAll('#skillsBoard .skill-card'));

  if (skillsBoard && skillsSvg && skillCards.length === 6) {
    var SVG_NS = 'http://www.w3.org/2000/svg';
    var DESKTOP_EDGES = [
      [0, 1], [0, 2],
      [1, 2], [1, 3],
      [2, 3], [2, 4],
      [3, 4], [3, 5],
      [4, 5]
    ];
    var MOBILE_EDGES = [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5]
    ];

    function activeEdges() {
      return window.innerWidth <= 860 ? MOBILE_EDGES : DESKTOP_EDGES;
    }

    function buildAdj(edges) {
      var map = {};
      for (var n = 0; n < skillCards.length; n++) map[n] = [];
      edges.forEach(function (e) {
        map[e[0]].push(e[1]);
        map[e[1]].push(e[0]);
      });
      return map;
    }

    var adj = buildAdj(activeEdges());

    function shortestPath(from, to) {
      if (from === to) return [from];
      var queue = [[from]];
      var seen = {};
      seen[from] = true;
      while (queue.length) {
        var path = queue.shift();
        var last = path[path.length - 1];
        var neighbors = adj[last] || [];
        for (var i = 0; i < neighbors.length; i++) {
          var nb = neighbors[i];
          if (nb === to) return path.concat([nb]);
          if (!seen[nb]) {
            seen[nb] = true;
            queue.push(path.concat([nb]));
          }
        }
      }
      return [from, to];
    }

    var baseLayer = null;
    var pulseLayer = null;
    var basePaths = {};
    var nodeBoxes = [];

    function edgeKey(a, b) {
      return a < b ? a + '-' + b : b + '-' + a;
    }

    function buildWireD(fromIdx, toIdx) {
      var a = nodeBoxes[fromIdx];
      var b = nodeBoxes[toIdx];
      if (!a || !b) return '';

      var dx = b.cx - a.cx;
      var dy = b.cy - a.cy;
      var x1, y1, x2, y2, cx1, cy1, cx2, cy2;

      if (window.innerWidth > 860 && Math.abs(dx) >= Math.abs(dy) * 0.85) {
        x1 = dx >= 0 ? a.right - 2 : a.left + 2;
        y1 = a.cy;
        x2 = dx >= 0 ? b.left + 2 : b.right - 2;
        y2 = b.cy;
        var hBend = Math.max(48, Math.abs(x2 - x1) * 0.55);
        cx1 = dx >= 0 ? x1 + hBend : x1 - hBend;
        cy1 = y1;
        cx2 = dx >= 0 ? x2 - hBend : x2 + hBend;
        cy2 = y2;
      } else {
        x1 = a.cx;
        y1 = dy >= 0 ? a.bottom - 2 : a.top + 2;
        x2 = b.cx;
        y2 = dy >= 0 ? b.top + 2 : b.bottom - 2;
        var vBend = Math.max(24, Math.abs(y2 - y1) * 0.55);
        cx1 = x1;
        cy1 = dy >= 0 ? y1 + vBend : y1 - vBend;
        cx2 = x2;
        cy2 = dy >= 0 ? y2 - vBend : y2 + vBend;
      }

      return 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
             ' C ' + cx1.toFixed(1) + ' ' + cy1.toFixed(1) +
             ', ' + cx2.toFixed(1) + ' ' + cy2.toFixed(1) +
             ', ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
    }

    function layoutWires() {
      var edges = activeEdges();
      adj = buildAdj(edges);
      var boardRect = skillsBoard.getBoundingClientRect();
      var w = boardRect.width;
      var h = boardRect.height;
      if (!w || !h) return;
      skillsSvg.setAttribute('viewBox', '0 0 ' + w.toFixed(1) + ' ' + h.toFixed(1));
      skillsSvg.innerHTML = '';

      nodeBoxes = skillCards.map(function (card) {
        var r = card.getBoundingClientRect();
        return {
          left: r.left - boardRect.left,
          right: r.right - boardRect.left,
          top: r.top - boardRect.top,
          bottom: r.bottom - boardRect.top,
          cx: r.left - boardRect.left + r.width / 2,
          cy: r.top - boardRect.top + r.height / 2
        };
      });

      baseLayer = document.createElementNS(SVG_NS, 'g');
      pulseLayer = document.createElementNS(SVG_NS, 'g');
      skillsSvg.appendChild(baseLayer);
      skillsSvg.appendChild(pulseLayer);
      basePaths = {};

      edges.forEach(function (edge) {
        var path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('class', 'wire-base');
        path.setAttribute('d', buildWireD(edge[0], edge[1]));
        baseLayer.appendChild(path);
        basePaths[edgeKey(edge[0], edge[1])] = path;
      });
    }

    function animateWireSegment(fromIdx, toIdx, cls, delayMs, durationMs) {
      if (!pulseLayer || !nodeBoxes.length) return;
      var d = buildWireD(fromIdx, toIdx);
      if (!d) return;
      var p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('class', cls);
      p.setAttribute('d', d);
      pulseLayer.appendChild(p);

      var len = p.getTotalLength();
      if (!len) return;

      if (prefersReduced || !p.animate) {
        p.style.strokeDasharray = 'none';
        p.style.opacity = '0.9';
        return;
      }

      p.style.strokeDasharray = len + ' ' + len;
      p.style.strokeDashoffset = String(len);

      p.animate([
        { strokeDashoffset: len, opacity: 0.25 },
        { strokeDashoffset: 0, opacity: 1 }
      ], {
        duration: durationMs,
        delay: delayMs,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      });
    }

    var lastHoveredIdx = 0;

    function activateSkillNode(targetIdx) {
      if (!pulseLayer) return;

      var sourceIdx = (lastHoveredIdx === targetIdx)
        ? (adj[targetIdx][0] !== undefined ? adj[targetIdx][0] : 0)
        : lastHoveredIdx;

      skillCards.forEach(function (c, i) {
        c.classList.toggle('is-active-node', i === targetIdx);
        c.classList.toggle('is-source-node', i === sourceIdx && i !== targetIdx);
      });

      Object.keys(basePaths).forEach(function (k) {
        basePaths[k].classList.remove('is-linked');
      });

      pulseLayer.innerHTML = '';

      var route = shortestPath(sourceIdx, targetIdx);
      for (var i = 0; i < route.length - 1; i++) {
        var u = route[i];
        var v = route[i + 1];
        var bp = basePaths[edgeKey(u, v)];
        if (bp) bp.classList.add('is-linked');
        animateWireSegment(u, v, 'wire-pulse', i * 190, 400);
      }

      var neighbors = adj[targetIdx] || [];
      neighbors.forEach(function (nb, nIdx) {
        if (route.length >= 2 && nb === route[route.length - 2]) return;
        var bp = basePaths[edgeKey(nb, targetIdx)];
        if (bp) bp.classList.add('is-linked');
        animateWireSegment(nb, targetIdx, 'wire-pulse-soft', 80 + nIdx * 70, 480);
      });

      lastHoveredIdx = targetIdx;
    }

    function clearSkillHighlight() {
      skillCards.forEach(function (c) {
        c.classList.remove('is-active-node', 'is-source-node');
      });
      Object.keys(basePaths).forEach(function (k) {
        basePaths[k].classList.remove('is-linked');
      });
      if (pulseLayer) pulseLayer.innerHTML = '';
    }

    skillCards.forEach(function (card, idx) {
      card.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'touch') activateSkillNode(idx);
      });
      card.addEventListener('click', function () { activateSkillNode(idx); });
      card.addEventListener('focus', function () { activateSkillNode(idx); });
    });
    skillsBoard.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch') clearSkillHighlight();
    });

    layoutWires();
    window.addEventListener('load', layoutWires);
    window.addEventListener('resize', layoutWires);
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(layoutWires);
      ro.observe(skillsBoard);
    }
  }

  /* ───────── Subtle Opposite Parallax for Hero Name (post-reveal) ───────── */
  var heroSection = document.getElementById('top');
  if (heroSection && heroFirst && heroLast && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReduced) {
    heroSection.addEventListener('pointermove', function (e) {
      if (!document.body.classList.contains('is-revealed')) return;
      var r = heroSection.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      heroFirst.style.setProperty('--p1x', (-nx * 14).toFixed(1) + 'px');
      heroFirst.style.setProperty('--p1y', (-ny * 8).toFixed(1) + 'px');
      heroLast.style.setProperty('--p2x', (nx * 14).toFixed(1) + 'px');
      heroLast.style.setProperty('--p2y', (ny * 8).toFixed(1) + 'px');
    });
    heroSection.addEventListener('pointerleave', function () {
      heroFirst.style.setProperty('--p1x', '0px');
      heroFirst.style.setProperty('--p1y', '0px');
      heroLast.style.setProperty('--p2x', '0px');
      heroLast.style.setProperty('--p2y', '0px');
    });
  }

  /* ───────── Restrained 3D Tilt on Portrait Stage (post-reveal) ───────── */
  var canTilt = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReduced;
  if (canTilt) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tilt]'), function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 4;
      var zone = el.closest('[data-tilt-zone]') || el;
      var frame = null;
      function move(e) {
        if (!document.body.classList.contains('is-revealed')) return;
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(function () {
          var r = zone.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          el.style.setProperty('--ry', ((px - 0.5) * 2 * max).toFixed(2) + 'deg');
          el.style.setProperty('--rx', ((0.5 - py) * 2 * max).toFixed(2) + 'deg');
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
