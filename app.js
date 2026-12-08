(() => {
  'use strict';
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('nav-menu');
  const label = toggle && toggle.querySelector('.nav__toggle-label');

  const setMenu = (open) => {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    if (label) label.textContent = open ? 'Schließen' : 'Menü';
  };

  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', (e) => {
      if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.nav')) setMenu(false);
    });
  }
  const links = [...document.querySelectorAll('.nav__links a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }
  const out = document.getElementById('price-out');
  const cta = document.getElementById('price-cta');
  const msg = document.getElementById('f-nachricht');
  let chosenDays = '1 Tag';

  document.querySelectorAll('input[name="dauer"]').forEach((input) => {
    input.addEventListener('change', () => {
      if (!input.checked || !out) return;
      chosenDays = input.nextElementSibling.textContent.trim();
      out.textContent = input.dataset.price;
      out.classList.remove('is-swapping');
      void out.offsetWidth;
      out.classList.add('is-swapping');
      if (cta) cta.textContent = 'Für ' + chosenDays + ' anfragen';
    });
  });

  if (cta && msg) {
    cta.addEventListener('click', () => {
      if (!msg.value.trim()) msg.value = 'Wir möchten die Esel für ' + chosenDays + ' ausleihen. Wunschtermin: ';
    });
  }
  const calFrame = document.getElementById('kalender-frame');
  const calLoad = document.getElementById('kalender-load');
  if (calFrame && calLoad) {
    calLoad.addEventListener('click', () => {
      const mode = matchMedia('(max-width: 40rem)').matches ? 'AGENDA' : 'MONTH';
      const iframe = document.createElement('iframe');
      iframe.src = calFrame.dataset.src + '&mode=' + mode;
      iframe.title = 'Belegungskalender von Bilbo und Gandalf';
      iframe.referrerPolicy = 'no-referrer';
      calFrame.replaceChildren(iframe);
      iframe.focus();
    });
  }

  const form = document.getElementById('kontaktformular');
  const status = document.getElementById('form-status');
  if (form) {
    const stamp = document.getElementById('sk-timestamp');
    if (stamp) stamp.value = Date.now();
    const fields = [...form.querySelectorAll('input[required], textarea[required]')];

    const check = (field) => {
      const err = document.getElementById(field.id + '-err');
      const ok = field.value.trim() !== '' && field.checkValidity();
      field.setAttribute('aria-invalid', String(!ok));
      if (err) {
        err.hidden = ok;
        if (ok) field.removeAttribute('aria-describedby');
        else field.setAttribute('aria-describedby', err.id);
      }
      return ok;
    };

    fields.forEach((f) => f.addEventListener('blur', () => { if (f.value) check(f); }));
    fields.forEach((f) => f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') check(f); }));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const invalid = fields.filter((f) => !check(f));
      if (invalid.length) {
        invalid[0].focus();
        if (status) status.textContent = 'Bitte füllen Sie die markierten Felder aus.';
        return;
      }
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      if (status) status.textContent = 'Wird gesendet …';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then((res) => {
          if (!res.ok) throw new Error(res.status);
          form.reset();
          if (stamp) stamp.value = Date.now();
          if (status) status.textContent = 'Vielen Dank! Ihre Anfrage wurde gesendet. Wir melden uns bald bei Ihnen.';
        })
        .catch(() => {
          if (status) status.textContent = 'Das Senden hat leider nicht geklappt. Bitte schreiben Sie uns direkt an info@packeselwanderungen.de.';
        })
        .finally(() => {
          button.disabled = false;
          button.removeAttribute('aria-busy');
        });
    });
  }

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const pick = (selector, amp) => [...document.querySelectorAll(selector)].map((el) => ({ el, amp, a: 0, top: 0, h: 0, y: null }));
    const items = [
      ...pick('main > section > .container, main.legal > .container, .footer > .container', (el) => {
        const s = getComputedStyle(el.parentElement);
        return Math.min(parseFloat(s.paddingTop), parseFloat(s.paddingBottom)) * 0.85;
      }),
      ...pick('main h2, .footer__statement', () => 16)
    ];
    let vh = innerHeight;
    let queued = false;

    const render = () => {
      queued = false;
      const mid = scrollY + vh / 2;
      for (const it of items) {
        const p = Math.max(-1, Math.min(1, (it.top + it.h / 2 - mid) / ((vh + it.h) / 2)));
        const y = Math.round(-p * it.a);
        if (y === it.y) continue;
        it.y = y;
        it.el.style.transform = y ? `translate3d(0, ${y}px, 0)` : '';
      }
    };

    const measure = () => {
      vh = innerHeight;
      for (const it of items) it.el.style.transform = '';
      for (const it of items) {
        const r = it.el.getBoundingClientRect();
        it.top = r.top + scrollY;
        it.h = r.height;
        it.a = it.amp(it.el);
        it.y = null;
      }
      render();
    };

    addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(render); }
    }, { passive: true });
    new ResizeObserver(measure).observe(document.body);
    addEventListener('resize', measure);
  }
})();
