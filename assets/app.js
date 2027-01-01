(() => {
  'use strict';
  document.documentElement.classList.add('js-ready');
  const $ = id => document.getElementById(id);
  const year = $('year');
  if (year) year.textContent = new Date().getFullYear();
  const isArchive = document.body.dataset.page === 'archive';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // One small scroll update, scheduled at most once per animation frame.
  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.reading-progress');
  let scrollPending = false;
  function updateScroll() {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0})`;
    header?.classList.toggle('is-scrolled', window.scrollY > 50);
    scrollPending = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollPending) { scrollPending = true; requestAnimationFrame(updateScroll); }
  }, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  const menuToggle = document.querySelector('.menu-toggle');
  const nav = $('main-nav');
  function closeMenu() {
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'Open navigation');
    nav?.classList.remove('is-open');
  }
  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav?.classList.toggle('is-open', open);
  });
  nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('click', event => { if (!header?.contains(event.target)) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle?.getAttribute('aria-expanded') === 'true') {
      closeMenu(); menuToggle.focus();
    }
  });
  window.matchMedia('(min-width: 960px)').addEventListener('change', event => { if (event.matches) closeMenu(); });

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const reveals = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        reveals.unobserve(entry.target);
      }
    }, { threshold: .04, rootMargin: '0px 0px 35px 0px' });
    document.querySelectorAll('.reveal').forEach(element => reveals.observe(element));
  } else document.querySelectorAll('.reveal').forEach(element => element.classList.add('is-visible'));

  const notes = [
    '“What the tide takes away, the heart learns to carry.”',
    '“We do not return to the sea. We return to the person we were beside it.”',
    '“Even the loneliest shore is visited by the waves.”',
    '“Every horizon is a promise the water never has to keep.”',
    '“The sea knows the art of leaving without saying goodbye.”',
    '“In the language of waves, nothing is ever truly still.”',
    '“Some memories are made of salt. They never quite fade.”'
  ];
  $('another-tide')?.addEventListener('click', () => {
    const quote = $('tide-quote');
    const available = notes.filter(note => note !== quote.textContent);
    quote.textContent = available[Math.floor(Math.random() * available.length)];
  });

  const safeId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(id);
  const safeTitle = title => typeof title === 'string' && title.trim() ? title.slice(0, 150) : 'An ocean moment';
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function modalState() {
    document.body.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
  }
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('.dialog-close')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', modalState);
  });

  const videoDialog = $('video-dialog');
  const videoFrame = $('video-dialog-frame');
  function openVideo(id, title, shorts) {
    if (!safeId(id)) return;
    const url = `https://www.youtube.com/${shorts ? 'shorts/' : 'watch?v='}${encodeURIComponent(id)}`;
    if (!videoDialog || typeof videoDialog.showModal !== 'function') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    $('video-dialog-title').textContent = safeTitle(title);
    $('video-dialog-link').href = url;
    const permalink = $('video-archive-permalink');
    if (permalink) permalink.href = `archive.html?q=${encodeURIComponent(id)}&type=${shorts ? 'shorts' : 'videos'}`;

    videoFrame.classList.toggle('vertical', shorts);
    const iframe = element('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    iframe.title = safeTitle(title);
    iframe.allow = 'autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    videoFrame.replaceChildren(iframe);
    videoDialog.showModal();
    modalState();
  }
  videoDialog?.addEventListener('close', () => videoFrame.replaceChildren());

  function makeVideoCard(video, shorts = false, featured = false) {
    const title = safeTitle(video.title);
    const card = element('button', shorts ? 'short-card' : 'video-card');
    card.type = 'button';
    card.dataset.videoId = video.id;
    card.dataset.videoTitle = title;
    card.dataset.shorts = String(shorts);
    card.setAttribute('aria-label', `Play ${title}${shorts ? ' (Short)' : ''}`);
    const cover = element('div', shorts ? 'short-cover' : 'video-cover');
    const img = element('img');
    const thumbnail = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
    img.src = featured ? `https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg` : thumbnail;
    img.alt = '';
    img.width = 480;
    img.height = 360;
    img.loading = 'lazy';
    img.decoding = 'async';
    let fallbackStep = 0;
    function fallbackThumbnail() {
      if (featured && fallbackStep === 0) { fallbackStep = 1; img.src = thumbnail; }
      else if (fallbackStep < 2) { fallbackStep = 2; img.src = 'assets/afterglow.webp'; }
    }
    img.addEventListener('error', fallbackThumbnail);
    img.addEventListener('load', () => {
      if (featured && img.src.includes('maxresdefault') && img.naturalWidth < 400) fallbackThumbnail();
    });
    cover.append(img);
    const play = element('span', shorts ? 'short-play' : 'video-play');
    play.setAttribute('aria-hidden', 'true');
    if (shorts) play.textContent = '▶︎';
    else play.append(element('span', '', '▶︎'));
    cover.append(play);
    const meta = element('div', shorts ? 'short-card-overlay' : 'video-meta');
    meta.append(element('span', 'small-label', shorts ? 'A MOMENT OF BLUE' : featured ? 'THE LATEST FILM · MRXUTHAR' : 'A FILM BY MRXUTHAR'), element('h3', '', title));
    if (shorts) cover.append(meta);
    card.append(cover);
    if (!shorts) card.append(meta);
    return card;
  }
  for (const id of ['video-grid', 'shorts-grid']) $(id)?.addEventListener('click', event => {
    const card = event.target.closest('[data-video-id]');
    if (card) openVideo(card.dataset.videoId, card.dataset.videoTitle, card.dataset.shorts === 'true');
  });

  // Search and progressive rendering keep hundreds of thumbnails out of the initial page.
  const catalog = { videos: [], shorts: [] };
  const limits = { videos: 12, shorts: 8 };
  const steps = { videos: 12, shorts: 8 };
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const archiveParams = new URLSearchParams(location.search);
  const requestedType = archiveParams.get('type');
  let activeType = requestedType === 'shorts' || requestedType === 'videos' ? requestedType : 'all';
  if (isArchive) $('archive-search').value = (archiveParams.get('q') || '').slice(0, 150);
  function saveArchiveView() {
    if (!isArchive) return;
    const url = new URL(location.href);
    const phrase = $('archive-search').value.trim().slice(0, 150);
    if (phrase) url.searchParams.set('q', phrase);
    else url.searchParams.delete('q');
    if (activeType === 'all') url.searchParams.delete('type');
    else url.searchParams.set('type', activeType);
    history.replaceState(history.state, '', url.href);
  }
  let search = '';
  let feedLoaded = false;
  const fold = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // Titles such as "Sea" repeat. An exact YouTube ID or link finds one moment.
  function queryId(value) {
    const raw = String(value).trim();
    if (safeId(raw)) return raw;
    try {
      const url = new URL(raw);
      const host = url.hostname.toLowerCase();
      if (!['http:', 'https:'].includes(url.protocol)) return null;
      let id = null;
      if (host === 'youtu.be') id = url.pathname.split('/')[1];
      else if (['www.youtube.com','youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host)) {
        const path = url.pathname.split('/');
        id = path[1] === 'watch' ? url.searchParams.get('v') : ['shorts','embed','live'].includes(path[1]) ? path[2] : null;
      }
      return safeId(id) ? id : null;
    } catch { return null; }
  }
  function matchesQuery(video) {
    if (!search) return true;
    const raw = $('archive-search').value.trim();
    const id = queryId(raw);
    if (id && video.id === id) return true;
    // Explicit links never fall back to a partial title match.
    if (id && /^https?:\/\//i.test(raw)) return false;
    return video.searchText.includes(search);
  }
  function updateFilterButtons() {
    for (const button of filterButtons) {
      const active = button.dataset.filter === activeType;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }
  function renderArchive(appendType) {
    if (!feedLoaded) return;
    const results = {
      videos: catalog.videos.filter(video => matchesQuery(video)),
      shorts: catalog.shorts.filter(video => matchesQuery(video))
    };
    let total = 0;
    for (const type of ['videos', 'shorts']) {
      const visible = activeType === 'all' || activeType === type;
      const section = document.querySelector(`[data-section-type="${type}"]`);
      const items = results[type];
      if (section) section.hidden = !visible || !items.length;
      if (visible) total += items.length;
      if (appendType && appendType !== type) continue;
      const grid = $(type === 'videos' ? 'video-grid' : 'shorts-grid');
      const existing = appendType ? grid.children.length : 0;
      const fragment = document.createDocumentFragment();
      for (const video of items.slice(existing, limits[type])) fragment.append(makeVideoCard(video, type === 'shorts'));
      if (appendType) grid.append(fragment);
      else grid.replaceChildren(fragment);
      const shown = Math.min(limits[type], items.length);
      $(`${type}-shown`).textContent = `${shown} of ${items.length}`;
      $(`more-${type}`).hidden = shown >= items.length;
    }
    updateFilterButtons();
    $('archive-no-results').hidden = total > 0;
    $('archive-count').textContent = search
      ? `${total} ${total === 1 ? 'moment' : 'moments'} found`
      : `${activeType === 'shorts' ? '' : `${catalog.videos.length} films`}${activeType === 'all' ? ' · ' : ''}${activeType === 'videos' ? '' : `${catalog.shorts.length} Shorts`}`;
    updateScroll();
  }
  for (const button of filterButtons) button.addEventListener('click', () => {
    activeType = button.dataset.filter;
    saveArchiveView();
    limits.videos = steps.videos;
    limits.shorts = steps.shorts;
    updateFilterButtons();
    if (feedLoaded) renderArchive();
    else document.querySelectorAll('[data-section-type]').forEach(section => {
      section.hidden = activeType !== 'all' && section.dataset.sectionType !== activeType;
    });
  });
  let searchTimer;
  $('archive-search')?.addEventListener('input', event => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      search = fold(event.target.value.trim());
      saveArchiveView();
      limits.videos = steps.videos;
      limits.shorts = steps.shorts;
      renderArchive();
    }, 140);
  });
  for (const type of ['videos', 'shorts']) $(`more-${type}`)?.addEventListener('click', () => {
    const grid = $(type === 'videos' ? 'video-grid' : 'shorts-grid');
    const before = grid.children.length;
    limits[type] += steps[type];
    renderArchive(type);
    // Keep keyboard focus near the newly revealed cards.
    grid.children[before]?.focus({ preventScroll: true });
  });
  $('reset-archive')?.addEventListener('click', () => {
    clearTimeout(searchTimer);
    search = '';
    $('archive-search').value = '';
    activeType = 'all';
    saveArchiveView();
    limits.videos = steps.videos;
    limits.shorts = steps.shorts;
    renderArchive();
    $('archive-search').focus();
  });
  $('surprise-archive')?.addEventListener('click', () => {
    const choices = (activeType === 'all' ? ['videos', 'shorts'] : [activeType])
      .flatMap(type => catalog[type].map(video => ({ type, id: video.id })));
    if (!choices.length) return;
    const available = choices.length > 1 ? choices.filter(item => item.id !== queryId($('archive-search').value)) : choices;
    const chosen = (available.length ? available : choices);
    const pick = chosen[Math.floor(Math.random() * chosen.length)];
    location.href = `archive.html?q=${encodeURIComponent(pick.id)}&type=${pick.type}`;
  });
  updateFilterButtons();
  if (isArchive) document.querySelectorAll('[data-section-type]').forEach(section => {
    section.hidden = activeType !== 'all' && section.dataset.sectionType !== activeType;
  });

  if ($('video-grid') || $('shorts-grid')) {
    fetch('content/videos.json', { cache: 'no-cache' })
      .then(response => { if (!response.ok) throw new Error('Feed unavailable'); return response.json(); })
      .then(data => {
        for (const type of ['videos', 'shorts']) {
          const seen = new Set();
          catalog[type] = (Array.isArray(data[type]) ? data[type] : []).filter(video => {
            if (!video || !safeId(video.id) || seen.has(video.id)) return false;
            seen.add(video.id); return true;
          }).map(video => ({ id: video.id, title: safeTitle(video.title), searchText: fold(safeTitle(video.title)) }));
        }
        feedLoaded = true;
        if (isArchive) {
          if ($('surprise-archive')) $('surprise-archive').hidden = !(catalog.videos.length || catalog.shorts.length);
          const date = new Date(data.updated_at);
          if (!Number.isNaN(date.getTime())) {
            const time = element('time');
            time.dateTime = date.toISOString();
            time.textContent = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Rome' }).format(date);
            $('archive-updated').replaceChildren(document.createTextNode('Catalog checked '), time);
          }
          // Respect any text entered while the feed was loading.
          search = fold($('archive-search').value.trim());
          renderArchive();
        } else {
          for (const [type, maximum] of [['videos', 3], ['shorts', 4]]) {
            const grid = $(type === 'videos' ? 'video-grid' : 'shorts-grid');
            if (grid && catalog[type].length) grid.replaceChildren(...catalog[type].slice(0, maximum).map((video, index) => makeVideoCard(video, type === 'shorts', type === 'videos' && index === 0)));
          }
          if ($('home-film-count')) $('home-film-count').textContent = `${catalog.videos.length} films · ${catalog.shorts.length} Shorts`;
          if ($('film-status')) $('film-status').textContent = 'THE LATEST MOMENTS FROM MRXUTHAR';
        }
        updateScroll();
      })
      .catch(() => {
        if ($('archive-count')) $('archive-count').textContent = 'The collection is taking a moment. You can still watch the films on YouTube below.';
      });
  }

  // A local, keyboard-accessible gallery; no extra image service is needed.
  const gallery = [...document.querySelectorAll('.gallery-open')];
  const galleryDialog = $('gallery-dialog');
  let galleryIndex = 0;
  function showGallery(index) {
    galleryIndex = (index + gallery.length) % gallery.length;
    const original = gallery[galleryIndex].querySelector('img');
    $('gallery-full').src = original.currentSrc || original.src;
    $('gallery-full').alt = original.alt;
    $('gallery-caption').textContent = gallery[galleryIndex].closest('figure').querySelector('figcaption > span').textContent;
    $('gallery-position').textContent = `${galleryIndex + 1} of ${gallery.length}`;
  }
  for (const button of gallery) button.addEventListener('click', () => {
    if (!galleryDialog || typeof galleryDialog.showModal !== 'function') return;
    showGallery(Number(button.dataset.gallery));
    galleryDialog.showModal();
    modalState();
  });
  $('gallery-previous')?.addEventListener('click', () => showGallery(galleryIndex - 1));
  $('gallery-next')?.addEventListener('click', () => showGallery(galleryIndex + 1));
  galleryDialog?.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); showGallery(galleryIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); showGallery(galleryIndex + 1); }
  });

  const readingToggle = $('reading-toggle');
  if (readingToggle) {
    function setReadingMode(enabled) {
      document.body.classList.toggle('reading-mode', enabled);
      readingToggle.setAttribute('aria-pressed', String(enabled));
      readingToggle.textContent = enabled ? 'Standard view' : 'Reading view';
      updateScroll();
    }
    readingToggle.hidden = false;
    try { setReadingMode(localStorage.getItem('sea-reading-view') === 'true'); } catch { /* Reading still works if browser storage is disabled. */ }
    readingToggle.addEventListener('click', () => {
      const enabled = readingToggle.getAttribute('aria-pressed') !== 'true';
      setReadingMode(enabled);
      try { localStorage.setItem('sea-reading-view', String(enabled)); } catch { /* No persistent storage is required. */ }
    });
  }
})();
