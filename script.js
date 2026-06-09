(async function () {
  'use strict';

  const CMS = window.LandingCMS;
  let contentData = null;

  try {
    contentData = await CMS.loadContent();
    CMS.applyContent(contentData);
  } catch (err) {
    console.warn('Контент не загружен. Откройте admin.html или запустите локальный сервер.', err);
  }

  const contacts = CMS.getContacts(contentData) || {
    telegram: 'Art_Net_05',
    email: 'Тi@artnet-arturovich.ru',
    phone: '+79886406451',
    phoneDisplay: '+7 988 640-64-51',
  };

  const THEME_KEY = 'landing-theme';

  function telegramUrl(text) {
    const base = `https://t.me/${contacts.telegram}`;
    return text ? `${base}?text=${encodeURIComponent(text)}` : base;
  }

  function initContacts() {
    const tgLabel = document.getElementById('contactTelegramLabel');
    if (tgLabel) tgLabel.textContent = `@${contacts.telegram}`;

    [
      document.getElementById('heroTelegram'),
      document.getElementById('contactTelegram'),
    ].forEach((el) => {
      if (el) el.href = telegramUrl();
    });

    const emailLink = document.getElementById('contactEmail');
    if (emailLink) {
      emailLink.href = `mailto:${contacts.email}`;
      const val = document.getElementById('contactEmailLabel');
      if (val) val.textContent = contacts.email;
    }

    const phoneLink = document.getElementById('contactPhone');
    if (phoneLink) {
      phoneLink.href = `tel:${contacts.phone}`;
      const val = document.getElementById('contactPhoneLabel');
      if (val) val.textContent = contacts.phoneDisplay;
    }

    const footerTg = document.getElementById('footerTelegram');
    const footerTgLabel = document.getElementById('footerTelegramLabel');
    if (footerTg) footerTg.href = telegramUrl();
    if (footerTgLabel) footerTgLabel.textContent = `@${contacts.telegram}`;

    const footerEmail = document.getElementById('footerEmail');
    const footerEmailLabel = document.getElementById('footerEmailLabel');
    if (footerEmail) footerEmail.href = `mailto:${contacts.email}`;
    if (footerEmailLabel) footerEmailLabel.textContent = contacts.email;

    const footerPhone = document.getElementById('footerPhone');
    const footerPhoneLabel = document.getElementById('footerPhoneLabel');
    if (footerPhone) footerPhone.href = `tel:${contacts.phone}`;
    if (footerPhoneLabel) footerPhoneLabel.textContent = contacts.phoneDisplay;
  }

  initContacts();

  window.addEventListener('landing-content-updated', (e) => {
    contentData = e.detail;
    CMS.applyContent(contentData);
    Object.assign(contacts, CMS.getContacts(contentData));
    initContacts();
  });

  /* ---- Theme ---- */
  const html = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');

  function getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    html.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      applyTheme(saved);
    } else {
      applyTheme(getSystemTheme());
    }
  }

  themeToggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
    if (!localStorage.getItem(THEME_KEY)) {
      applyTheme(e.matches ? 'light' : 'dark');
    }
  });

  initTheme();

  /* ---- Mobile nav ---- */
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  const navOverlay = document.getElementById('navOverlay');

  function closeNav() {
    burger.classList.remove('active');
    nav.classList.remove('open');
    navOverlay.classList.remove('open');
    document.body.classList.remove('nav-open');
    burger.setAttribute('aria-expanded', 'false');
  }

  function openNav() {
    burger.classList.add('active');
    nav.classList.add('open');
    navOverlay.classList.add('open');
    document.body.classList.add('nav-open');
    burger.setAttribute('aria-expanded', 'true');
  }

  burger.addEventListener('click', () => {
    if (nav.classList.contains('open')) closeNav();
    else openNav();
  });

  navOverlay.addEventListener('click', closeNav);

  nav.querySelectorAll('.nav__link, .nav__cta-mobile').forEach((link) => {
    link.addEventListener('click', closeNav);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) closeNav();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900 && nav.classList.contains('open')) closeNav();
  }, { passive: true });

  /* ---- Header scroll ---- */
  const header = document.getElementById('header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });

  /* ---- Cursor glow ---- */
  const cursorGlow = document.getElementById('cursorGlow');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (cursorGlow && !prefersReduced && window.matchMedia('(hover: hover)').matches) {
    document.body.classList.add('fx-ready');
    let glowX = 0;
    let glowY = 0;
    let targetX = 0;
    let targetY = 0;

    document.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    }, { passive: true });

    (function animateGlow() {
      glowX += (targetX - glowX) * 0.12;
      glowY += (targetY - glowY) * 0.12;
      cursorGlow.style.left = `${glowX}px`;
      cursorGlow.style.top = `${glowY}px`;
      requestAnimationFrame(animateGlow);
    })();
  }

  /* ---- Hero parallax ---- */
  const heroVisual = document.getElementById('heroVisual');
  const heroGlows = document.querySelectorAll('.hero__glow');
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!prefersReduced && isFinePointer && heroVisual && window.innerWidth > 900) {
    document.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      heroVisual.style.transform = `translate(${x * 6}px, ${y * 5}px)`;
      heroGlows.forEach((glow, i) => {
        const factor = i === 0 ? 18 : 14;
        glow.style.transform = `translate(${x * factor}px, ${y * factor}px)`;
      });
    }, { passive: true });
  }

  /* ---- Card tilt ---- */
  if (!prefersReduced && isFinePointer && window.innerWidth > 900) {
    document.querySelectorAll('.fx-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(800px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ---- Scroll reveal ---- */
  const revealElements = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const parent = entry.target.parentElement;
          if (parent && parent.classList.contains('services__grid')) {
            const siblings = [...parent.querySelectorAll('.reveal')];
            const index = siblings.indexOf(entry.target);
            entry.target.style.setProperty('--reveal-delay', `${index * 0.08}s`);
          }
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );
  revealElements.forEach((el) => revealObserver.observe(el));

  /* ---- Scroll spy ---- */
  const sections = document.querySelectorAll('[data-section]');
  const navLinks = document.querySelectorAll('.nav__link[data-section]');
  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.dataset.section;
          navLinks.forEach((link) => {
            link.classList.toggle('nav__link--active', link.dataset.section === id);
          });
        }
      });
    },
    { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
  );
  sections.forEach((section) => spyObserver.observe(section));

  /* ---- Contact form ---- */
  const contactForm = document.getElementById('contactForm');
  const formSuccess = document.getElementById('formSuccess');

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const contact = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();

    const text = [
      '📋 Новая заявка с лендинга',
      '',
      `Имя: ${name}`,
      `Контакт: ${contact}`,
      '',
      `Задача: ${message}`,
    ].join('\n');

    window.open(telegramUrl(text), '_blank');
    formSuccess.classList.add('visible');
    contactForm.reset();
    setTimeout(() => formSuccess.classList.remove('visible'), 8000);
  });

  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    });
  });
})();
