/**
 * First Step Senior Secondary School - Production Frontend Application
 * Vibrant Campus Showcase (Clean White + Bento Pro Layout)
 */

(function () {
  'use strict';

  /* ==========================================================================
     Global State & Constants
     ========================================================================== */
  var VALID_PAGES = [
    'home', 'about', 'academics', 'admissions', 'facilities',
    'achievements', 'gallery', 'contact', 'disclosure', 'tc-verify',
    'privacy', 'terms', 'admin'
  ];

  var PAGE_TITLES = {
    home: 'First Step Senior Secondary School | Chhindwara, M.P. (Estd. 1992)',
    about: 'About School | First Step Senior Secondary School, Chhindwara',
    academics: 'Academics & Curriculum | First Step Senior Secondary School',
    admissions: 'Admissions 2026-27 | First Step Senior Secondary School',
    facilities: 'Campus & Computer Lab | First Step Senior Secondary School',
    achievements: 'Hall of Fame & Honors | First Step Senior Secondary School',
    gallery: 'Campus Gallery | First Step Senior Secondary School',
    contact: 'Contact & Location | First Step Senior Secondary School',
    disclosure: 'CBSE Mandatory Public Disclosure | First Step Senior Secondary School',
    'tc-verify': 'Transfer Certificate Verification | First Step Senior Secondary School',
    privacy: 'Privacy Policy | First Step Senior Secondary School',
    terms: 'Terms & Conditions | First Step Senior Secondary School',
    admin: 'Staff Console | First Step Senior Secondary School'
  };

  var state = {
    banners: [],
    gallery: [],
    achievements: [],
    notices: [],
    announcement: null,
    disclosure: null,
    disclosureDocs: [],
    transferCertificates: []
  };

  var heroIndex = 0;
  var heroTimer = null;
  var galFilter = 'All';
  var noticeFilter = 'All';
  var lastFocusedBeforeModal = null;

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function api(path, opts) {
    opts = opts || {};
    opts.credentials = 'include';
    return fetch('/api' + path, opts).then(function (r) {
      return r.json().then(function (data) {
        if (!r.ok) throw new Error(data.error || 'Request failed');
        return data;
      });
    });
  }

  function apiForm(path, method, formData) {
    return fetch('/api' + path, {
      method: method,
      credentials: 'include',
      body: formData
    }).then(function (r) {
      return r.json().then(function (data) {
        if (!r.ok) throw new Error(data.error || 'Request failed');
        return data;
      });
    });
  }

  /* ==========================================================================
     1. Header & Navigation Controller
     ========================================================================== */
  function setMobileDrawerState(isOpen) {
    var mobileBtn = document.getElementById('mobileMenuBtn');
    var mobileDropdown = document.getElementById('mobileDropdown');
    if (!mobileDropdown || !mobileBtn) return;

    mobileDropdown.classList.toggle('open', isOpen);
    mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    var iconOpen = mobileBtn.querySelector('.icon-open');
    var iconClose = mobileBtn.querySelector('.icon-close');
    if (iconOpen && iconClose) {
      iconOpen.style.display = isOpen ? 'none' : 'block';
      iconClose.style.display = isOpen ? 'block' : 'none';
    }
  }

  function initPillNav() {
    var mobileBtn = document.getElementById('mobileMenuBtn');
    var mobileDropdown = document.getElementById('mobileDropdown');

    document.querySelectorAll('a[data-nav]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var targetPage = this.getAttribute('data-nav');
        if (targetPage) {
          e.preventDefault();
          setMobileDrawerState(false);
          if (location.hash !== '#' + targetPage) {
            location.hash = '#' + targetPage;
          } else {
            navigateTo(targetPage);
          }
        }
      });
    });

    if (mobileBtn && mobileDropdown) {
      mobileBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = !mobileDropdown.classList.contains('open');
        setMobileDrawerState(isOpen);
      });

      document.addEventListener('click', function (e) {
        if (mobileDropdown.classList.contains('open') &&
            !mobileDropdown.contains(e.target) &&
            !mobileBtn.contains(e.target)) {
          setMobileDrawerState(false);
        }
      });
    }
  }

  /* ==========================================================================
     2. Interactive Spring-Damped 3D Tilt & Specular Brass Glint
     ========================================================================== */
  function initCardTilts() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var cards = document.querySelectorAll('.tilt-card');
    cards.forEach(function (card) {
      var curX = 0, curY = 0, tgtX = 0, tgtY = 0, lift = 0, tgtLift = 0, raf = null;

      function tick() {
        curX += (tgtX - curX) * 0.14;
        curY += (tgtY - curY) * 0.14;
        lift += (tgtLift - lift) * 0.14;
        card.style.transform = 'perspective(960px) rotateX(' + curX.toFixed(2) + 'deg) rotateY(' + curY.toFixed(2) + 'deg) translateY(' + lift.toFixed(2) + 'px)';
        if (Math.abs(tgtX - curX) > 0.02 || Math.abs(tgtY - curY) > 0.02 || Math.abs(tgtLift - lift) > 0.02) {
          raf = requestAnimationFrame(tick);
        } else {
          if (tgtX === 0 && tgtY === 0 && tgtLift === 0) card.style.transform = '';
          raf = null;
        }
      }

      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width;
        var py = (e.clientY - rect.top) / rect.height;
        card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        tgtX = (0.5 - py) * 7;
        tgtY = (px - 0.5) * 7;
        tgtLift = -4;
        card.classList.add('tilting');
        if (!raf) raf = requestAnimationFrame(tick);
      });

      card.addEventListener('pointerleave', function () {
        tgtX = 0; tgtY = 0; tgtLift = 0;
        card.classList.remove('tilting');
        if (!raf) raf = requestAnimationFrame(tick);
      });
    });
  }

  /* ==========================================================================
     Shared Sliding Pill Glider & Celebration Confetti Helpers
     ========================================================================== */
  function syncGlider(container) {
    if (!container) return;
    var pill = container.querySelector('.tab-glider-pill');
    var activeBtn = container.querySelector('button.active');
    if (!pill || !activeBtn || !container.offsetParent) return;
    container.classList.add('has-glider');
    pill.style.width = activeBtn.offsetWidth + 'px';
    pill.style.height = activeBtn.offsetHeight + 'px';
    pill.style.top = activeBtn.offsetTop + 'px';
    pill.style.transform = 'translateX(' + activeBtn.offsetLeft + 'px)';
    pill.classList.add('ready');
  }

  function syncAllGliders() {
    ['noticeFilterBar', 'stageTabs', 'topperFilterTabs'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) syncGlider(el);
    });
  }

  function launchBrassConfetti(containerEl, originXRatio, originYRatio) {
    if (!containerEl || prefersReducedMotion()) return;
    var prev = containerEl.querySelector('.brass-confetti-canvas');
    if (prev) prev.remove();

    var canvas = document.createElement('canvas');
    canvas.className = 'brass-confetti-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    containerEl.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }
    var rect = containerEl.getBoundingClientRect();
    canvas.width = rect.width || 400;
    canvas.height = rect.height || 300;

    var ox = canvas.width * (originXRatio || 0.5);
    var oy = canvas.height * (originYRatio || 0.35);
    var colors = ['#B8946E', '#112921', '#D6B795', '#2D5F4A', '#765836'];
    var parts = [];
    for (var i = 0; i < 42; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 2.4 + Math.random() * 5.2;
      parts.push({
        x: ox, y: oy,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 2.2,
        w: 4 + Math.random() * 5, h: 3 + Math.random() * 3.5,
        rot: Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      });
    }

    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var alive = 0;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.life -= 0.018;
        if (p.life > 0) {
          alive++;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + p.life * 4);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive > 0) {
        requestAnimationFrame(step);
      } else {
        canvas.remove();
      }
    }
    requestAnimationFrame(step);
  }

  /* ==========================================================================
     3. Animated Milestone Counters (IntersectionObserver)
     ========================================================================== */
  function initCounters() {
    var counterEls = document.querySelectorAll('.counter-val');
    if (!counterEls.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      counterEls.forEach(function (el) {
        var prefix = el.dataset.prefix || '';
        var suffix = el.dataset.suffix || '';
        el.textContent = prefix + el.dataset.target + suffix;
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var box = el.closest('.counter-box');
          var ring = box ? box.querySelector('.ring-stroke') : null;
          var targetVal = parseInt(el.dataset.target, 10);
          var prefix = el.dataset.prefix || '';
          var suffix = el.dataset.suffix || '';
          var duration = 1500;
          var start = performance.now();

          if (ring) {
            ring.style.strokeDasharray = '214';
            ring.style.strokeDashoffset = '214';
            ring.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(0.16, 1, 0.3, 1)';
            setTimeout(function () {
              ring.style.strokeDashoffset = '22';
            }, 50);
          }

          function step(now) {
            var progress = Math.min(1, (now - start) / duration);
            var ease = 1 - Math.pow(1 - progress, 3);
            var current = Math.floor(ease * targetVal);
            el.textContent = prefix + current + suffix;
            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              el.textContent = prefix + targetVal + suffix;
            }
          }
          requestAnimationFrame(step);
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.25 });

    counterEls.forEach(function (el) { observer.observe(el); });
  }

  /* ==========================================================================
     4. Interactive NEP 2020 Stage Explorer
     ========================================================================== */
  var stageData = {
    foundational: {
      tag: 'Ages 3 to 8',
      title: 'Foundational Stage: Pre-Primary (Nursery, LKG, UKG)',
      desc: 'Play-way, joyful, activity-based discovery focusing on sensory motor skills, early phonics, vocabulary games, storytelling, and developing fine coordination in a secure, loving pre-primary wing.',
      features: [
        'Sensory & Creative Motor Play',
        'Phonics, Rhymes & Bilingual Vocabulary',
        'Early Numbers, Shapes & Spatial Logic',
        'Safe, Nurturing & Attentive Classroom Care'
      ],
      hours: 'Mon-Fri: 9:00 AM - 12:00 PM'
    },
    preparatory: {
      tag: 'Classes 1 to 5',
      title: 'Preparatory Stage: Building Core Foundations',
      desc: 'Strengthening literacy, numeracy, environmental awareness, and introducing children to general science, practical computer basics, and expressive arts without rote stress.',
      features: [
        'Reading Comprehension & Creative Writing',
        'Mathematical Operations & Logical Reasoning',
        'Hands-on Environmental & Science Projects',
        'Introduction to Computer Systems & Music'
      ],
      hours: 'Mon-Fri: 9:00 AM - 12:30 PM'
    },
    middle: {
      tag: 'Classes 6 to 8',
      title: 'Middle School: Experiential Sciences & Computing',
      desc: 'Introduction to distinct subject streams: Physics, Chemistry, Biology, Algebraic Mathematics, Social Sciences, and practical Computer Applications in our spacious air-conditioned Computer Lab.',
      features: [
        'Practical Science Lab Demonstrations',
        'Hands-on Computer Lab & IT Foundations',
        'Parliamentary Debates & Elocution',
        'Inter-House Athletics & Structured Sports'
      ],
      hours: 'Mon-Fri: 9:00 AM - 12:30 PM'
    },
    senior: {
      tag: 'Classes 9 to 12',
      title: 'Secondary & Senior Secondary: CBSE Board Specialization',
      desc: 'Focused preparation for CBSE Board examinations along with foundation readiness for competitive entrances. Streams offered: Science (PCM/PCB), Commerce, and Computer Science / IT.',
      features: [
        'Science (PCM / PCB) with Composite Labs',
        'Commerce with Accountancy & Economics',
        'Computer Science & Information Technology',
        'Career Mentorship & Board Exam Readiness'
      ],
      hours: 'Mon-Fri: 9:00 AM - 12:30 PM'
    }
  };

  function renderStage(key) {
    var data = stageData[key] || stageData.foundational;
    var card = document.getElementById('stageDisplayCard');
    if (!card) return;

    card.classList.add('is-swapping');
    setTimeout(function () {
      card.innerHTML = [
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:14px;">',
        '  <span class="kicker-tag" style="margin:0;">' + esc(data.tag) + '</span>',
        '  <span style="font-size:0.82rem;font-weight:700;color:var(--hunter-primary);background:var(--bg-surface-alt);padding:5px 14px;border-radius:var(--radius-full);">' + esc(data.hours) + '</span>',
        '</div>',
        '<h3 style="font-family:var(--font-heading);font-size:1.65rem;font-weight:700;color:var(--hunter-primary);margin-bottom:12px;">' + esc(data.title) + '</h3>',
        '<p style="font-size:1.02rem;line-height:1.68;color:var(--text-body);margin-bottom:22px;max-width:65ch;">' + esc(data.desc) + '</p>',
        '<div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(230px, 1fr));gap:14px;border-top:1px solid var(--border-line);padding-top:18px;">',
        data.features.map(function (f) {
          return '<div style="display:flex;align-items:center;gap:10px;font-weight:600;font-size:0.92rem;color:var(--hunter-primary);">' +
            '<span style="color:var(--brass-deep);font-size:1.05rem;">✔</span>' +
            '<span>' + esc(f) + '</span>' +
            '</div>';
        }).join(''),
        '</div>'
      ].join('');
      card.classList.remove('is-swapping');
    }, prefersReducedMotion() ? 20 : 140);
  }

  function initStageExplorer() {
    var tabsWrap = document.getElementById('stageTabs');
    if (!tabsWrap) return;

    renderStage('foundational');
    setTimeout(function () { syncGlider(tabsWrap); }, 60);

    tabsWrap.querySelectorAll('.stage-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabsWrap.querySelectorAll('.stage-tab-btn').forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        this.classList.add('active');
        this.setAttribute('aria-selected', 'true');
        syncGlider(tabsWrap);
        renderStage(this.dataset.stage);
      });
    });
  }

  /* ==========================================================================
     5. Opening Screen Animation (Intro Splash Screen)
     ========================================================================== */
  function initIntroSplash() {
    var splash = document.getElementById('introSplash');
    var bar = document.getElementById('introProgressBar');
    var skip = document.getElementById('introSkipBtn');
    if (!splash) return;

    setTimeout(function () {
      if (bar) bar.style.width = '100%';
    }, 80);

    function dismissSplash() {
      if (splash.classList.contains('dismissed')) return;
      splash.classList.add('dismissed');
      setTimeout(function () {
        splash.style.display = 'none';
      }, 650);
    }

    if (skip) skip.addEventListener('click', dismissSplash);
    setTimeout(dismissSplash, 1400);
  }

  /* ==========================================================================
     6. Scroll-Triggered Reveal Animations & Hash Router
     ========================================================================== */
  function initScrollReveals() {
    var elements = document.querySelectorAll('.scroll-reveal');
    if (!elements.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      elements.forEach(function (el) { el.classList.add('revealed'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    elements.forEach(function (el) { observer.observe(el); });
  }

  function navigateTo(pageId) {
    if (VALID_PAGES.indexOf(pageId) === -1) pageId = 'home';

    var currentPage = document.querySelector('.page.active');
    var targetPage = document.getElementById('page-' + pageId) || document.getElementById('page-home');

    document.title = PAGE_TITLES[pageId] || PAGE_TITLES.home;

    if (currentPage && currentPage !== targetPage && !prefersReducedMotion()) {
      currentPage.classList.add('page-leaving');
      setTimeout(function () {
        currentPage.classList.remove('active', 'page-leaving');
        targetPage.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        initScrollReveals();
        initCampusHotspots();
        initTopperFilters();
        syncAllGliders();
      }, 150);
    } else {
      if (currentPage) currentPage.classList.remove('active', 'page-leaving');
      targetPage.classList.add('active');
      window.scrollTo({ top: 0, behavior: 'auto' });
      initScrollReveals();
      initCampusHotspots();
      initTopperFilters();
      syncAllGliders();
    }

    document.querySelectorAll('[data-nav]').forEach(function (link) {
      var isCurrent = link.getAttribute('data-nav') === pageId;
      link.classList.toggle('active', isCurrent);
    });

    setMobileDrawerState(false);

    if (pageId === 'admin') {
      checkAdminSession();
    }
  }

  function routeFromHash() {
    var raw = (location.hash || '#home').replace('#', '').trim();
    navigateTo(raw);
  }
  window.addEventListener('hashchange', routeFromHash);

  var yrEl = document.getElementById('currentYear');
  if (yrEl) yrEl.textContent = new Date().getFullYear();

  /* ==========================================================================
     7. Hero Slider (Inside Right Architectural Photo Stage)
     ========================================================================== */
  function renderHeroSlider() {
    var slidesWrap = document.getElementById('heroSlides');
    var dotsWrap = document.getElementById('heroDots');
    if (!slidesWrap || !dotsWrap) return;

    var list = state.banners;
    if (!list || !list.length) {
      list = [{ img: 'img/building.jpg', caption: 'First Step Senior Secondary School, Chhindwara' }];
    }

    slidesWrap.innerHTML = list.map(function (b, i) {
      return '<div class="hero-bg-slide' + (i === 0 ? ' active' : '') + '" style="background-image:url(\'' + esc(b.img) + '\')" data-i="' + i + '"></div>';
    }).join('');

    dotsWrap.innerHTML = list.length > 1 ? list.map(function (b, i) {
      return '<button type="button" data-i="' + i + '" class="' + (i === 0 ? 'active' : '') + '" aria-label="Slide ' + (i + 1) + '" style="width:' + (i === 0 ? '24px' : '10px') + ';height:10px;border-radius:9999px;background:' + (i === 0 ? 'var(--brass-accent)' : 'rgba(246,244,238,0.65)') + ';border:none;cursor:pointer;transition:all 0.25s;"></button>';
    }).join('') : '';

    heroIndex = 0;
    var slideEls = slidesWrap.querySelectorAll('.hero-bg-slide');
    var dotEls = dotsWrap.querySelectorAll('button');

    function showSlide(idx) {
      heroIndex = idx;
      slideEls.forEach(function (s, i) { s.classList.toggle('active', i === idx); });
      dotEls.forEach(function (d, i) {
        d.classList.toggle('active', i === idx);
        d.style.background = i === idx ? 'var(--brass-accent)' : 'rgba(246,244,238,0.65)';
        d.style.width = i === idx ? '24px' : '10px';
      });
    }

    dotEls.forEach(function (btn) {
      btn.addEventListener('click', function () {
        showSlide(parseInt(this.dataset.i, 10));
        resetHeroTimer();
      });
    });

    function resetHeroTimer() {
      if (heroTimer) clearInterval(heroTimer);
      if (list.length > 1 && !prefersReducedMotion()) {
        heroTimer = setInterval(function () {
          showSlide((heroIndex + 1) % list.length);
        }, 6000);
      }
    }
    resetHeroTimer();
  }

  /* ==========================================================================
     8. Notice Board, Category Filters & Urgent Announcement Ribbon
     ========================================================================== */
  function getNoticeCategory(n) {
    if (n.category && ['General', 'Admissions', 'Exams', 'Holidays'].indexOf(n.category) !== -1) {
      return n.category;
    }
    var txt = ((n.title || '') + ' ' + (n.text || '')).toLowerCase();
    if (/admission|enquir|session|registration/.test(txt)) return 'Admissions';
    if (/exam|test|practical|olympiad|board|assessment|result/.test(txt)) return 'Exams';
    if (/holiday|vacation|timings|closed|break|festival/.test(txt)) return 'Holidays';
    return 'General';
  }

  function renderUrgentRibbon() {
    var shell = document.getElementById('urgentRibbonShell');
    var textEl = document.getElementById('urgentRibbonText');
    var linkEl = document.getElementById('urgentRibbonLink');
    if (!shell || !textEl || !linkEl) return;

    var ann = state.announcement;
    var enabled = ann && ann.enabled && ann.text;
    var key = enabled ? (ann.text + '|' + (ann.linkNav || '') + '|' + (ann.linkLabel || '')) : '';
    var isDismissed = false;
    try {
      isDismissed = key && sessionStorage.getItem('fs_dismissed_ann') === key;
    } catch (e) {}

    if (!enabled || isDismissed) {
      shell.hidden = true;
      document.body.classList.remove('has-urgent-ribbon');
      return;
    }

    textEl.textContent = ann.text;
    var nav = ann.linkNav || 'admissions';
    linkEl.setAttribute('href', '#' + nav);
    linkEl.setAttribute('data-nav', nav);
    linkEl.textContent = (ann.linkLabel || 'Apply Now') + ' →';
    shell.dataset.annKey = key;
    shell.hidden = false;
    document.body.classList.add('has-urgent-ribbon');
  }

  var ribbonCloseBtn = document.getElementById('urgentRibbonClose');
  if (ribbonCloseBtn) {
    ribbonCloseBtn.addEventListener('click', function () {
      var shell = document.getElementById('urgentRibbonShell');
      if (!shell) return;
      try {
        if (shell.dataset.annKey) sessionStorage.setItem('fs_dismissed_ann', shell.dataset.annKey);
      } catch (e) {}
      shell.hidden = true;
      document.body.classList.remove('has-urgent-ribbon');
    });
  }

  var ribbonLinkEl = document.getElementById('urgentRibbonLink');
  if (ribbonLinkEl) {
    ribbonLinkEl.addEventListener('click', function (e) {
      var target = this.getAttribute('data-nav');
      if (target) {
        e.preventDefault();
        navigateTo(target);
      }
    });
  }

  function renderNotices() {
    var list = state.notices || [];
    var listWrap = document.getElementById('noticeList');
    if (!listWrap) return;

    var filtered = noticeFilter === 'All'
      ? list
      : list.filter(function (n) { return getNoticeCategory(n) === noticeFilter; });

    if (!filtered.length) {
      listWrap.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text-muted);">' +
        (noticeFilter === 'All'
          ? 'No active circulars at this moment.'
          : 'No circulars under "' + esc(noticeFilter) + '". <button type="button" class="gold-link reset-notice-filter-btn" style="background:none;border:none;cursor:pointer;">Show All</button>') +
        '</div>';
      var resetBtn = listWrap.querySelector('.reset-notice-filter-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          noticeFilter = 'All';
          document.querySelectorAll('#noticeFilterBar .notice-filter-btn').forEach(function (b) {
            var isAll = b.dataset.noticeCat === 'All';
            b.classList.toggle('active', isAll);
            b.setAttribute('aria-selected', isAll ? 'true' : 'false');
          });
          syncGlider(document.getElementById('noticeFilterBar'));
          renderNotices();
        });
      }
      return;
    }

    listWrap.innerHTML = filtered.map(function (n) {
      var dateRaw = n.date || 'Notice';
      var parts = dateRaw.split('/');
      var day = parts[0] || 'NEW';
      var month = parts[1] ? 'M' + parts[1] : 'INFO';
      var cat = getNoticeCategory(n);
      var catCls = 'cat-' + cat.toLowerCase();

      return '<div class="live-notice-row">' +
        '<div class="notice-calendar-chip">' +
          '<span class="chip-day">' + esc(day) + '</span>' +
          '<span class="chip-month">' + esc(month) + '</span>' +
        '</div>' +
        '<div class="notice-text-col">' +
          '<span class="notice-cat-badge ' + esc(catCls) + '">' + esc(cat) + '</span>' +
          '<h4>' + esc(n.title) + '</h4>' +
          '<p>' + esc(n.text || '') + '</p>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  document.querySelectorAll('#noticeFilterBar .notice-filter-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      noticeFilter = this.dataset.noticeCat || 'All';
      document.querySelectorAll('#noticeFilterBar .notice-filter-btn').forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      syncGlider(document.getElementById('noticeFilterBar'));
      renderNotices();
    });
  });

  function renderAchievements() {
    var homeWrap = document.getElementById('homeAchievements');
    if (homeWrap) {
      var preview = state.achievements.slice(0, 3);
      if (!preview.length) {
        homeWrap.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text-muted);">Recent honors will be posted here.</div>';
      } else {
        homeWrap.innerHTML = preview.map(function (a) {
          var media = a.img
            ? '<img src="' + esc(a.img) + '" alt="' + esc(a.title) + '" loading="lazy">'
            : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 9l6-1 3-6z"/></svg>';

          return '<div class="live-ach-row">' +
            '<div class="ach-media-thumb">' + media + '</div>' +
            '<div>' +
              '<span class="ach-meta-tag">' + esc(a.meta || 'Recognition') + '</span>' +
              '<h4 style="font-size:1.02rem;color:var(--hunter-primary);margin:2px 0 4px;">' + esc(a.title) + '</h4>' +
              '<p style="font-size:0.86rem;color:var(--text-muted);margin:0;">' + esc(a.desc || '') + '</p>' +
            '</div>' +
          '</div>';
        }).join('');
      }
    }

    var fullWrap = document.getElementById('achGrid');
    if (fullWrap) {
      if (!state.achievements.length) {
        fullWrap.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);grid-column:1/-1;">No achievements recorded yet.</div>';
      } else {
        fullWrap.innerHTML = state.achievements.map(function (a) {
          var imgSection = a.img
            ? '<div class="honor-photo-box"><img src="' + esc(a.img) + '" alt="' + esc(a.title) + '" loading="lazy"></div>'
            : '<div class="honor-photo-box"><div class="honor-icon-placeholder"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 9l6-1 3-6z"/></svg></div></div>';

          return '<div class="honor-card">' +
            imgSection +
            '<div class="honor-body">' +
              '<span class="honor-student-chip">' + esc(a.meta || 'Honor') + '</span>' +
              '<h3>' + esc(a.title) + '</h3>' +
              '<p>' + esc(a.desc || '') + '</p>' +
            '</div>' +
          '</div>';
        }).join('');
      }
    }
  }

  /* ==========================================================================
     9. Gallery & Accessible Lightbox Modal
     ========================================================================== */
  function renderGallery() {
    var filtersWrap = document.getElementById('galFilters');
    var gridWrap = document.getElementById('galGrid');
    var emptyWrap = document.getElementById('galEmpty');
    if (!gridWrap || !filtersWrap) return;

    var cats = ['All'];
    state.gallery.forEach(function (g) {
      if (g.category && cats.indexOf(g.category) === -1) cats.push(g.category);
    });

    filtersWrap.innerHTML = cats.map(function (c) {
      return '<button type="button" data-cat="' + esc(c) + '" class="' + (c === galFilter ? 'active' : '') + '">' + esc(c) + '</button>';
    }).join('');

    filtersWrap.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        galFilter = this.dataset.cat;
        renderGallery();
      });
    });

    var items = galFilter === 'All'
      ? state.gallery
      : state.gallery.filter(function (g) { return g.category === galFilter; });

    if (!items.length) {
      gridWrap.innerHTML = '';
      if (emptyWrap) emptyWrap.style.display = 'block';
      return;
    }
    if (emptyWrap) emptyWrap.style.display = 'none';

    gridWrap.innerHTML = items.map(function (g) {
      var isVideo = g.type === 'video';
      var media = isVideo
        ? '<video src="' + esc(g.src) + '" muted playsinline></video><span class="media-play-pill" aria-hidden="true">▶</span>'
        : '<img src="' + esc(g.src) + '" alt="' + esc(g.caption || g.category || 'Campus gallery item') + '" loading="lazy">';

      return '<button type="button" class="gallery-media-item" data-id="' + g.id + '" aria-label="View ' + esc(g.caption || g.category || 'photo') + '" style="padding:0;text-align:left;">' +
        media +
        '<div class="media-hover-overlay"><span>' + esc(g.caption || g.category) + '</span></div>' +
      '</button>';
    }).join('');

    gridWrap.querySelectorAll('.gallery-media-item').forEach(function (el) {
      el.addEventListener('click', function () {
        var clicked = items.find(function (g) { return String(g.id) === el.dataset.id; });
        if (clicked) openLightbox(clicked, el);
      });
    });
  }

  function openLightbox(item, triggerEl) {
    var modal = document.getElementById('lightbox');
    var inner = document.getElementById('lightboxInner');
    var mainEl = document.getElementById('main');
    var closeEl = document.getElementById('lightboxClose');
    if (!modal || !inner) return;

    lastFocusedBeforeModal = triggerEl || document.activeElement;

    var media = item.type === 'video'
      ? '<video src="' + esc(item.src) + '" controls autoplay playsinline></video>'
      : '<img src="' + esc(item.src) + '" alt="' + esc(item.caption || 'Campus media preview') + '">';

    inner.innerHTML = media + '<div class="lightbox-caption-tag">' + esc(item.caption || item.category || '') + '</div>';
    modal.classList.add('open');
    if (mainEl) mainEl.setAttribute('inert', '');
    if (closeEl) closeEl.focus();
  }

  function closeLightbox() {
    var modal = document.getElementById('lightbox');
    var inner = document.getElementById('lightboxInner');
    var mainEl = document.getElementById('main');
    if (!modal || !modal.classList.contains('open')) return;

    modal.classList.remove('open');
    if (inner) inner.innerHTML = '';
    if (mainEl) mainEl.removeAttribute('inert');
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
      lastFocusedBeforeModal = null;
    }
  }

  var closeBtn = document.getElementById('lightboxClose');
  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  var lbModal = document.getElementById('lightbox');
  if (lbModal) {
    lbModal.addEventListener('click', function (e) {
      if (e.target === this) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeLightbox();
      setMobileDrawerState(false);
    }
  });

  /* ==========================================================================
     10. Public Forms (Accessible Inline Errors, No window.alert)
     ========================================================================== */
  function showFormError(id, msg) {
    var errEl = document.getElementById(id);
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.classList.add('show');
  }

  function clearFormError(id) {
    var errEl = document.getElementById(id);
    if (!errEl) return;
    errEl.classList.remove('show');
  }

  var adForm = document.getElementById('admissionForm');
  if (adForm) {
    adForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearFormError('admissionError');
      var btn = document.getElementById('adSubmitBtn');
      if (btn) btn.disabled = true;

      var payload = {
        student: document.getElementById('ad_student').value.trim(),
        cls: document.getElementById('ad_class').value,
        parent: document.getElementById('ad_parent').value.trim(),
        phone: document.getElementById('ad_phone').value.trim(),
        email: document.getElementById('ad_email').value.trim(),
        msg: document.getElementById('ad_msg').value.trim(),
        hp: document.getElementById('ad_hp') ? document.getElementById('ad_hp').value : ''
      };

      api('/admissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function () {
        adForm.reset();
        var banner = document.getElementById('admissionSuccess');
        if (banner) {
          banner.classList.remove('show');
          var svgCheck = banner.querySelector('.svg-check-anim');
          if (svgCheck) svgCheck.classList.remove('celebrated');
          void banner.offsetWidth;
          banner.classList.add('show');
          if (svgCheck) {
            requestAnimationFrame(function () {
              requestAnimationFrame(function () { svgCheck.classList.add('celebrated'); });
            });
          }
          launchBrassConfetti(document.getElementById('admissionFormCard'), 0.5, 0.25);
          setTimeout(function () { banner.classList.remove('show'); }, 6000);
        }
      }).catch(function (err) {
        showFormError('admissionError', 'Submission failed: ' + err.message);
      }).finally(function () {
        if (btn) btn.disabled = false;
      });
    });
  }

  var cForm = document.getElementById('contactForm');
  if (cForm) {
    cForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearFormError('contactError');
      var btn = this.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;

      var payload = {
        name: document.getElementById('c_name').value.trim(),
        phone: document.getElementById('c_phone').value.trim(),
        email: document.getElementById('c_email').value.trim(),
        msg: document.getElementById('c_msg').value.trim(),
        hp: document.getElementById('c_hp') ? document.getElementById('c_hp').value : ''
      };

      api('/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function () {
        cForm.reset();
        var banner = document.getElementById('contactSuccess');
        if (banner) {
          banner.classList.add('show');
          setTimeout(function () { banner.classList.remove('show'); }, 6000);
        }
      }).catch(function (err) {
        showFormError('contactError', 'Message failed: ' + err.message);
      }).finally(function () {
        if (btn) btn.disabled = false;
      });
    });
  }

  /* ==========================================================================
     11. Admin Console & Dashboard
     ========================================================================== */
  function checkAdminSession() {
    api('/me').then(function (data) {
      if (data.loggedIn) showAdminApp(); else showAdminLogin();
    }).catch(function () { showAdminLogin(); });
  }

  function showAdminLogin() {
    var l = document.getElementById('adminLoginView');
    var a = document.getElementById('adminAppView');
    if (l) l.style.display = 'block';
    if (a) a.style.display = 'none';
  }

  function showAdminApp() {
    var l = document.getElementById('adminLoginView');
    var a = document.getElementById('adminAppView');
    if (l) l.style.display = 'none';
    if (a) a.style.display = 'block';
    loadAllData(true);
  }

  var lgForm = document.getElementById('loginForm');
  if (lgForm) {
    lgForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var errBox = document.getElementById('loginError');
      if (errBox) errBox.classList.remove('show');

      api('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: document.getElementById('lg_user').value.trim(),
          password: document.getElementById('lg_pass').value
        })
      }).then(function () {
        lgForm.reset();
        showAdminApp();
      }).catch(function (err) {
        if (errBox) {
          errBox.textContent = err.message;
          errBox.classList.add('show');
        }
      });
    });
  }

  var lgOut = document.getElementById('logoutBtn');
  if (lgOut) {
    lgOut.addEventListener('click', function () {
      api('/logout', { method: 'POST' }).finally(function () { showAdminLogin(); });
    });
  }

  var adTabs = document.getElementById('adminTabs');
  if (adTabs) {
    adTabs.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      adTabs.querySelectorAll('button').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var tab = btn.dataset.tab;
      document.querySelectorAll('.dash-pane').forEach(function (pane) {
        pane.classList.toggle('active', pane.dataset.panel === tab);
      });
    });
  }

  function flashAdmin(id, msg, isOk) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.className = 'status-msg show ' + (isOk ? 'ok' : 'err');
    setTimeout(function () { el.classList.remove('show'); }, 4000);
  }

  function renderAdminAnnouncement() {
    var en = document.getElementById('annEnabled');
    var tx = document.getElementById('annText');
    var nv = document.getElementById('annNav');
    var lb = document.getElementById('annLabel');
    var ann = state.announcement;
    if (!ann) return;
    if (en) en.checked = !!ann.enabled;
    if (tx) tx.value = ann.text || '';
    if (nv && ann.linkNav) nv.value = ann.linkNav;
    if (lb) lb.value = ann.linkLabel || 'Apply Now';
  }

  var annSaveBtn = document.getElementById('annSaveBtn');
  if (annSaveBtn) {
    annSaveBtn.addEventListener('click', function () {
      var en = document.getElementById('annEnabled');
      var tx = document.getElementById('annText');
      var nv = document.getElementById('annNav');
      var lb = document.getElementById('annLabel');
      var payload = {
        enabled: en ? en.checked : false,
        text: tx ? tx.value.trim() : '',
        linkNav: nv ? nv.value : 'admissions',
        linkLabel: lb ? lb.value.trim() : 'Apply Now'
      };
      api('/announcement', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function () {
        try { sessionStorage.removeItem('fs_dismissed_ann'); } catch (e) {}
        flashAdmin('annStatus', 'Announcement ribbon updated live.', true);
        loadAllData(true);
      }).catch(function (err) { flashAdmin('annStatus', err.message, false); });
    });
  }

  function renderAdminNotices() {
    var wrap = document.getElementById('noticeAdminList');
    if (!wrap) return;
    if (!state.notices.length) {
      wrap.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No published circulars.</div>';
      return;
    }
    wrap.innerHTML = state.notices.map(function (n) {
      var cat = getNoticeCategory(n);
      return '<div class="admin-entry-item">' +
        '<div class="entry-meta"><strong>[' + esc(cat) + '] ' + esc(n.title) + '</strong><span>' + esc(n.text || '') + ' (' + esc(n.date || '') + ')</span></div>' +
        '<button type="button" class="btn-delete-chip" data-del-notice="' + n.id + '">Delete</button>' +
      '</div>';
    }).join('');

    wrap.querySelectorAll('[data-del-notice]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Delete this circular?')) return;
        api('/notices/' + this.dataset.delNotice, { method: 'DELETE' }).then(function () { loadAllData(true); });
      });
    });
  }

  var nAddBtn = document.getElementById('noticeAddBtn');
  if (nAddBtn) {
    nAddBtn.addEventListener('click', function () {
      var t = document.getElementById('noticeTitle');
      var b = document.getElementById('noticeText');
      var c = document.getElementById('noticeCategory');
      if (!t.value.trim()) { flashAdmin('noticeStatus', 'Title is required.', false); return; }
      api('/notices', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: t.value.trim(),
          category: c ? c.value : 'General',
          text: b.value.trim()
        })
      }).then(function () {
        flashAdmin('noticeStatus', 'Notice published successfully.', true);
        t.value = ''; b.value = ''; loadAllData(true);
      }).catch(function (err) { flashAdmin('noticeStatus', err.message, false); });
    });
  }

  function renderAdminBanners() {
    var wrap = document.getElementById('bannerList');
    if (!wrap) return;
    if (!state.banners.length) {
      wrap.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No banner slides.</div>';
      return;
    }
    wrap.innerHTML = state.banners.map(function (b) {
      return '<div class="admin-entry-item">' +
        '<img class="thumb" src="' + esc(b.img) + '" alt="' + esc(b.caption || 'Hero Slide') + '">' +
        '<div class="entry-meta"><strong>' + esc(b.caption || 'Hero Slide') + '</strong><span>' + esc(b.img) + '</span></div>' +
        '<button type="button" class="btn-delete-chip" data-del-ban="' + b.id + '">Delete</button>' +
      '</div>';
    }).join('');

    wrap.querySelectorAll('[data-del-ban]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!confirm('Delete this banner slide?')) return;
        api('/banners/' + this.dataset.delBan, { method: 'DELETE' }).then(function () { loadAllData(true); });
      });
    });
  }

  var bUploadBtn = document.getElementById('bannerUploadBtn');
  if (bUploadBtn) {
    bUploadBtn.addEventListener('click', function () {
      var fileEl = document.getElementById('bannerFile');
      var capEl = document.getElementById('bannerCaption');
      if (!fileEl.files[0]) { flashAdmin('bannerStatus', 'Select an image first.', false); return; }
      var fd = new FormData();
      fd.append('file', fileEl.files[0]);
      fd.append('caption', capEl.value.trim());
      apiForm('/banners', 'POST', fd).then(function () {
        flashAdmin('bannerStatus', 'Banner uploaded.', true);
        fileEl.value = ''; capEl.value = ''; loadAllData(true);
      }).catch(function (err) { flashAdmin('bannerStatus', err.message, false); });
    });
  }

  function renderAdminGallery() {
    var wrap = document.getElementById('galAdminList');
    if (!wrap) return;
    if (!state.gallery.length) {
      wrap.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No gallery items.</div>';
      return;
    }
    wrap.innerHTML = state.gallery.map(function (g) {
      var thumb = g.type === 'video'
        ? '<div class="thumb" style="display:flex;align-items:center;justify-content:center;color:var(--brass-accent);background:#112921;">▶</div>'
        : '<img class="thumb" src="' + esc(g.src) + '" alt="' + esc(g.caption || g.category) + '">';

      return '<div class="admin-entry-item">' +
        thumb +
        '<div class="entry-meta"><strong>' + esc(g.caption || g.category) + '</strong><span>' + esc(g.category) + ' (' + esc(g.type) + ')</span></div>' +
        '<button type="button" class="btn-delete-chip" data-del-g="' + g.id + '">Delete</button>' +
      '</div>';
    }).join('');

    wrap.querySelectorAll('[data-del-g]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!confirm('Remove this media item?')) return;
        api('/gallery/' + this.dataset.delG, { method: 'DELETE' }).then(function () { loadAllData(true); });
      });
    });
  }

  var gUploadBtn = document.getElementById('galUploadBtn');
  if (gUploadBtn) {
    gUploadBtn.addEventListener('click', function () {
      var fileEl = document.getElementById('galFile');
      var catEl = document.getElementById('galCategorySelect');
      var capEl = document.getElementById('galCaption');
      if (!fileEl.files[0]) { flashAdmin('galStatus', 'Select an image or video file.', false); return; }
      var fd = new FormData();
      fd.append('file', fileEl.files[0]);
      fd.append('category', catEl.value);
      fd.append('caption', capEl.value.trim());
      apiForm('/gallery', 'POST', fd).then(function () {
        flashAdmin('galStatus', 'Added to gallery.', true);
        fileEl.value = ''; capEl.value = ''; loadAllData(true);
      }).catch(function (err) { flashAdmin('galStatus', err.message, false); });
    });
  }

  function renderAdminAchievements() {
    var wrap = document.getElementById('achAdminList');
    if (!wrap) return;
    if (!state.achievements.length) {
      wrap.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No achievements recorded.</div>';
      return;
    }
    wrap.innerHTML = state.achievements.map(function (a) {
      var thumb = a.img
        ? '<img class="thumb" src="' + esc(a.img) + '" alt="' + esc(a.title) + '">'
        : '<div class="thumb" style="display:flex;align-items:center;justify-content:center;color:var(--gold-deep);background:var(--gold-soft);">★</div>';

      return '<div class="admin-entry-item">' +
        thumb +
        '<div class="entry-meta"><strong>' + esc(a.title) + '</strong><span>' + esc(a.meta || '') + '</span></div>' +
        '<button type="button" class="btn-delete-chip" data-del-a="' + a.id + '">Delete</button>' +
      '</div>';
    }).join('');

    wrap.querySelectorAll('[data-del-a]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!confirm('Delete this achievement?')) return;
        api('/achievements/' + this.dataset.delA, { method: 'DELETE' }).then(function () { loadAllData(true); });
      });
    });
  }

  var aUploadBtn = document.getElementById('achUploadBtn');
  if (aUploadBtn) {
    aUploadBtn.addEventListener('click', function () {
      var t = document.getElementById('achTitle').value.trim();
      if (!t) { flashAdmin('achStatus', 'Title is required.', false); return; }
      var fd = new FormData();
      fd.append('title', t);
      fd.append('meta', document.getElementById('achMeta').value.trim());
      fd.append('description', document.getElementById('achDesc').value.trim());
      var f = document.getElementById('achFile');
      if (f && f.files[0]) fd.append('file', f.files[0]);

      apiForm('/achievements', 'POST', fd).then(function () {
        flashAdmin('achStatus', 'Achievement saved.', true);
        document.getElementById('achTitle').value = '';
        document.getElementById('achMeta').value = '';
        document.getElementById('achDesc').value = '';
        if (f) f.value = '';
        loadAllData(true);
      }).catch(function (err) { flashAdmin('achStatus', err.message, false); });
    });
  }

  function renderAdminInquiries(admissions, messages) {
    var adWrap = document.getElementById('admissionAdminList');
    if (adWrap) {
      if (!admissions || !admissions.length) {
        adWrap.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No admission enquiries.</div>';
      } else {
        adWrap.innerHTML = admissions.map(function (item) {
          return '<div class="admin-entry-item">' +
            '<div class="entry-meta"><strong>' + esc(item.student) + ' (Class: ' + esc(item.class_applied || 'N/A') + ')</strong>' +
            '<span>Parent: ' + esc(item.parent) + ' · Phone: ' + esc(item.phone) + (item.email ? ' · ' + esc(item.email) : '') + '</span>' +
            '<p style="font-size:0.85rem;color:var(--text-body);margin-top:4px;">' + esc(item.message || 'No note') + '</p>' +
            '<span style="font-size:0.75rem;color:var(--text-muted);">' + esc(item.created_at) + '</span></div>' +
          '</div>';
        }).join('');
      }
    }

    var msgWrap = document.getElementById('messageAdminList');
    if (msgWrap) {
      if (!messages || !messages.length) {
        msgWrap.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No contact messages.</div>';
      } else {
        msgWrap.innerHTML = messages.map(function (m) {
          return '<div class="admin-entry-item">' +
            '<div class="entry-meta"><strong>' + esc(m.name) + ' (' + esc(m.phone) + ')</strong>' +
            '<span>' + (m.email ? 'Email: ' + esc(m.email) + ' · ' : '') + esc(m.message) + '</span>' +
            '<span style="font-size:0.75rem;color:var(--text-muted);display:block;margin-top:4px;">' + esc(m.created_at) + '</span></div>' +
          '</div>';
        }).join('');
      }
    }
  }

  /* ==========================================================================
     12. Data Hydration & Compliance / Calculator Features
     ========================================================================== */
  function getDefaultDisclosureDocs() {
    return [
      { docType: 'Affiliation', title: 'CBSE Affiliation / Extension Certificate', authority: 'Central Board of Secondary Education', validTill: 'Active Session', filePath: null },
      { docType: 'Society', title: 'Society / Trust Registration Deed', authority: 'Registrar of Societies, M.P.', validTill: 'Permanent', filePath: null },
      { docType: 'NOC', title: 'State Education No Objection Certificate (NOC)', authority: 'Dept. of School Education, M.P.', validTill: 'Active', filePath: null },
      { docType: 'Recognition', title: 'RTE Recognition Certificate', authority: 'District Education Officer, Chhindwara', validTill: 'Active', filePath: null },
      { docType: 'Safety', title: 'Building Safety Certificate (NBC Compliant)', authority: 'Public Works Dept. / Competent Engineer', validTill: 'Active', filePath: null },
      { docType: 'Safety', title: 'Fire Safety NOC', authority: 'Fire & Emergency Authority, Chhindwara', validTill: 'Active', filePath: null },
      { docType: 'Sanitation', title: 'Safe Drinking Water & Sanitation Certificate', authority: 'Municipal / Health Authority', validTill: 'Active', filePath: null },
      { docType: 'Governance', title: 'SMC & Parent-Teacher Association (PTA) List', authority: 'First Step School Management', validTill: 'Session 2026-27', filePath: null }
    ];
  }

  function renderDisclosure() {
    var d = state.disclosure || {};
    var map = {
      discAffiliationNo: d.affiliationNo || 'Available at School Office',
      discSchoolCode: d.schoolCode || 'Available at School Office',
      discUdiseCode: d.udiseCode || 'Available at School Office',
      discPrincipalName: d.principalName || 'Principal (M.A., B.Ed.)',
      discAffiliationPeriod: d.affiliationPeriod || 'Senior Secondary (Nursery to Class XII · CBSE)',
      discTeachingStaff: d.teachingStaffCount || 'Qualified Wing Faculty',
      discPassX: d.passXRecent || '100% Pass Record',
      discPassXii: d.passXiiRecent || '100% Pass Record'
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });

    var tbody = document.getElementById('disclosureDocsBody');
    if (tbody) {
      var docs = (state.disclosureDocs && state.disclosureDocs.length) ? state.disclosureDocs : getDefaultDisclosureDocs();
      tbody.innerHTML = docs.map(function (doc, idx) {
        var actionHtml = doc.filePath
          ? '<a href="' + esc(doc.filePath) + '" target="_blank" rel="noopener" class="btn btn-primary btn-sm">View Record</a>'
          : '<span class="notice-cat-badge cat-general">Office Copy</span>';
        return '<tr>' +
          '<td>' + (idx + 1) + '</td>' +
          '<td><strong>' + esc(doc.title) + '</strong></td>' +
          '<td>' + esc(doc.authority || 'School Office') + '</td>' +
          '<td>' + esc(doc.validTill || 'Active') + '</td>' +
          '<td>' + actionHtml + '</td>' +
        '</tr>';
      }).join('');
    }
  }

  function renderAdminDisclosure() {
    var d = state.disclosure || {};
    var fields = {
      discAffiliationIn: d.affiliationNo || '',
      discSchoolCodeIn: d.schoolCode || '',
      discUdiseIn: d.udiseCode || '',
      discPrincipalIn: d.principalName || '',
      discPeriodIn: d.affiliationPeriod || '',
      discStaffIn: d.teachingStaffCount || '',
      discPassXIn: d.passXRecent || '',
      discPassXiiIn: d.passXiiRecent || ''
    };
    Object.keys(fields).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = fields[id];
    });

    var listWrap = document.getElementById('disclosureAdminList');
    if (listWrap) {
      var docs = state.disclosureDocs || [];
      listWrap.innerHTML = docs.length
        ? docs.map(function (doc) {
            return '<div class="admin-entry-item">' +
              '<div class="entry-meta"><strong>[' + esc(doc.docType) + '] ' + esc(doc.title) + '</strong><span>' + esc(doc.authority || '') + ' · ' + esc(doc.validTill || '') + (doc.filePath ? ' · File attached' : '') + '</span></div>' +
              '<button type="button" class="btn-delete-chip" data-del-doc="' + doc.id + '">Delete</button>' +
            '</div>';
          }).join('')
        : '<div style="padding:16px;text-align:center;color:var(--text-muted);">No documents uploaded yet.</div>';

      listWrap.querySelectorAll('[data-del-doc]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Remove this disclosure document?')) return;
          api('/disclosure-docs/' + this.dataset.delDoc, { method: 'DELETE' }).then(function () { loadAllData(true); });
        });
      });
    }
  }

  function renderAdminTcList() {
    var wrap = document.getElementById('tcAdminList');
    if (!wrap) return;
    var list = state.transferCertificates || [];
    wrap.innerHTML = list.length
      ? list.map(function (tc) {
          return '<div class="admin-entry-item">' +
            '<div class="entry-meta"><strong>' + esc(tc.tcNumber) + ' — ' + esc(tc.studentName) + ' (' + esc(tc.classLast) + ')</strong><span>Adm: ' + esc(tc.admissionNo) + ' · DOB: ' + esc(tc.dob) + ' · Issued: ' + esc(tc.issueDate) + '</span></div>' +
            '<button type="button" class="btn-delete-chip" data-del-tc="' + tc.id + '">Delete</button>' +
          '</div>';
        }).join('')
      : '<div style="padding:16px;text-align:center;color:var(--text-muted);">No Transfer Certificates registered yet.</div>';

    wrap.querySelectorAll('[data-del-tc]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Delete this Transfer Certificate record?')) return;
        api('/tc/' + this.dataset.delTc, { method: 'DELETE' }).then(function () { loadAllData(true); });
      });
    });
  }

  var discSaveBtn = document.getElementById('discSaveBtn');
  if (discSaveBtn) {
    discSaveBtn.addEventListener('click', function () {
      var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      api('/disclosure', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          affiliationNo: val('discAffiliationIn'),
          schoolCode: val('discSchoolCodeIn'),
          udiseCode: val('discUdiseIn'),
          principalName: val('discPrincipalIn'),
          affiliationPeriod: val('discPeriodIn'),
          teachingStaffCount: val('discStaffIn'),
          passXRecent: val('discPassXIn'),
          passXiiRecent: val('discPassXiiIn')
        })
      }).then(function () {
        flashAdmin('discStatus', 'Disclosure records updated.', true);
        loadAllData(true);
      }).catch(function (err) { flashAdmin('discStatus', err.message, false); });
    });
  }

  var docUploadBtn = document.getElementById('docUploadBtn');
  if (docUploadBtn) {
    docUploadBtn.addEventListener('click', function () {
      var titleEl = document.getElementById('docTitleIn');
      var typeEl = document.getElementById('docTypeIn');
      var authEl = document.getElementById('docAuthorityIn');
      var valEl = document.getElementById('docValidIn');
      var fileEl = document.getElementById('docFileIn');
      if (!titleEl || !titleEl.value.trim()) { flashAdmin('docStatus', 'Certificate title is required.', false); return; }
      var fd = new FormData();
      fd.append('title', titleEl.value.trim());
      fd.append('docType', typeEl ? typeEl.value : 'Certificate');
      fd.append('authority', authEl ? authEl.value.trim() : '');
      fd.append('validTill', valEl ? valEl.value.trim() : '');
      if (fileEl && fileEl.files[0]) fd.append('file', fileEl.files[0]);
      apiForm('/disclosure-docs', 'POST', fd).then(function () {
        flashAdmin('docStatus', 'Disclosure document added.', true);
        titleEl.value = ''; if (authEl) authEl.value = ''; if (valEl) valEl.value = ''; if (fileEl) fileEl.value = '';
        loadAllData(true);
      }).catch(function (err) { flashAdmin('docStatus', err.message, false); });
    });
  }

  var tcAddBtn = document.getElementById('tcAddBtn');
  if (tcAddBtn) {
    tcAddBtn.addEventListener('click', function () {
      var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      var payload = {
        tcNumber: val('tcNumIn'),
        admissionNo: val('tcAdmIn'),
        studentName: val('tcNameIn'),
        fatherName: val('tcFatherIn'),
        dob: val('tcDobIn'),
        classLast: val('tcClassIn'),
        issueDate: val('tcIssueIn'),
        conduct: val('tcConductIn'),
        leavingReason: val('tcReasonIn')
      };
      if (!payload.tcNumber || !payload.admissionNo || !payload.studentName || !payload.dob || !payload.classLast) {
        flashAdmin('tcAdminStatus', 'TC Number, Admission No., Student Name, DOB, and Class are required.', false);
        return;
      }
      api('/tc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function () {
        flashAdmin('tcAdminStatus', 'Transfer Certificate registered.', true);
        ['tcNumIn', 'tcAdmIn', 'tcNameIn', 'tcFatherIn', 'tcDobIn', 'tcClassIn', 'tcIssueIn', 'tcReasonIn'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.value = '';
        });
        loadAllData(true);
      }).catch(function (err) { flashAdmin('tcAdminStatus', err.message, false); });
    });
  }

  /* ==========================================================================
     Public TC Verification Lookup
     ========================================================================== */
  function renderTcVerifiedCard(rec) {
    var box = document.getElementById('tcVerifyResult');
    if (!box) return;
    box.innerHTML = '<div class="tc-verified-card svg-check-anim">' +
      '<div class="tc-verified-banner">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path class="check-stroke" d="M7.5 12.5l3 3 6-6"/></svg>' +
        '<span>Transfer Certificate Verified</span>' +
      '</div>' +
      '<div class="tc-meta-grid">' +
        '<div class="tc-meta-cell"><span>TC Number</span><strong>' + esc(rec.tcNumber) + '</strong></div>' +
        '<div class="tc-meta-cell"><span>Admission No.</span><strong>' + esc(rec.admissionNo) + '</strong></div>' +
        '<div class="tc-meta-cell"><span>Student Name</span><strong>' + esc(rec.studentName) + '</strong></div>' +
        '<div class="tc-meta-cell"><span>Father / Guardian</span><strong>' + esc(rec.fatherName || 'On Record') + '</strong></div>' +
        '<div class="tc-meta-cell"><span>Class Last Studied</span><strong>' + esc(rec.classLast) + '</strong></div>' +
        '<div class="tc-meta-cell"><span>Issue Date</span><strong>' + esc(rec.issueDate) + '</strong></div>' +
        '<div class="tc-meta-cell"><span>Conduct</span><strong>' + esc(rec.conduct || 'Good') + '</strong></div>' +
        '<div class="tc-meta-cell"><span>Reason for Leaving</span><strong>' + esc(rec.leavingReason || 'Completed / Transfer') + '</strong></div>' +
      '</div>' +
    '</div>';
    var tcCard = box.querySelector('.svg-check-anim');
    if (tcCard) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { tcCard.classList.add('celebrated'); });
      });
    }
    launchBrassConfetti(document.getElementById('tcVerifyOutputPanel'), 0.5, 0.25);
  }

  var tcVerifyForm = document.getElementById('tcVerifyForm');
  if (tcVerifyForm) {
    tcVerifyForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var tcVal = (document.getElementById('tcSearchInput').value || '').trim();
      var dobVal = (document.getElementById('tcSearchDob').value || '').trim();
      var errEl = document.getElementById('tcVerifyError');
      if (errEl) errEl.classList.remove('show');
      if (!tcVal || !dobVal) {
        if (errEl) { errEl.textContent = 'Enter both TC/Admission Number and Date of Birth.'; errEl.classList.add('show'); }
        return;
      }

      fetch('/api/tc/verify?tc=' + encodeURIComponent(tcVal) + '&dob=' + encodeURIComponent(dobVal))
        .then(function (r) {
          if (!r.ok && r.status !== 404 && r.status !== 400) throw new Error('Static');
          return r.json().then(function (d) { return { ok: r.ok, data: d }; });
        })
        .then(function (res) {
          if (res.ok && res.data.found) {
            renderTcVerifiedCard(res.data.record);
          } else {
            if (errEl) { errEl.textContent = (res.data && res.data.error) || 'No matching record found.'; errEl.classList.add('show'); }
          }
        })
        .catch(function () {
          // Static hosting fallback (GitHub Pages sample support)
          var upper = tcVal.toUpperCase();
          if ((upper === 'TC-2026-DEMO' || upper === 'FSS-1042') && dobVal === '2011-05-14') {
            renderTcVerifiedCard({
              tcNumber: 'TC-2026-DEMO',
              admissionNo: 'FSS-1042',
              studentName: 'Aarav Sharma (Sample Record)',
              fatherName: 'Rajesh Sharma',
              classLast: 'Class 10',
              issueDate: '2026-04-15',
              leavingReason: 'Board Passed & Higher Studies (Sample)',
              conduct: 'Good & Exemplary'
            });
          } else if (errEl) {
            errEl.textContent = 'Live database lookup requires the active portal server, or try TC-2026-DEMO (DOB 2011-05-14) in preview mode.';
            errEl.classList.add('show');
          }
        });
    });
  }

  var tcTryDemoBtn = document.getElementById('tcTryDemoBtn');
  if (tcTryDemoBtn) {
    tcTryDemoBtn.addEventListener('click', function () {
      var noIn = document.getElementById('tcSearchInput');
      var dobIn = document.getElementById('tcSearchDob');
      if (noIn) noIn.value = 'TC-2026-DEMO';
      if (dobIn) dobIn.value = '2011-05-14';
      if (tcVerifyForm) tcVerifyForm.dispatchEvent(new Event('submit', { cancelable: true }));
    });
  }

  /* ==========================================================================
     NEP 2020 Age Eligibility & Fee Estimator Calculators
     ========================================================================== */
  function updateNepAgeResult() {
    var dobIn = document.getElementById('nepDobInput');
    var sessIn = document.getElementById('nepSessionSelect');
    var box = document.getElementById('nepResultBox');
    if (!dobIn || !sessIn || !box) return;
    if (!dobIn.value) {
      box.innerHTML = '<span class="calc-placeholder">Select a Date of Birth above to view exact age and eligible class.</span>';
      return;
    }

    var dob = new Date(dobIn.value + 'T00:00:00');
    var year = parseInt(sessIn.value, 10) || 2026;
    var cutoff = new Date(year, 2, 31); // March 31
    if (isNaN(dob.getTime()) || dob > cutoff) {
      box.innerHTML = '<div class="calc-age-summary"><strong>Invalid Date</strong><span class="calc-eligible-pill warn">Check DOB</span></div><p style="font-size:0.88rem;color:var(--text-muted);">Date of birth cannot be after March 31, ' + year + '.</p>';
      return;
    }

    var y = cutoff.getFullYear() - dob.getFullYear();
    var m = cutoff.getMonth() - dob.getMonth();
    var d = cutoff.getDate() - dob.getDate();
    if (d < 0) {
      m -= 1;
      var prevDays = new Date(cutoff.getFullYear(), cutoff.getMonth(), 0).getDate();
      d += prevDays;
    }
    if (m < 0) {
      y -= 1;
      m += 12;
    }

    var recClass = '';
    var recSelectVal = '';
    var pillCls = 'calc-eligible-pill';
    var note = '';
    if (y < 3) {
      recClass = 'Below Nursery Age';
      pillCls += ' warn';
      note = 'Under NEP 2020, minimum age for Nursery entry is 3+ years as of 31 March ' + year + '.';
    } else if (y === 3) {
      recClass = 'Nursery';
      recSelectVal = 'Nursery';
      note = 'Meets NEP 2020 Foundational Year 1 norm (3+ years as on March 31).';
    } else if (y === 4) {
      recClass = 'LKG';
      recSelectVal = 'LKG';
      note = 'Meets NEP 2020 Foundational Year 2 norm (4+ years as on March 31).';
    } else if (y === 5) {
      recClass = 'UKG';
      recSelectVal = 'UKG';
      note = 'Meets NEP 2020 Foundational Year 3 norm (5+ years as on March 31).';
    } else if (y === 6) {
      recClass = 'Class 1';
      recSelectVal = '1';
      note = 'Meets CBSE/NEP 2020 mandatory 6+ age rule for Class 1 admission.';
    } else if (y <= 17) {
      var grade = Math.min(12, y - 5);
      recClass = 'Class ' + grade;
      recSelectVal = String(grade);
      note = 'Indicative grade placement (subject to Transfer Certificate and previous report card).';
    } else {
      recClass = 'Consult School Office';
      pillCls += ' warn';
      note = 'For senior age exceptions, please speak directly with the Admissions Counselor.';
    }

    box.innerHTML = '<div class="calc-age-summary">' +
      '<strong>' + y + ' Yrs, ' + m + ' Mos, ' + d + ' Days</strong>' +
      '<span class="' + pillCls + '">' + esc(recClass) + '</span>' +
    '</div>' +
    '<p style="font-size:0.88rem;color:var(--text-body);margin-bottom:' + (recSelectVal ? '12px' : '0') + ';">' + esc(note) + '</p>' +
    (recSelectVal ? '<button type="button" class="btn btn-primary btn-sm nep-apply-class-btn">Apply for ' + esc(recClass) + ' ↑</button>' : '');

    var applyBtn = box.querySelector('.nep-apply-class-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var clsSel = document.getElementById('ad_class');
        if (clsSel) clsSel.value = recSelectVal;
        var form = document.getElementById('admissionForm');
        if (form) form.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      });
    }
  }

  var nepDobEl = document.getElementById('nepDobInput');
  var nepSessEl = document.getElementById('nepSessionSelect');
  if (nepDobEl) nepDobEl.addEventListener('change', updateNepAgeResult);
  if (nepSessEl) nepSessEl.addEventListener('change', updateNepAgeResult);

  var FEE_SLABS = {
    pre: { label: 'Nursery', tuitionQ: 6600, activityQ: 1400, name: 'Pre-Primary (Nursery – UKG)' },
    primary: { label: '1', tuitionQ: 7500, activityQ: 1650, name: 'Primary (Classes 1 – 5)' },
    middle: { label: '6', tuitionQ: 8700, activityQ: 1950, name: 'Middle Wing (Classes 6 – 8)' },
    sec: { label: '9', tuitionQ: 10200, activityQ: 2400, name: 'Secondary (Classes 9 – 10)' },
    sr_comm: { label: '11', tuitionQ: 11400, activityQ: 2700, name: 'Sr. Secondary (11–12 Commerce)' },
    sr_sci: { label: '11', tuitionQ: 12300, activityQ: 3300, name: 'Sr. Secondary (11–12 Science)' }
  };
  var BUS_FEES_Q = { none: 0, zone1: 2700, zone2: 3900 };

  function formatInr(num) {
    return '₹' + Math.round(num).toLocaleString('en-IN');
  }

  function renderFeeEstimate() {
    var gradeEl = document.getElementById('feeGradeSelect');
    var freqEl = document.getElementById('feeFreqSelect');
    var busEl = document.getElementById('feeTransportSelect');
    var box = document.getElementById('feeSummaryBox');
    if (!gradeEl || !freqEl || !busEl || !box) return;

    var slab = FEE_SLABS[gradeEl.value] || FEE_SLABS.pre;
    var busQ = BUS_FEES_Q[busEl.value] || 0;
    var mult = freqEl.value === 'annual' ? 4 : (freqEl.value === 'monthly' ? (1 / 3) : 1);
    var freqText = freqEl.value === 'annual' ? 'Annual' : (freqEl.value === 'monthly' ? 'Monthly Avg' : 'Quarterly');

    var tFee = slab.tuitionQ * mult;
    var aFee = slab.activityQ * mult;
    var bFee = busQ * mult;
    var total = tFee + aFee + bFee;

    box.innerHTML =
      '<div class="fee-line"><span>Tuition Component (' + freqText + ')</span><span>' + formatInr(tFee) + '</span></div>' +
      '<div class="fee-line"><span>Computer Lab, Smart Class &amp; Activity</span><span>' + formatInr(aFee) + '</span></div>' +
      '<div class="fee-line"><span>School Bus Transport</span><span>' + (bFee > 0 ? formatInr(bFee) : 'Not Selected') + '</span></div>' +
      '<div class="fee-line"><span>Estimated ' + freqText + ' Total</span><span>' + formatInr(total) + '</span></div>';
  }

  ['feeGradeSelect', 'feeFreqSelect', 'feeTransportSelect'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', renderFeeEstimate);
  });
  renderFeeEstimate();

  var feePrefillBtn = document.getElementById('feePrefillBtn');
  if (feePrefillBtn) {
    feePrefillBtn.addEventListener('click', function () {
      var gradeEl = document.getElementById('feeGradeSelect');
      var busEl = document.getElementById('feeTransportSelect');
      var clsSel = document.getElementById('ad_class');
      var msgEl = document.getElementById('ad_msg');
      var slab = gradeEl ? (FEE_SLABS[gradeEl.value] || FEE_SLABS.pre) : FEE_SLABS.pre;
      if (clsSel) clsSel.value = slab.label;
      if (msgEl && busEl) {
        var busLabel = busEl.options[busEl.selectedIndex].text;
        msgEl.value = 'Enquiring for ' + slab.name + ' · Transport: ' + busLabel;
      }
      var form = document.getElementById('admissionForm');
      if (form) form.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    });
  }

  function loadAllData(includeAdmin) {
    return api('/public/all').then(function (data) {
      state.banners = data.banners || [];
      state.gallery = data.gallery || [];
      state.achievements = data.achievements || [];
      state.notices = data.notices || [];
      state.announcement = data.announcement || null;
      state.disclosure = data.disclosure || null;
      state.disclosureDocs = data.disclosureDocs || [];

      renderUrgentRibbon();
      renderHeroSlider();
      renderNotices();
      renderAchievements();
      renderGallery();
      renderDisclosure();

      if (includeAdmin) {
        renderAdminAnnouncement();
        renderAdminNotices();
        renderAdminBanners();
        renderAdminGallery();
        renderAdminAchievements();
        renderAdminDisclosure();

        return Promise.all([api('/admissions'), api('/messages'), api('/tc')]).then(function (res) {
          renderAdminInquiries(res[0], res[1]);
          state.transferCertificates = res[2] || [];
          renderAdminTcList();
        }).catch(function (e) { console.warn('Admin data:', e); });
      }
    }).catch(function (err) {
      console.warn('Public API hydration fallback:', err);
      state.announcement = state.announcement || {
        text: 'Admissions Open for Session 2026-27 (Nursery to Class 12) — Campus Enquiries Open',
        linkNav: 'admissions',
        linkLabel: 'Apply Now',
        enabled: 1
      };
      if (!state.notices.length) {
        state.notices = [
          { id: 1, title: 'Admissions open for Academic Session 2026-27', category: 'Admissions', date: '24/09/2026', text: 'Enquiries are open for Nursery through Class 12. Connect with the school office or submit online.' },
          { id: 2, title: 'Modern Computer Lab & Coding Practical Schedule', category: 'Exams', date: '20/09/2026', text: 'Weekly practical sessions and unit assessments in Computer Science commence this month for Middle & Senior wings.' },
          { id: 3, title: 'School Office & Winter Vacation Schedule', category: 'Holidays', date: 'Mon-Fri', text: 'The school administrative office is open Monday to Friday, 9:00 AM to 12:30 PM for parent visits and holiday circulars.' }
        ];
      }
      renderUrgentRibbon();
      renderHeroSlider();
      renderNotices();
      renderAchievements();
      renderGallery();
      renderDisclosure();
    });
  }

  /* ==========================================================================
     13. Interactive Campus Hotspot Map & Topper Filters
     ========================================================================== */
  var hotspotData = {
    computer: {
      photo: 'img/facility-robotics.jpg',
      tag: 'Technology Wing',
      title: 'Modern Computer Laboratory',
      desc: 'A spacious, air-conditioned computer laboratory equipped with modern desktop systems, high-speed internet connectivity, and structured IT curriculum from primary through senior secondary.',
      specs: ['50+ Computers', '1:1 Access', 'High-Speed Fiber', 'IT & Coding']
    },
    classrooms: {
      photo: 'img/facility-smartclass.jpg',
      tag: 'Central Academic Block',
      title: 'Smart Interactive Classrooms',
      desc: 'Digital touch-screen smart boards in every section equipped with CBSE curriculum modules for interactive quizzes, anatomical/mathematical visualizations, and multimedia lectures.',
      specs: ['4K Interactive Displays', 'E-Learning Suite', 'Ergonomic Desks', 'Airy Ventilation']
    },
    science: {
      photo: 'img/facility-science.jpg',
      tag: 'West Science Wing',
      title: 'Composite Science Laboratories',
      desc: 'Dedicated practical experimental bays for Physics, Chemistry, and Biology. Built with optical microscopes, fume exhausts, safety stations, and precision instruments.',
      specs: ['Physics Station', 'Chemistry Lab', 'Biology Optics', 'CBSE Standardized']
    },
    sports: {
      photo: 'img/building.jpg',
      tag: 'Campus Front Grounds',
      title: 'Athletics & Sports Complex',
      desc: 'Expansive open ground designed for inter-house football, cricket coaching nets, volleyball, track sprint lanes, and daily physical education under trained instructors.',
      specs: ['Open Grounds', 'Cricket Nets', 'Volleyball Court', 'Morning Yoga']
    },
    library: {
      photo: 'img/facility-library.jpg',
      tag: 'East Tranquil Wing',
      title: 'Literary Library & Resource Center',
      desc: 'A quiet reading hall containing thousands of titles, CBSE reference guides, encyclopedias, national daily newspapers, and student-published literary anthologies.',
      specs: ['5,000+ Titles', 'Reading Hall', 'Exam Reference Shelf', 'Periodicals']
    }
  };

  function renderHotspot(key) {
    var data = hotspotData[key] || hotspotData.computer;
    var container = document.getElementById('hotspotDetailCard');
    if (!container) return;

    container.classList.add('is-swapping');
    setTimeout(function () {
      container.innerHTML = [
        '<img src="' + esc(data.photo) + '" alt="' + esc(data.title) + '" class="spot-detail-photo" loading="lazy">',
        '<span class="spot-detail-tag">' + esc(data.tag) + '</span>',
        '<h3>' + esc(data.title) + '</h3>',
        '<p>' + esc(data.desc) + '</p>',
        '<div class="spot-spec-list">',
        data.specs.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join(''),
        '</div>'
      ].join('');
      container.classList.remove('is-swapping');
    }, prefersReducedMotion() ? 20 : 120);
  }

  function initCampusHotspots() {
    var pins = document.querySelectorAll('.map-hotspot-pin');
    if (!pins.length) return;

    renderHotspot('computer');

    pins.forEach(function (pin) {
      pin.addEventListener('click', function () {
        pins.forEach(function (p) { p.classList.remove('active'); });
        this.classList.add('active');
        renderHotspot(this.dataset.spot);
      });
    });
  }

  function initTopperFilters() {
    var filterWrap = document.getElementById('topperFilterTabs');
    var cards = document.querySelectorAll('.topper-honor-card');
    if (!filterWrap || !cards.length) return;

    syncGlider(filterWrap);
    filterWrap.querySelectorAll('.topper-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterWrap.querySelectorAll('.topper-tab-btn').forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        syncGlider(filterWrap);

        var filter = this.dataset.filter;
        cards.forEach(function (card) {
          if (filter === 'all' || card.dataset.category === filter) {
            card.style.display = 'flex';
            setTimeout(function () { card.style.opacity = '1'; card.style.transform = 'translateY(0)'; }, 40);
          } else {
            card.style.opacity = '0';
            card.style.transform = 'translateY(8px)';
            setTimeout(function () { card.style.display = 'none'; }, 180);
          }
        });
      });
    });
  }

  /* ==========================================================================
     14. 3D Fluid Mesh Wave Animation (Subtle Gold, Navy & Crimson on White)
     ========================================================================== */
  function initFluidMeshWave() {
    var canvas = document.getElementById('fluidMeshCanvas');
    if (!canvas) return;

    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var isMobile = false;
    var animId = null;
    var isRunning = true;
    var gradGold = null;
    var gradNavy = null;
    var gradCrimson = null;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      isMobile = width < 768;

      gradGold = ctx.createLinearGradient(0, height * 0.1, width, height * 0.9);
      gradGold.addColorStop(0, 'rgba(184, 148, 110, 0.11)');
      gradGold.addColorStop(0.5, 'rgba(184, 148, 110, 0.055)');
      gradGold.addColorStop(1, 'rgba(184, 148, 110, 0.012)');

      gradNavy = ctx.createLinearGradient(0, height * 0.2, width, height * 0.85);
      gradNavy.addColorStop(0, 'rgba(17, 41, 33, 0.06)');
      gradNavy.addColorStop(0.5, 'rgba(26, 58, 47, 0.03)');
      gradNavy.addColorStop(1, 'rgba(17, 41, 33, 0.008)');

      gradCrimson = ctx.createLinearGradient(0, height * 0.3, width, height);
      gradCrimson.addColorStop(0, 'rgba(72, 102, 88, 0.05)');
      gradCrimson.addColorStop(0.6, 'rgba(118, 88, 54, 0.024)');
      gradCrimson.addColorStop(1, 'rgba(17, 41, 33, 0.004)');
    }

    var time = 0;
    var lastTimestamp = 0;

    function drawWaveRibbon(baseY, amp, freq, speed, phase, breathAmp, style) {
      var step = isMobile ? 32 : 18;
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.moveTo(0, height);

      var startY = baseY + Math.sin(time * speed + phase) * (amp + breathAmp);
      ctx.lineTo(0, startY);

      var prevX = 0;
      var prevY = startY;

      for (var x = step; x <= width + step; x += step) {
        var currentY = baseY +
          Math.sin(x * freq + time * speed + phase) * amp +
          Math.cos(x * (freq * 0.6) - time * (speed * 0.7) + phase) * (amp * 0.5) +
          Math.sin(time * 0.4) * breathAmp;

        var midX = (prevX + x) / 2;
        var midY = (prevY + currentY) / 2;
        ctx.quadraticCurveTo(prevX, prevY, midX, midY);

        prevX = x;
        prevY = currentY;
      }

      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }

    function renderStaticWave() {
      resize();
      ctx.clearRect(0, 0, width, height);
      drawWaveRibbon(height * 0.5, 45, 0.0025, 0, 0, 0, gradNavy);
      drawWaveRibbon(height * 0.6, 40, 0.0035, 0, 2, 0, gradGold);
      drawWaveRibbon(height * 0.7, 30, 0.0045, 0, 4, 0, gradCrimson);
    }

    if (prefersReducedMotion()) {
      renderStaticWave();
      return;
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 100);
    }, { passive: true });

    resize();

    function loop(timestamp) {
      if (!isRunning) return;
      if (!lastTimestamp) lastTimestamp = timestamp;
      var delta = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;
      if (delta > 0.1) delta = 0.1;
      time += delta * 1.1;

      ctx.clearRect(0, 0, width, height);
      var breath = Math.sin(time * 0.6) * 12;

      drawWaveRibbon(height * 0.46, isMobile ? 34 : 52, 0.0022, 0.5, 0.0, breath * 0.8, gradNavy);
      drawWaveRibbon(height * 0.58, isMobile ? 28 : 45, 0.0031, 0.7, 2.1, breath, gradGold);
      drawWaveRibbon(height * 0.70, isMobile ? 22 : 36, 0.0042, 0.9, 4.2, breath * 0.6, gradCrimson);

      animId = requestAnimationFrame(loop);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        isRunning = false;
        if (animId) cancelAnimationFrame(animId);
      } else if (!isRunning) {
        isRunning = true;
        lastTimestamp = 0;
        animId = requestAnimationFrame(loop);
      }
    });

    animId = requestAnimationFrame(loop);
  }

  /* ==========================================================================
     15. Interactive Scroll Controller
     ========================================================================== */
  function initScrollInteractions() {
    var progressBar = document.getElementById('scrollProgressBar');
    var navBar = document.getElementById('pillNavBar');
    var bttBtn = document.getElementById('backToTopBtn');
    var bttRing = document.getElementById('bttRingProgress');
    var bttCircumference = 126;

    if (bttBtn) {
      bttBtn.addEventListener('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      });
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(function () {
        var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
        var docHeight = document.documentElement.scrollHeight - window.innerHeight;
        var progressPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        var clampedPercent = Math.min(100, Math.max(0, progressPercent));

        if (progressBar) {
          progressBar.style.width = clampedPercent + '%';
        }
        if (navBar) {
          navBar.classList.toggle('nav-scrolled', scrollTop > 40);
        }
        if (bttBtn) {
          if (scrollTop > 350) {
            bttBtn.classList.add('visible');
            if (bttRing) {
              var offset = bttCircumference - (clampedPercent / 100) * bttCircumference;
              bttRing.style.strokeDashoffset = Math.max(0, offset);
            }
          } else {
            bttBtn.classList.remove('visible');
          }
        }

        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ==========================================================================
     16. Application Boot Sequence
     ========================================================================== */
  var booted = false;
  function bootApp() {
    if (booted) return;
    booted = true;
    initIntroSplash();
    initPillNav();
    initCardTilts();
    initScrollReveals();
    initCampusHotspots();
    initTopperFilters();
    initCounters();
    initStageExplorer();
    initFluidMeshWave();
    initScrollInteractions();

    window.addEventListener('resize', syncAllGliders, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncAllGliders);
    }

    loadAllData(false).then(function () {
      routeFromHash();
      syncAllGliders();
    }).catch(function () {
      routeFromHash();
      syncAllGliders();
    });
  }

  document.addEventListener('DOMContentLoaded', bootApp);
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    bootApp();
  }

})();
