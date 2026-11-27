
(function () {
  'use strict';

  /* 1) Sticky hlavička ---------------------------------------------------- */
  const header = document.querySelector('.site-header');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* 2) Mobilní menu -------------------------------------------------------- */
  const navToggle = document.querySelector('.nav-toggle');
  const mobileNav = document.querySelector('.mobile-nav');

  if (navToggle && mobileNav) {
    const closeMenu = () => {
      navToggle.setAttribute('aria-expanded', 'false');
      mobileNav.classList.remove('is-open');
      document.body.style.overflow = '';
    };
    const openMenu = () => {
      navToggle.setAttribute('aria-expanded', 'true');
      mobileNav.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    };

    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      isOpen ? closeMenu() : openMenu();
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* 3) Scroll-reveal animace ------------------------------------------------ */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* 4) Lightbox galerie realizací + mini-lightbox certifikátu ---------------- */
  const createLightbox = (lightbox) => {
    const img = lightbox.querySelector('.lightbox-img');
    const caption = lightbox.querySelector('.lightbox-caption');
    const closeBtn = lightbox.querySelector('.lightbox-close');
    const prevBtn = lightbox.querySelector('.lightbox-nav--prev');
    const nextBtn = lightbox.querySelector('.lightbox-nav--next');
    let photos = [];
    let currentIndex = 0;

    const showPhoto = (index) => {
      if (index < 0 || index >= photos.length) return;
      currentIndex = index;
      const photo = photos[currentIndex];
      img.src = photo.src;
      img.alt = photo.alt || '';
      caption.textContent = photo.caption || '';
      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === photos.length - 1;
    };

    const open = (newPhotos, startIndex) => {
      photos = newPhotos;
      showPhoto(startIndex || 0);
      lightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    };

    const close = () => {
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
    };

    closeBtn?.addEventListener('click', close);
    prevBtn?.addEventListener('click', () => showPhoto(currentIndex - 1));
    nextBtn?.addEventListener('click', () => showPhoto(currentIndex + 1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) close();
    });

    window.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') showPhoto(currentIndex - 1);
      if (e.key === 'ArrowRight') showPhoto(currentIndex + 1);
    });

    return { open };
  };

  const showcaseLightboxEl = document.querySelector('#showcase-lightbox');
  const galleryPhotos = Array.from(document.querySelectorAll('.showcase-photo > img'));

  if (showcaseLightboxEl && galleryPhotos.length) {
    const showcaseLightbox = createLightbox(showcaseLightboxEl);
    const photos = galleryPhotos.map((photo) => ({
      src: photo.currentSrc || photo.src,
      alt: photo.alt,
      caption: photo.dataset.caption || '',
    }));

    galleryPhotos.forEach((photoImg, index) => {
      photoImg.addEventListener('click', () => showcaseLightbox.open(photos, index));
    });
  }

  const certLightboxEl = document.querySelector('#cert-lightbox');
  const certTrigger = document.querySelector('.cert-gallery-trigger');

  if (certLightboxEl && certTrigger) {
    const certLightbox = createLightbox(certLightboxEl);
    const certPhotos = JSON.parse(certTrigger.dataset.photos);

    certTrigger.addEventListener('click', () => certLightbox.open(certPhotos, 0));
  }

  /* 5) Odeslání formuláře + honeypot antispam -------------------------------- */
  const validateGroup = (group) => {
    const err = group.querySelector('.form-error-msg');
    if (!err) return true;
    let ok;
    if (group.hasAttribute('data-required-group')) {
      ok = !!group.querySelector('input:checked');
    } else {
      const field = group.querySelector('input, textarea');
      ok = field.value.trim() !== '' && (field.type !== 'email' || /\S+@\S+\.\S+/.test(field.value));
      if (ok && field.hasAttribute('data-no-links')) {
        err.dataset.defaultText = err.dataset.defaultText || err.textContent;
        const text = field.value.replace(/\S+@\S+/g, ' ');
        const hasLink = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|cz|sk|eu|li|io|ru|info|biz|xyz|top|shop|site|online|co|de|pl|ly|me|cc|club|app)\b)/i.test(text);
        if (hasLink) { ok = false; err.textContent = field.dataset.linkMsg; }
        else err.textContent = err.dataset.defaultText;
      }
      field.setAttribute('aria-invalid', String(!ok));
    }
    group.classList.toggle('has-error', !ok);
    err.classList.toggle('visible', !ok);
    return ok;
  };

  const formEndpoint = 'https://' + ['formspree', 'io'].join('.') + '/f/' + ['mdek', 'kldj'].join('');

  const forms = document.querySelectorAll('form[data-honeypot]');
  forms.forEach((form) => {
    const alertBox = form.querySelector('.form-alert-box');

    form.addEventListener('input', (e) => {
      const group = e.target.closest('.form-group');
      if (!group || !group.classList.contains('has-error')) return;
      validateGroup(group);
      if (alertBox && !form.querySelector('.has-error')) alertBox.textContent = '';
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const honeypot = form.querySelector('input[name="_gotcha"]');
      if (honeypot && honeypot.value !== '') return;

      const invalid = Array.from(form.querySelectorAll('.form-group')).filter((g) => !validateGroup(g));
      if (invalid.length) {
        if (alertBox) alertBox.textContent = form.dataset.msgIncomplete || '';
        const first = invalid[0];
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const target = first.querySelector('input, textarea');
        if (target) target.focus({ preventScroll: true });
        return;
      }
      if (alertBox) alertBox.textContent = '';

      form.action = formEndpoint;
      const thanksUrl = form.dataset.thanks;
      if (!thanksUrl || !window.fetch) {
        form.submit();
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      })
        .then((res) => {
          if (res.ok) {
            try { sessionStorage.setItem('formReturn', location.pathname + location.search + '#poptavka'); } catch (e) {}
            window.location.href = thanksUrl;
          } else {
            console.warn('Formspree odmítl odeslání přes fetch, HTTP', res.status);
            form.submit();
          }
        })
        .catch((err) => {
          console.warn('Odeslání přes fetch selhalo', err);
          form.submit();
        });
    });
  });

  /* 6) Carousel recenzí (O nás) ---------------------------------------------- */
  const reviewTrack = document.querySelector('.review-track');
  if (reviewTrack) {
    const prevBtn = document.querySelector('.review-carousel-nav--prev');
    const nextBtn = document.querySelector('.review-carousel-nav--next');

    const updateNavState = () => {
      const maxScroll = reviewTrack.scrollWidth - reviewTrack.clientWidth;
      if (prevBtn) prevBtn.disabled = reviewTrack.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = reviewTrack.scrollLeft >= maxScroll - 4;
    };

    const scrollByCard = (direction) => {
      const card = reviewTrack.querySelector('.review-card');
      if (!card) return;
      const gap = parseFloat(getComputedStyle(reviewTrack).gap) || 0;
      reviewTrack.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: 'smooth' });
    };

    prevBtn?.addEventListener('click', () => scrollByCard(-1));
    nextBtn?.addEventListener('click', () => scrollByCard(1));
    reviewTrack.addEventListener('scroll', updateNavState, { passive: true });
    window.addEventListener('resize', updateNavState);
    updateNavState();

    const isEn = (document.documentElement.lang || '').toLowerCase().startsWith('en');
    const labels = isEn ? ['Read more', 'Read less'] : ['Číst více', 'Číst méně'];
    const clampChars = parseInt(reviewTrack.dataset.clampChars, 10) || 300;
    const reviewTexts = [...reviewTrack.querySelectorAll('.review-text')];

    const lineCount = (el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    };

    reviewTexts.forEach((text) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'review-more';
      const label = document.createElement('span');
      label.textContent = labels[0];
      btn.append(label);
      btn.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#icon-arrow-right"></use></svg>');
      btn.setAttribute('aria-expanded', 'false');
      btn.hidden = true;
      btn.addEventListener('click', () => {
        const expanded = text.classList.toggle('is-expanded');
        label.textContent = labels[expanded ? 1 : 0];
        btn.setAttribute('aria-expanded', String(expanded));
      });
      text.after(btn);
    });

    const layoutReviews = () => {
      reviewTrack.classList.remove('is-clamp-ready');
      reviewTrack.style.removeProperty('--review-card-h');
      reviewTexts.forEach((t) => t.classList.remove('is-clamped'));

      const lines = reviewTexts.map(lineCount);
      const maxLines = Math.max(1, ...lines.filter((_, i) => reviewTexts[i].textContent.trim().length <= clampChars));

      const btnProbe = reviewTexts[0].nextElementSibling;
      btnProbe.hidden = false;
      const lineH = parseFloat(getComputedStyle(reviewTexts[0]).lineHeight) || 24;
      const gap = parseFloat(getComputedStyle(reviewTexts[0].parentElement).rowGap) || 0;
      const btnLines = Math.ceil((btnProbe.getBoundingClientRect().height + gap) / lineH);
      btnProbe.hidden = true;
      reviewTrack.style.setProperty('--review-lines', Math.max(2, maxLines - btnLines));

      reviewTexts.forEach((t, i) => {
        const tooLong = lines[i] > maxLines;
        t.classList.toggle('is-clamped', tooLong);
        t.nextElementSibling.hidden = !tooLong;
      });

      const expanded = reviewTexts.filter((t) => t.classList.contains('is-expanded'));
      expanded.forEach((t) => t.classList.remove('is-expanded'));
      reviewTrack.classList.add('is-clamp-ready');
      const cardH = Math.max(...[...reviewTrack.querySelectorAll('.review-card')].map((c) => c.getBoundingClientRect().height));
      expanded.forEach((t) => t.classList.add('is-expanded'));
      reviewTrack.style.setProperty('--review-card-h', `${Math.ceil(cardH)}px`);
    };

    let lastWidth = 0;
    const relayout = () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      layoutReviews();
    };
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayout, 150);
    });
    relayout();
    document.fonts?.ready.then(() => { lastWidth = 0; relayout(); });
  }

  /* 7) Cookie lišta + Google Analytics (jen se souhlasem) ------------------- */
  const GA_ID = 'G-Y9W030JCPM';
  const CONSENT_KEY = 'cookieConsent';
  const CONSENT_DAYS = 365;
  const isEnPage = document.documentElement.lang === 'en';
  const consentText = isEnPage
    ? {
        title: 'We use cookies',
        close: 'Close and decide later',
        text: 'Cookies help us make sure the website works properly. With your consent, we also use them to measure traffic through Google Analytics. You can change your preferences at any time in Cookie settings in the website footer. For more information, see our <a href="/en/cookie-policy">Cookie policy</a>.',
        accept: 'Allow cookies',
        reject: 'Reject',
      }
    : {
        title: 'Používáme cookies',
        close: 'Zavřít a rozhodnout později',
        text: 'Soubory cookies nám pomáhají zajistit správné fungování webu. S&nbsp;vaším souhlasem je využíváme také k&nbsp;měření návštěvnosti prostřednictvím služby Google Analytics. Své preference můžete kdykoli změnit v&nbsp;Nastavení cookies v&nbsp;patičce webu. Více informací najdete v&nbsp;<a href="/zasady-cookies">Zásadách cookies</a>.',
        accept: 'Povolit cookies',
        reject: 'Odmítnout',
      };

  const readConsent = () => {
    try {
      const data = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
      if (!data || (data.v !== 'granted' && data.v !== 'denied')) return null;
      if (Date.now() - data.t > CONSENT_DAYS * 864e5) return null;
      return data.v;
    } catch (e) { return null; }
  };

  const saveConsent = (value) => {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: value, t: Date.now() })); } catch (e) {}
  };

  const isLiveHost = /(^|\.)raskaengineering\.cz$/.test(location.hostname);

  const loadAnalytics = () => {
    if (!isLiveHost || window.gaLoaded) return;
    window.gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { allow_google_signals: false });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(tag);
  };

  const removeAnalyticsCookies = () => {
    const host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach((c) => {
      const name = c.split('=')[0].trim();
      if (!/^_ga/.test(name)) return;
      [host, '.' + host, ''].forEach((domain) => {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (domain ? '; domain=' + domain : '');
      });
    });
  };

  const DISMISS_KEY = 'cookieBarDismissed';
  const isDismissed = () => {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch (e) { return false; }
  };

  let cookieBar = null;
  const closeCookieBar = () => {
    if (!cookieBar) return;
    cookieBar.remove();
    cookieBar = null;
  };

  const openCookieBar = () => {
    if (cookieBar) return;
    cookieBar = document.createElement('div');
    cookieBar.className = 'cookie-bar';
    cookieBar.setAttribute('role', 'region');
    cookieBar.setAttribute('aria-labelledby', 'cookie-bar-title');
    cookieBar.innerHTML =
      '<button type="button" class="cookie-bar-close" data-consent-close aria-label="' + consentText.close + '">' +
      '<svg aria-hidden="true"><use href="#icon-close"></use></svg></button>' +
      '<div class="cookie-bar-body">' +
      '<p class="cookie-bar-title" id="cookie-bar-title">' + consentText.title + '</p>' +
      '<p class="cookie-bar-text">' + consentText.text + '</p>' +
      '</div>' +
      '<div class="cookie-bar-actions">' +
      '<button type="button" class="btn btn-outline-dark" data-consent="denied">' + consentText.reject + '</button>' +
      '<button type="button" class="btn btn-outline-dark" data-consent="granted">' + consentText.accept + '</button>' +
      '</div>';
    cookieBar.addEventListener('click', (e) => {
      if (e.target.closest('[data-consent-close]')) {
        try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (err) {}
        closeCookieBar();
        return;
      }
      const btn = e.target.closest('[data-consent]');
      if (!btn) return;
      const value = btn.dataset.consent;
      const previous = readConsent();
      saveConsent(value);
      closeCookieBar();
      if (value === 'granted') {
        loadAnalytics();
      } else {
        removeAnalyticsCookies();
        if (previous === 'granted' && window.gaLoaded) location.reload();
      }
    });
    document.body.appendChild(cookieBar);
  };

  const consent = readConsent();
  if (consent === 'granted') loadAnalytics();
  else if (consent === null && !isDismissed()) openCookieBar();

  document.querySelectorAll('[data-cookie-settings]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openCookieBar();
      const first = cookieBar && cookieBar.querySelector('button');
      if (first) first.focus();
    });
  });

  const returnBtn = document.querySelector('[data-return]');
  if (returnBtn) {
    let back = null;
    try { back = sessionStorage.getItem('formReturn'); } catch (e) {}
    if (back && /^\/(?!\/)/.test(back)) {
      returnBtn.setAttribute('href', back);
    }
  }
})();
