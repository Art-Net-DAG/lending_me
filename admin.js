(function () {
  'use strict';

  const CMS = window.LandingCMS;
  const AUTH_KEY = 'landing-admin-auth';
  const ADMIN_PIN = 'admin2026';
  const SERVICE_ICONS = ['layers', 'link', 'zap', 'chart', 'shield', 'monitor'];

  const PANEL_TITLES = {
    main: 'Основное',
    cases: 'Кейсы',
    services: 'Услуги',
    stack: 'Стек',
    contacts: 'Контакты',
  };

  let data = null;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => [...document.querySelectorAll(sel)];

  function toast(msg, type = 'success') {
    const el = $('#toast');
    el.textContent = msg;
    el.className = `toast visible toast--${type}`;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('visible'), 2800);
  }

  function val(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function setVal(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value ?? '';
  }

  /* ---- Текстовые форматы ---- */

  function parseStatLines(text) {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const sep = line.includes('—') ? '—' : '|';
        const [num, ...rest] = line.split(sep);
        return { num: (num || '').trim(), label: rest.join(sep).trim() };
      })
      .filter((s) => s.num && s.label);
  }

  function statLinesToText(stats) {
    return (stats || []).map((s) => `${s.num} — ${s.label}`).join('\n');
  }

  function linesToArray(text) {
    return text.split('\n').map((s) => s.trim()).filter(Boolean);
  }

  function emptyCase() {
    return {
      id: `case-${Date.now()}`,
      badge: '1С',
      title: '',
      org: '',
      task: '',
      done: [],
      result: '',
    };
  }

  function collectCasesFromDOM() {
    return $$('#casesList .case-card').map((card, i) => {
      const get = (f) => card.querySelector(`[data-f="${f}"]`)?.value.trim() || '';
      const doneRaw = card.querySelector('[data-f="done"]')?.value || '';
      return {
        id: card.dataset.id || `case-${i}`,
        badge: get('badge'),
        title: get('title'),
        org: get('org'),
        task: get('task'),
        done: doneRaw
          .split('\n')
          .map((l) => l.replace(/^[-•]\s*/, '').trim())
          .filter(Boolean),
        result: get('result'),
      };
    });
  }

  function buildCaseCard(c, index) {
    const card = document.createElement('div');
    card.className = 'case-card card';
    card.dataset.id = c.id || `case-${index}`;

    const doneText = (c.done || []).map((d) => d.replace(/^-\s*/, '')).join('\n');

    card.innerHTML = `
      <div class="card__head">
        <span class="card__title">Кейс ${index + 1}${c.title ? `: ${escapeHtml(c.title)}` : ''}</span>
        <button type="button" class="btn btn--ghost btn--icon btn--danger" data-action="remove">Удалить</button>
      </div>
      <div class="case-card__grid">
        <label class="field">
          <span class="field__label">Бейдж 1С</span>
          <input class="field__input" data-f="badge" value="${escapeAttr(c.badge)}">
        </label>
        <label class="field">
          <span class="field__label">Название проекта</span>
          <input class="field__input" data-f="title" value="${escapeAttr(c.title)}">
        </label>
        <label class="field case-card__full">
          <span class="field__label">Организация / заказчик</span>
          <input class="field__input" data-f="org" value="${escapeAttr(c.org)}">
        </label>
        <label class="field case-card__full">
          <span class="field__label">Задача</span>
          <textarea class="field__textarea" data-f="task" rows="4">${escapeAttr(c.task)}</textarea>
        </label>
        <label class="field case-card__full">
          <span class="field__label">Что сделано</span>
          <textarea class="field__textarea" data-f="done" rows="4" placeholder="Каждый пункт — с новой строки">${escapeAttr(doneText)}</textarea>
        </label>
        <label class="field case-card__full">
          <span class="field__label">Результат</span>
          <textarea class="field__textarea" data-f="result" rows="3">${escapeAttr(c.result)}</textarea>
        </label>
      </div>`;

    card.querySelector('[data-action="remove"]').addEventListener('click', () => {
      if ($$('#casesList .case-card').length <= 1) {
        toast('Нужен хотя бы один кейс', 'error');
        return;
      }
      if (!confirm('Удалить этот кейс?')) return;
      data.cases = collectCasesFromDOM().filter((_, i) => i !== index);
      renderCasesList();
    });

    return card;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeAttr(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  function renderCasesList() {
    const list = $('#casesList');
    if (!list) return;
    list.innerHTML = '';
    const cases = data.cases?.length ? data.cases : [emptyCase()];
    data.cases = cases;
    cases.forEach((c, i) => list.appendChild(buildCaseCard(c, i)));
  }

  function servicesToText(items) {
    return (items || [])
      .map((s) => `### ${s.title}\n${s.text}`)
      .join('\n\n');
  }

  function textToServices(text) {
    const blocks = text.split(/^### /m).filter(Boolean);
    return blocks.map((block, i) => {
      const nl = block.indexOf('\n');
      const title = nl === -1 ? block.trim() : block.slice(0, nl).trim();
      const body = nl === -1 ? '' : block.slice(nl + 1).trim();
      return {
        icon: SERVICE_ICONS[i % SERVICE_ICONS.length],
        title,
        text: body,
      };
    }).filter((s) => s.title);
  }

  function stackToText(groups) {
    return (groups || [])
      .map((g) => {
        const name = g.has1c ? `${g.title} [1С]` : g.title;
        return `${name}\n${(g.tags || []).join(', ')}`;
      })
      .join('\n\n');
  }

  function textToStack(text) {
    return text
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean)
      .map((block) => {
        const lines = block.split('\n');
        let title = lines[0].trim();
        const has1c = /\[1С\]\s*$/i.test(title);
        title = title.replace(/\s*\[1С\]\s*$/i, '').trim();
        const tags = (lines.slice(1).join(' ') || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        return { title, has1c, tags, accentIndex: -1 };
      });
  }

  function formatPhoneDisplay(phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('7')) {
      return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9)}`;
    }
    return phone;
  }

  function phoneHref(phone) {
    const digits = phone.replace(/\D/g, '');
    return digits ? `+${digits.startsWith('7') ? digits : digits}` : phone;
  }

  /* ---- Заполнение формы ---- */

  function fillForm() {
    const p = data.profile || {};
    const h = data.hero || {};
    const a = data.about || {};
    const pr = data.pricing || {};
    const f = data.footer || {};
    const c = data.contacts || {};
    const ct = data.contact || {};
    const s = data.services || {};
    const st = data.stack || {};

    setVal('profileFirst', p.firstName);
    setVal('profileLast', p.lastName);
    setVal('profileRole', p.role);

    setVal('heroMeta', h.meta);
    setVal('heroBadge', h.badge);
    setVal('heroRole', h.role);
    setVal('heroSubtitle', h.subtitle);
    setVal('heroNote', h.note);
    setVal('heroMarquee', (h.marquee || []).join('\n'));
    setVal('heroStats', statLinesToText(h.stats));

    setVal('aboutTitle', a.title);
    setVal('aboutText', a.text);
    setVal('aboutAccent', a.accent);
    setVal('statsBar', statLinesToText(data.statsBar));

    setVal('pricingTitle', pr.title);
    setVal('pricingText', [pr.line1, pr.line2].filter(Boolean).join('\n\n'));
    setVal('footerDesc', f.desc);
    setVal('footerCopyright', f.copyright);

    renderCasesList();

    setVal('servicesTitle', s.title);
    setVal('servicesEditor', servicesToText(s.items));

    setVal('stackTitle', st.title);
    setVal('stackEditor', stackToText(st.groups));

    setVal('contactTg', c.telegram);
    setVal('contactEmail', c.email);
    setVal('contactPhone', c.phoneDisplay || c.phone);
    setVal('contactPortfolio', c.portfolioUrl);
    setVal('contactTitle', ct.title);
    setVal('contactDesc', ct.desc);
  }

  function collectForm() {
    const phone = val('contactPhone');
    const pricingParts = val('pricingText').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

    data.profile = {
      ...data.profile,
      firstName: val('profileFirst'),
      lastName: val('profileLast'),
      role: val('profileRole'),
      monogram: (data.profile?.monogram) || 'КА',
      footerLine: `${val('profileFirst')} ${val('profileLast')} · ${val('profileRole')}`,
    };

    data.meta = {
      ...data.meta,
      title: `${val('profileFirst')} ${val('profileLast')} | ${val('profileRole')}`,
      description: data.meta?.description || '',
    };

    data.hero = {
      ...data.hero,
      meta: val('heroMeta'),
      badge: val('heroBadge'),
      role: val('heroRole'),
      subtitle: val('heroSubtitle'),
      note: val('heroNote'),
      marquee: linesToArray(val('heroMarquee')),
      stats: parseStatLines(val('heroStats')),
      diagramCaption: data.hero?.diagramCaption || 'Цифровизация · Автоматизация · Интеграция',
    };

    data.about = {
      ...data.about,
      tag: data.about?.tag || '// 01 — Обо мне',
      title: val('aboutTitle'),
      text: val('aboutText'),
      accent: val('aboutAccent'),
    };
    data.statsBar = parseStatLines(val('statsBar'));

    data.pricing = {
      title: val('pricingTitle'),
      line1: pricingParts[0] || '',
      line2: pricingParts[1] || '',
    };

    data.footer = {
      ...data.footer,
      desc: val('footerDesc'),
      copyright: val('footerCopyright'),
      badgeLabel: data.footer?.badgeLabel || '',
      ctaTitle: data.footer?.ctaTitle || 'Сотрудничество',
      ctaText: data.footer?.ctaText || '',
      stackLine: data.footer?.stackLine || data.hero?.marquee?.slice(0, 5) || [],
    };

    data.cases = collectCasesFromDOM();

    data.services = {
      tag: data.services?.tag || '// 02 — Компетенции',
      title: val('servicesTitle'),
      items: textToServices(val('servicesEditor')),
    };

    data.stack = {
      tag: data.stack?.tag || '// 04 — Технологии',
      title: val('stackTitle'),
      groups: textToStack(val('stackEditor')),
    };

    data.contacts = {
      telegram: val('contactTg'),
      email: val('contactEmail'),
      phone: phoneHref(phone),
      phoneDisplay: formatPhoneDisplay(phone),
      portfolioUrl: val('contactPortfolio'),
      portfolioLabel: data.contacts?.portfolioLabel || 'Портфолио uc1.1c.ru',
    };

    data.contact = {
      tag: data.contact?.tag || '// 05 — Связаться',
      title: val('contactTitle'),
      desc: val('contactDesc'),
    };
  }

  async function loadData() {
    try {
      data = await CMS.loadContent();
    } catch {
      data = CMS.getBuiltin();
    }
    if (!data?.profile?.firstName) {
      data = CMS.getBuiltin() || data;
    }
    fillForm();
  }

  function save() {
    collectForm();
    CMS.saveContent(data);
    toast('Сохранено! Обновите вкладку с сайтом.');
  }

  async function reset() {
    if (!confirm('Убрать все ваши правки и вернуть исходный текст?')) return;
    CMS.clearStorage();
    await loadData();
    toast('Вернули исходные тексты');
  }

  function bindNav() {
    $$('.admin__nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        collectForm();
        const panel = btn.dataset.panel;
        $$('.admin__nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
        $$('.panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === panel));
        $('#panelTitle').textContent = PANEL_TITLES[panel] || panel;
      });
    });
  }

  function init() {
    $('#loginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if ($('#loginPin').value.trim() === ADMIN_PIN) {
        sessionStorage.setItem(AUTH_KEY, '1');
        $('#loginScreen').classList.add('hidden');
        $('#adminApp').classList.remove('hidden');
        loadData();
      } else {
        toast('Неверный PIN', 'error');
      }
    });

    $('#btnLogout').addEventListener('click', () => {
      $('#adminApp').classList.add('hidden');
      $('#loginScreen').classList.remove('hidden');
      sessionStorage.removeItem(AUTH_KEY);
    });

    $('#btnSave').addEventListener('click', (e) => {
      e.preventDefault();
      save();
    });

    $('#btnReset').addEventListener('click', reset);

    $('#btnAddCase').addEventListener('click', () => {
      data.cases = collectCasesFromDOM();
      data.cases.push(emptyCase());
      renderCasesList();
      const cards = $$('#casesList .case-card');
      cards[cards.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    bindNav();

    if (sessionStorage.getItem(AUTH_KEY) === '1') {
      $('#loginScreen').classList.add('hidden');
      $('#adminApp').classList.remove('hidden');
      loadData();
    }
  }

  init();
})();
