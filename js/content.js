/* eslint-disable no-unused-vars */
window.LandingCMS = (function () {
  'use strict';

  const STORAGE_KEY = 'landing-content-v1';

  const SERVICE_ICONS = {
    layers: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    chart: '<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  };

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value != null) el.textContent = value;
  }

  function setHTML(id, value) {
    const el = document.getElementById(id);
    if (el && value != null) el.innerHTML = value;
  }

  function getBuiltin() {
    const src = window.LANDING_BUILTIN_CONTENT;
    return src ? JSON.parse(JSON.stringify(src)) : null;
  }

  async function loadDefault() {
    try {
      const res = await fetch('content.json', { cache: 'no-store' });
      if (res.ok) return res.json();
    } catch (_) {
      /* file:// — берём встроенный контент */
    }
    const builtin = getBuiltin();
    if (builtin) return builtin;
    throw new Error('Не удалось загрузить контент');
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function loadContent() {
    const stored = loadFromStorage();
    if (stored) return stored;
    return loadDefault();
  }

  function saveContent(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('landing-content-updated', { detail: data }));
  }

  function clearStorage() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function buildMarquee(items) {
    const doubled = [...items, ...items];
    return doubled.map((item, i) => {
      const dot = i < doubled.length - 1 ? '<span class="marquee__dot">·</span>' : '';
      return `<span>${escapeHtml(item)}</span>${dot}`;
    }).join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderServices(services) {
    const grid = document.getElementById('servicesGrid');
    if (!grid || !services?.items) return;

    grid.innerHTML = services.items.map((item) => {
      const icon = SERVICE_ICONS[item.icon] || SERVICE_ICONS.layers;
      return `
        <article class="service-card reveal fx-card visible">
          <div class="service-card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">${icon}</svg>
          </div>
          <h3 class="service-card__title">${escapeHtml(item.title)}</h3>
          <p class="service-card__text">${escapeHtml(item.text)}</p>
        </article>`;
    }).join('');
  }

  function renderCases(cases) {
    const container = document.getElementById('casesContainer');
    if (!container || !cases?.length) return;

    container.innerHTML = cases.map((c, index) => `
      <div class="case__wrapper reveal fx-card visible" style="margin-bottom:${index < cases.length - 1 ? '24px' : '0'}">
        <span class="section__tag">// 03 — Кейс${cases.length > 1 ? ` ${index + 1}` : ''}</span>
        <div class="case__header">
          <span class="badge-1c badge-1c--lg">${escapeHtml(c.badge)}</span>
          <h2 class="case__title">${escapeHtml(c.title)}</h2>
          <p class="case__org">${escapeHtml(c.org)}</p>
        </div>
        <div class="case__body">
          <div class="case__block">
            <h3 class="case__label">Задача</h3>
            <p>${escapeHtml(c.task)}</p>
          </div>
          <div class="case__block">
            <h3 class="case__label">Что сделано</h3>
            <ul class="case__list">${(c.done || []).map((li) => `<li>${escapeHtml(li)}</li>`).join('')}</ul>
          </div>
          <div class="case__block case__block--result">
            <h3 class="case__label">Результат</h3>
            <p>${escapeHtml(c.result)}</p>
          </div>
        </div>
      </div>
    `).join('');
  }

  function renderStack(stack) {
    const container = document.getElementById('stackGroups');
    if (!container || !stack?.groups) return;

    container.innerHTML = stack.groups.map((g) => {
      const title = g.has1c
        ? `<span class="badge-1c badge-1c--sm">1С</span> ${escapeHtml(g.title)}`
        : escapeHtml(g.title);
      const tags = (g.tags || []).map((tag, i) => {
        const accent = i === g.accentIndex ? ' tag--accent' : '';
        return `<span class="tag${accent}">${escapeHtml(tag)}</span>`;
      }).join('');
      return `
        <div class="stack__group reveal visible">
          <h3 class="stack__group-title">${title}</h3>
          <div class="stack__tags">${tags}</div>
        </div>`;
    }).join('');
  }

  function renderStatsBar(stats) {
    const inner = document.getElementById('statsBarInner');
    if (!inner || !stats?.length) return;

    inner.innerHTML = stats.map((s, i) => {
      const divider = i < stats.length - 1 ? '<div class="stats-bar__divider"></div>' : '';
      return `
        <div class="stats-bar__item reveal visible">
          <span class="stats-bar__num">${escapeHtml(s.num)}</span>
          <span class="stats-bar__label">${escapeHtml(s.label)}</span>
        </div>${divider}`;
    }).join('');
  }

  function renderHeroStats(stats) {
    const wrap = document.getElementById('heroStats');
    if (!wrap || !stats?.length) return;
    wrap.innerHTML = stats.map((s) => `
      <div class="stat-mini">
        <span class="stat-mini__num">${escapeHtml(s.num)}</span>
        <span class="stat-mini__label">${escapeHtml(s.label)}</span>
      </div>
    `).join('');
  }

  function applyContent(data) {
    if (!data) return data;

    document.title = data.meta?.title || document.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && data.meta?.description) metaDesc.content = data.meta.description;

    const p = data.profile || {};
    document.querySelectorAll('.logo__monogram, .footer__logo .logo__monogram').forEach((el) => {
      el.textContent = p.monogram || 'КА';
    });
    setText('profileName', p.firstName);
    setText('profileLastName', p.lastName);
    setText('logoName', `${p.firstName} ${p.lastName}`);
    setText('logoRole', p.role);
    setText('footerBrandLine', p.footerLine);

    const h = data.hero || {};
    setText('heroMeta', h.meta);
    setText('heroBadgeText', h.badge);
    setText('heroRole', h.role);
    setText('heroSubtitle', h.subtitle);
    setText('heroNote', h.note);
    setText('diagramCaption', h.diagramCaption);

    const marquee = document.getElementById('marqueeTrack');
    if (marquee && h.marquee) marquee.innerHTML = buildMarquee(h.marquee);

    renderHeroStats(h.stats);

    const a = data.about || {};
    setText('aboutTag', a.tag);
    setText('aboutTitle', a.title);
    setText('aboutText', a.text);
    setText('aboutAccent', a.accent);

    const s = data.services || {};
    setText('servicesTag', s.tag);
    setText('servicesTitle', s.title);
    renderServices(s);

    renderCases(data.cases);

    const st = data.stack || {};
    setText('stackTag', st.tag);
    setText('stackTitle', st.title);
    renderStack(st);

    renderStatsBar(data.statsBar);

    const pr = data.pricing || {};
    setText('pricingTitle', pr.title);
    setText('pricingLine1', pr.line1);
    setText('pricingLine2', pr.line2);

    const ct = data.contact || {};
    setText('contactTag', ct.tag);
    setText('contactTitle', ct.title);
    setText('contactDesc', ct.desc);

    const fn = document.querySelector('.footer__logo-name');
    const fr = document.querySelector('.footer__logo-role');
    if (fn) fn.textContent = `${p.firstName || ''} ${p.lastName || ''}`.trim();
    if (fr) fr.textContent = p.role;

    const c = data.contacts || {};
    const portfolio = document.getElementById('contactPortfolio');
    const portfolioLabel = document.getElementById('contactPortfolioLabel');
    if (portfolio && c.portfolioUrl) portfolio.href = c.portfolioUrl;
    if (portfolioLabel) portfolioLabel.textContent = c.portfolioLabel || 'Портфолио';

    const footerPortfolio = document.getElementById('footerPortfolio');
    if (footerPortfolio && c.portfolioUrl) footerPortfolio.href = c.portfolioUrl;

    const f = data.footer || {};
    setText('footerDesc', f.desc);
    setText('footerBadgeLabel', f.badgeLabel);
    setText('footerCtaTitle', f.ctaTitle);
    setText('footerCtaText', f.ctaText);
    setText('footerCopyright', f.copyright);

    const footerStack = document.getElementById('footerStack');
    if (footerStack && f.stackLine) {
      footerStack.innerHTML = f.stackLine.map((item, i) => {
        const dot = i < f.stackLine.length - 1 ? '<span class="footer__stack-dot">·</span>' : '';
        return `<span>${escapeHtml(item)}</span>${dot}`;
      }).join('');
    }

    return data;
  }

  function getContacts(data) {
    return data?.contacts || {};
  }

  function downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'content.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  return {
    STORAGE_KEY,
    SERVICE_ICONS,
    getBuiltin,
    loadContent,
    loadDefault,
    loadFromStorage,
    saveContent,
    clearStorage,
    applyContent,
    getContacts,
    downloadJson,
    escapeHtml,
  };
})();
