// shared by every page: navbar, mobile menu, scroll-spy, scroll reveals
(() => {
  // nav: glass pill once the page scrolls or the menu is open
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const menuBtn = nav.querySelector('.menu-btn');
  let scrolled = false;
  const paint = () => nav.classList.toggle('solid', scrolled || !menu.hidden);
  const onScroll = () => {
    const next = scrolled ? scrollY > 16 : scrollY > 40; // hysteresis: no flicker at the edge
    if (next !== scrolled) { scrolled = next; paint(); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setMenu = (open, refocus) => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    paint();
    if (!open && refocus) menuBtn.focus();
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false, true); });
  document.addEventListener('click', (e) => { if (!menu.hidden && !nav.contains(e.target)) setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 820 && !menu.hidden) setMenu(false); });

  // highlight the nav link for the section in view
  const links = [...document.querySelectorAll('.nav-links a:not(.btn)')].filter((a) => a.pathname === location.pathname);
  const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach((sec) => spy.observe(sec));

  // scroll reveals
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
})();

// analytics: Clarity loads, and Google Analytics may set cookies, only after the visitor accepts
(() => {
  const KEY = 'yap-cookie-consent';
  const get = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const set = (v) => { try { localStorage.setItem(KEY, v); } catch (_) {} };
  const loadClarity = () => {
    if (window.clarity) return;
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "yw6fny47kl");
  };
  const clearClarityCookies = () => ['_clck', '_clsk', '_ga', '_ga_P0SG9B8C4T'].forEach((n) => {
    document.cookie = n + '=; Max-Age=0; path=/';
    document.cookie = n + '=; Max-Age=0; path=/; domain=.' + location.hostname.replace(/^www\./, '');
  });

  let banner;
  const showBanner = () => {
    if (banner) return banner.querySelector('button').focus();
    banner = document.createElement('div');
    banner.className = 'consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.innerHTML = '<p>We use cookies from Google Analytics and Microsoft Clarity to see how people use this site, so we can improve it. <a href="/privacy/">Privacy policy</a></p>' +
      '<div class="consent-actions"><button class="btn btn-ghost btn-sm" type="button" data-choice="denied">Decline</button>' +
      '<button class="btn btn-primary btn-sm" type="button" data-choice="granted">Accept</button></div>';
    banner.addEventListener('click', (e) => {
      const choice = e.target.closest('[data-choice]')?.dataset.choice;
      if (!choice) return;
      const was = get();
      set(choice);
      banner.remove(); banner = null;
      if (choice === 'granted') { loadClarity(); if (window.gtag) gtag('consent', 'update', { analytics_storage: 'granted' }); }
      else if (was === 'granted') { clearClarityCookies(); location.reload(); } // withdraw: stop the running script
    });
    document.body.append(banner);
  };

  if (get() === 'granted') loadClarity();
  else if (get() !== 'denied') showBanner();
  document.querySelectorAll('[data-cookie-settings]').forEach((b) => b.addEventListener('click', showBanner));
})();

// consultation: CTA and form events, attribution, the lead form and the phone's sticky button.
// Events carry no personal details: only where the click came from.
(() => {
  const track = (name, params) => { if (window.gtag) gtag('event', name, params || {}); };
  document.querySelectorAll('[data-cta]').forEach((a) => a.addEventListener('click', () => track('consultation_cta_click', { placement: a.dataset.cta, source: location.pathname })));

  // first and last touch (UTM tags, or the referring site), kept on this device and sent only with the form
  try {
    const q = new URLSearchParams(location.search);
    const parts = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].filter((k) => q.get(k)).map((k) => k + '=' + q.get(k));
    const ref = document.referrer ? new URL(document.referrer).hostname : '';
    if (ref && ref !== location.hostname) parts.push('referrer=' + ref);
    if (parts.length) {
      const touch = parts.join('&') + '&date=' + new Date().toISOString().slice(0, 10);
      if (!localStorage.getItem('yap-first-touch')) localStorage.setItem('yap-first-touch', touch);
      localStorage.setItem('yap-last-touch', touch);
    }
  } catch (_) {}

  const sticky = document.querySelector('.sticky-cta');
  if (sticky) {
    const inView = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
      sticky.classList.toggle('show', !inView.size);
    });
    ['.hero', '#consultation', '.footer'].forEach((sel) => { const el = document.querySelector(sel); if (el) io.observe(el); });
  }

  const form = document.querySelector('form[data-lead]');
  if (!form) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const status = form.querySelector('.status');
  const idle = status.textContent;
  const btn = form.querySelector('button[type="submit"]');
  form.noValidate = true;
  const setErr = (el, msg) => {
    form.querySelector('[data-err="' + el.name + '"]').textContent = msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  };
  let started = false;
  form.addEventListener('focusin', () => { if (!started) { started = true; track('consultation_form_start'); } });
  form.addEventListener('input', (e) => { if (e.target.hasAttribute('aria-invalid')) setErr(e.target, ''); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    form.querySelectorAll('input:not([type="hidden"]), textarea').forEach((el) => { el.value = el.value.trim(); });
    form.querySelectorAll('[required]').forEach((el) => {
      const msg = !el.value ? el.dataset.msg
        : el.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value) ? 'That email address looks incomplete.' : '';
      setErr(el, msg);
    });
    const bad = form.querySelector('[aria-invalid]');
    if (bad) { bad.focus(); return; }

    form.elements.source_url.value = location.origin + location.pathname;
    try {
      form.elements.first_touch.value = localStorage.getItem('yap-first-touch') || 'direct';
      form.elements.last_touch.value = localStorage.getItem('yap-last-touch') || 'direct';
    } catch (_) {}
    btn.disabled = true;
    status.className = 'status';
    status.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      if (!res.ok) throw new Error('status ' + res.status);
      track('consultation_form_submit');
      // a calendar link, when one is set on the form, opens with the name and email filled in
      const booking = form.dataset.booking;
      if (booking) {
        const url = new URL(booking);
        url.searchParams.set('name', form.elements.name.value);
        url.searchParams.set('email', form.elements.email.value);
        const link = form.querySelector('.book-link');
        link.href = url;
        link.hidden = false;
        link.addEventListener('click', () => track('consultation_booking_started'), { once: true });
        form.querySelector('.success-msg').textContent = 'Now choose a time that suits you. If you’d rather wait, we’ll email you to arrange one.';
      }
      form.reset();
      form.classList.add('sent');
      form.querySelector('.success').focus();
      celebrate();
    } catch (_) {
      // the visitor's answers stay in the form so they can simply try again
      status.className = 'status error';
      status.textContent = 'Something went wrong sending that. Please try again, or email us at hello@getyapscape.com.';
    } finally {
      btn.disabled = false;
      if (status.className === 'status') status.textContent = idle;
    }
  });

  function celebrate() {
    if (reduce) return;
    const wrap = document.createElement('div');
    wrap.className = 'confetti';
    wrap.setAttribute('aria-hidden', 'true');
    const colors = ['#4a8ff0', '#1c66c1', '#9cc7fb', '#ffffff', '#d8e9ff', '#2b7fe4'];
    for (let i = 0; i < 80; i++) {
      const b = document.createElement('i');
      const w = 6 + Math.random() * 5;
      b.style.cssText = 'left:' + Math.random() * 100 + 'vw;width:' + w + 'px;height:' + (Math.random() > 0.5 ? w * 2 : w) + 'px;background:' + colors[i % colors.length] +
        ';animation-duration:' + (2.6 + Math.random() * 2.2) + 's;animation-delay:' + Math.random() * 0.8 + 's;--x:' + (Math.random() - 0.5) * 160 + 'px;--r:' + (360 + Math.random() * 540) + 'deg';
      wrap.append(b);
    }
    document.body.append(wrap);
    setTimeout(() => wrap.remove(), 6000);
  }
})();
