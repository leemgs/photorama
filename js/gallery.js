/* Photorama — modern vanilla JS (no jQuery or external libraries)
   - responsive navigation
   - home hero slideshow
   - image lightbox with keyboard + swipe navigation
   - site search overlay and /search/ page (reads search.json)
   - scroll-to-top button
*/
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(selector, root) { return (root || document).querySelector(selector); }
  function $all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

  /* ---------- Header shadow on scroll ---------- */
  var header = $('#site-header');
  if (header) {
    var onScrollHeader = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScrollHeader, { passive: true });
    onScrollHeader();
  }

  /* ---------- Mobile navigation ---------- */
  var navToggle = $('#nav-toggle');
  var navMenu = $('#nav-menu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      var open = navMenu.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.textContent = open ? '✕' : '☰';
    });
    document.addEventListener('click', function (event) {
      if (!navMenu.classList.contains('is-open')) return;
      if (navMenu.contains(event.target) || navToggle.contains(event.target)) return;
      navMenu.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.textContent = '☰';
    });
    window.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
        navMenu.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.textContent = '☰';
        navToggle.focus();
      }
    });
  }

  /* ---------- Home hero slideshow ---------- */
  var hero = $('#hero-slides');
  if (hero) {
    var slides = $all('.hero-slide', hero);
    var dots = $all('.hero-dot');
    var current = 0;
    var heroTimer = null;
    var HERO_INTERVAL = 5000;

    var showSlide = function (index) {
      if (!slides.length) return;
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle('is-active', i === current);
        slide.setAttribute('aria-hidden', String(i !== current));
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle('is-active', i === current);
        dot.setAttribute('aria-pressed', String(i === current));
      });
    };

    var scheduleHero = function () {
      if (heroTimer) clearInterval(heroTimer);
      heroTimer = null;
      if (reduceMotion || slides.length < 2) return;
      heroTimer = setInterval(function () {
        if (document.hidden) return;
        showSlide(current + 1);
      }, HERO_INTERVAL);
    };

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        showSlide(i);
        scheduleHero();
      });
    });

    var heroStartX = null;
    hero.addEventListener('touchstart', function (event) {
      heroStartX = event.touches[0].clientX;
    }, { passive: true });
    hero.addEventListener('touchend', function (event) {
      if (heroStartX === null) return;
      var dx = event.changedTouches[0].clientX - heroStartX;
      if (Math.abs(dx) > 40) {
        showSlide(current + (dx < 0 ? 1 : -1));
        scheduleHero();
      }
      heroStartX = null;
    }, { passive: true });

    showSlide(0);
    scheduleHero();
  }

  /* ---------- Lightbox ---------- */
  var popupLinks = $all('a.popup');
  if (popupLinks.length) {
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.id = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', '사진 크게 보기');
    lb.hidden = true;
    lb.innerHTML =
      '<button type="button" class="lb-close" aria-label="닫기">✕</button>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="이전 사진">‹</button>' +
      '<figure class="lightbox-figure">' +
      '<img id="lb-img" alt="">' +
      '<figcaption class="lightbox-caption"><span id="lb-caption"></span><span class="lightbox-counter" id="lb-counter"></span></figcaption>' +
      '</figure>' +
      '<button type="button" class="lb-btn lb-next" aria-label="다음 사진">›</button>';
    document.body.appendChild(lb);

    var lbImg = $('#lb-img', lb);
    var lbCaption = $('#lb-caption', lb);
    var lbCounter = $('#lb-counter', lb);
    var lbClose = $('.lb-close', lb);
    var lbPrev = $('.lb-prev', lb);
    var lbNext = $('.lb-next', lb);
    var lbIndex = 0;
    var lastFocus = null;

    var renderLightbox = function (index) {
      lbIndex = (index + popupLinks.length) % popupLinks.length;
      var link = popupLinks[lbIndex];
      var img = link.querySelector('img');
      lbImg.src = link.getAttribute('href');
      lbImg.alt = img ? (img.getAttribute('alt') || '') : '';
      lbCaption.textContent = link.getAttribute('data-caption') || (img ? img.getAttribute('alt') : '') || '';
      lbCounter.textContent = (lbIndex + 1) + ' / ' + popupLinks.length;
      var multiple = popupLinks.length > 1;
      lbPrev.hidden = !multiple;
      lbNext.hidden = !multiple;
    };

    var openLightbox = function (index) {
      lastFocus = document.activeElement;
      renderLightbox(index);
      lb.hidden = false;
      document.body.classList.add('lb-open');
      requestAnimationFrame(function () { lb.classList.add('is-open'); });
      lbClose.focus();
    };

    var closeLightbox = function () {
      lb.classList.remove('is-open');
      document.body.classList.remove('lb-open');
      window.setTimeout(function () { lb.hidden = true; }, 160);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    popupLinks.forEach(function (link, i) {
      link.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return; // let open-in-new-tab work
        event.preventDefault();
        openLightbox(i);
      });
    });

    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { renderLightbox(lbIndex - 1); });
    lbNext.addEventListener('click', function () { renderLightbox(lbIndex + 1); });
    lb.addEventListener('click', function (event) {
      if (event.target === lb) closeLightbox();
    });
    window.addEventListener('keydown', function (event) {
      if (lb.hidden) return;
      if (event.key === 'Escape') { event.preventDefault(); closeLightbox(); }
      else if (event.key === 'ArrowLeft' && popupLinks.length > 1) { event.preventDefault(); renderLightbox(lbIndex - 1); }
      else if (event.key === 'ArrowRight' && popupLinks.length > 1) { event.preventDefault(); renderLightbox(lbIndex + 1); }
      else if (event.key === 'Tab') {
        // keep focus inside the lightbox
        var focusables = [lbClose, lbPrev, lbNext].filter(function (el) { return !el.hidden; });
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });

    var lbStartX = null;
    var lbStartY = null;
    lb.addEventListener('touchstart', function (event) {
      lbStartX = event.touches[0].clientX;
      lbStartY = event.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (event) {
      if (lbStartX === null || popupLinks.length < 2) return;
      var dx = event.changedTouches[0].clientX - lbStartX;
      var dy = event.changedTouches[0].clientY - lbStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        renderLightbox(lbIndex + (dx < 0 ? 1 : -1));
      }
      lbStartX = null;
      lbStartY = null;
    }, { passive: true });
  }

  /* ---------- Search ---------- */
  var searchIndexPromise = null;
  function getSearchIndex(url) {
    if (!searchIndexPromise) {
      searchIndexPromise = fetch(url, { cache: 'no-store' })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .then(function (data) {
          if (!Array.isArray(data)) return [];
          return data.filter(function (item) {
            return item && typeof item === 'object' && item.title && item.url;
          });
        })
        .catch(function () { return []; });
    }
    return searchIndexPromise;
  }

  function matches(item, query) {
    var haystack = [item.title, item.description, item.content, item.url, item.tags]
      .filter(Boolean).join(' ').toLowerCase();
    return query.split(/\s+/).every(function (word) { return haystack.indexOf(word) !== -1; });
  }

  function renderResults(listEl, items, query, onSelect) {
    listEl.textContent = '';
    if (!query) return;
    if (!items.length) {
      var empty = document.createElement('li');
      empty.className = 'search-empty';
      empty.textContent = '검색 결과가 없습니다. 다른 키워드로 검색해 보세요.';
      listEl.appendChild(empty);
      return;
    }
    items.forEach(function (item, i) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = item.url;
      var titleSpan = document.createElement('span');
      titleSpan.className = 'result-title';
      titleSpan.textContent = item.title;
      if (item.description) {
        var desc = document.createElement('span');
        desc.className = 'result-desc';
        desc.textContent = item.description;
        titleSpan.appendChild(desc);
      }
      var arrow = document.createElement('span');
      arrow.className = 'result-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      a.appendChild(titleSpan);
      a.appendChild(arrow);
      a.addEventListener('mouseenter', function () {
        if (onSelect) onSelect(i);
      });
      li.appendChild(a);
      listEl.appendChild(li);
    });
  }

  // Search overlay
  var searchOverlay = $('#js-super-search');
  if (searchOverlay) {
    var searchInput = $('#js-super-search__input', searchOverlay);
    var searchResults = $('#js-super-search__results', searchOverlay);
    var searchClose = $('#search-close', searchOverlay);
    var searchUrl = searchOverlay.getAttribute('data-index') || '/search.json';
    var index = [];
    var selected = -1;
    var lastFocus = null;

    var getLinks = function () { return $all('a', searchResults); };
    var setSelected = function (next) {
      var links = getLinks();
      if (!links.length) { selected = -1; return; }
      selected = ((next % links.length) + links.length) % links.length;
      links.forEach(function (link, i) { link.classList.toggle('is-selected', i === selected); });
      links[selected].scrollIntoView({ block: 'nearest' });
    };

    var runSearch = function () {
      var query = searchInput.value.trim().toLowerCase();
      if (query.length < 2) {
        searchResults.textContent = '';
        selected = -1;
        return;
      }
      var found = index.filter(function (item) { return matches(item, query); }).slice(0, 12);
      renderResults(searchResults, found, query);
      selected = -1;
    };

    var loadOverlayIndex = function () {
      return getSearchIndex(searchUrl).then(function (items) {
        index = items;
        if (!searchOverlay.hidden) runSearch();
      });
    };
    loadOverlayIndex();

    var openSearch = function () {
      lastFocus = document.activeElement;
      searchOverlay.hidden = false;
      document.body.classList.add('lb-open');
      searchInput.value = '';
      searchResults.textContent = '';
      selected = -1;
      searchInput.focus();
      if (!index.length) loadOverlayIndex();
    };

    var closeSearch = function () {
      searchOverlay.hidden = true;
      document.body.classList.remove('lb-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    $all('.js-search-open').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        openSearch();
      });
    });
    if (searchClose) searchClose.addEventListener('click', closeSearch);
    searchOverlay.addEventListener('click', function (event) {
      if (event.target === searchOverlay) closeSearch();
    });
    searchInput.addEventListener('input', runSearch);
    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') { event.preventDefault(); setSelected(selected + 1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); setSelected(selected < 0 ? getLinks().length - 1 : selected - 1); }
      else if (event.key === 'Enter') {
        var links = getLinks();
        var target = links[selected >= 0 ? selected : 0];
        if (target) { event.preventDefault(); window.location.href = target.href; }
      }
    });
    window.addEventListener('keydown', function (event) {
      if (searchOverlay.hidden) {
        // "/" opens search when not typing in a field
        var tag = (document.activeElement && document.activeElement.tagName) || '';
        if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          event.preventDefault();
          openSearch();
        }
        return;
      }
      if (event.key === 'Escape') { event.preventDefault(); closeSearch(); }
    });
  }

  // Full search page
  var searchPage = $('#site-search');
  if (searchPage) {
    var pageInput = $('#search-input', searchPage);
    var pageResults = $('#results-container', searchPage);
    var pageCount = $('#search-count', searchPage);
    var pageUrl = searchPage.getAttribute('data-index') || '/search.json';
    var pageIndex = [];

    var runPageSearch = function () {
      var query = pageInput.value.trim().toLowerCase();
      if (!query) {
        pageResults.textContent = '';
        pageCount.textContent = '검색어를 입력해 주세요.';
        return;
      }
      var found = pageIndex.filter(function (item) { return matches(item, query); });
      pageCount.textContent = found.length ? (found.length + '개 결과') : '검색 결과가 없습니다.';
      renderResults(pageResults, found.slice(0, 30), query);
    };

    getSearchIndex(pageUrl).then(function (items) {
      pageIndex = items;
      if (pageInput.value.trim()) runPageSearch();
    });
    pageInput.addEventListener('input', runPageSearch);

    // Fill ?q= from URL for shareable searches
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get('q')) { pageInput.value = params.get('q'); runPageSearch(); }
    } catch (error) {}
  }

  /* ---------- Scroll to top ---------- */
  var toTop = $('#to-top');
  if (toTop) {
    var onScrollTop = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 320);
    };
    window.addEventListener('scroll', onScrollTop, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    onScrollTop();
  }
})();
