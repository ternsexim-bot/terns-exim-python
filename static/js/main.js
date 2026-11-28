// TERNS EXIM site behaviour: header, menus, staggered reveal, count-up, FAQ, modal focus trap, form validation.
// No libraries. Animations only touch transform and opacity and are skipped under prefers-reduced-motion.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header: hairline + shadow once the page scrolls
const siteHeader = document.querySelector('.site-header');
const navbar = document.getElementById('navbar');
function onScroll() { siteHeader.classList.toggle('is-scrolled', window.scrollY > 8); }
window.addEventListener('scroll', onScroll, { passive: true });
requestAnimationFrame(onScroll); // reading scrollY during script start-up would force an early layout

// Keyboard users get instant scrolling, so a newly focused element is on screen at once
document.addEventListener('keydown', e => { if (e.key === 'Tab' || e.key === 'Enter') document.documentElement.style.scrollBehavior = 'auto'; }, true);
document.addEventListener('pointerdown', () => { document.documentElement.style.scrollBehavior = ''; }, true);

// Mobile menu
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
function openMenu() { navMenu.classList.add('open'); navToggle.setAttribute('aria-expanded', 'true'); }
function closeMenu() { navMenu.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
navToggle.addEventListener('click', () => {
  if (navMenu.classList.contains('open')) { closeMenu(); navToggle.focus(); } else { openMenu(); }
});

// Products mega-menu (hover/focus on desktop via CSS; the button toggles for touch and keyboard)
document.querySelectorAll('.has-sub').forEach(item => {
  const btn = item.querySelector('.nav-sub-toggle');
  if (!btn) return;
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const open = item.classList.toggle('open');
    item.classList.toggle('dismissed', !open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  // a dismissed menu becomes available again on the next hover, or once focus has left it
  item.addEventListener('mouseenter', () => item.classList.remove('dismissed'));
  item.addEventListener('focusout', e => { if (!item.contains(e.relatedTarget)) item.classList.remove('dismissed'); });
});
function closeSubmenus() {
  document.querySelectorAll('.has-sub.open').forEach(item => {
    item.classList.remove('open');
    const btn = item.querySelector('.nav-sub-toggle');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
}
document.querySelectorAll('.nav-link, .nav-cta, .nav-sub a').forEach(link => {
  link.addEventListener('click', () => { closeMenu(); closeSubmenus(); });
});
document.addEventListener('click', e => { if (!navbar.contains(e.target)) { closeMenu(); closeSubmenus(); } });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented) return; // the pop-up form handles its own Escape
  if (navMenu.classList.contains('open')) { closeSubmenus(); closeMenu(); navToggle.focus(); return; }
  document.querySelectorAll('.has-sub').forEach(item => {
    if (getComputedStyle(item.querySelector('.nav-sub')).visibility !== 'visible') return;
    const hadFocus = item.contains(document.activeElement);
    closeSubmenus();
    item.classList.add('dismissed');
    if (hadFocus) item.querySelector('.nav-sub-toggle').focus();
  });
});

// Count-up for existing numerals. The final text is already in the HTML; we only animate toward it.
function countUp(el) {
  const finalText = el.textContent.trim();
  const m = finalText.match(/^(\d+)(.*)$/);
  if (!m) return;
  const end = parseInt(m[1], 10), suffix = m[2], duration = 1100, start = performance.now();
  el.style.display = 'inline-block';
  el.style.minWidth = el.offsetWidth + 'px';
  function frame(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = p < 1 ? Math.round(end * eased) + suffix : finalText;
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Reveal on scroll: fade + 12px rise, 60ms stagger between siblings. Content stays visible without JS.
// Only blocks that start below the screen are hidden, so nothing already visible blinks.
if (!reduceMotion && 'IntersectionObserver' in window) {
  const waiting = new Set();
  const seenFirst = new WeakSet();
  const show = el => {
    el.classList.remove('reveal', 'is-visible');
    el.style.transitionDelay = '';
    // a fade already queued would keep running after the class is gone, so cancel it
    if (el.getAnimations) el.getAnimations().forEach(a => { if (a.transitionProperty) a.cancel(); });
    waiting.delete(el);
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const el = entry.target;
      if (!seenFirst.has(el)) {
        seenFirst.add(el);
        if (!entry.isIntersecting && entry.boundingClientRect.top > window.innerHeight && !el.contains(document.activeElement)) {
          el.classList.add('reveal');
          waiting.add(el);
          return;
        }
      }
      if (!entry.isIntersecting) return;
      if (waiting.has(el)) {
        el.addEventListener('transitionend', function done(e) {
          if (e.target !== el || e.propertyName !== 'opacity') return;
          el.removeEventListener('transitionend', done);
          show(el); // hand hover effects back to the element
        });
        el.classList.add('is-visible');
      }
      el.querySelectorAll('.stat-number, .quality-number').forEach(countUp);
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  const targets = document.querySelectorAll(
    '.card, .faq-item-main, .quality-item, .ep-step, .answer-block, .country-card, .section-header, .stat-item, .hero-photo, .brand-kw, .lead-form-wrap, .facts-table-wrap, .faq-item-card, .faq-item'
  );
  const siblings = new Map();
  targets.forEach(el => {
    const parent = el.parentElement;
    const i = siblings.get(parent) || 0;
    siblings.set(parent, i + 1);
    el.style.transitionDelay = Math.min(i, 8) * 60 + 'ms';
    io.observe(el);
  });
  // anything that receives focus is shown immediately
  document.addEventListener('focusin', e => {
    waiting.forEach(el => { if (el.contains(e.target)) { show(el); io.unobserve(el); } });
  });
}

// Wide tables: show a scroll cue, and make the scrolling panel reachable by keyboard
if ('ResizeObserver' in window) {
  document.querySelectorAll('.facts-table-wrap').forEach((wrap, index) => {
    const hint = document.createElement('div');
    hint.className = 'scroll-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.hidden = true;
    wrap.before(hint);
    const update = () => {
      const max = wrap.scrollWidth - wrap.clientWidth;
      const wide = max > 1;
      hint.hidden = !wide;
      wrap.classList.toggle('is-scrollable', wide);
      wrap.classList.toggle('at-end', wide && wrap.scrollLeft >= max - 1);
      const title = wrap.querySelector('caption');
      if (wide) {
        wrap.tabIndex = 0;
        if (title) {
          title.id = title.id || 'table-title-' + index;
          wrap.setAttribute('role', 'region');
          wrap.setAttribute('aria-labelledby', title.id);
        }
      } else {
        ['tabindex', 'role', 'aria-labelledby'].forEach(name => wrap.removeAttribute(name));
      }
    };
    wrap.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    if (wrap.firstElementChild) observer.observe(wrap.firstElementChild);
  });
}

// FAQ accordion with aria-expanded (buttons handle Enter and Space natively)
document.querySelectorAll('.faq-q').forEach(btn => {
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => {
    const isOpen = btn.parentElement.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
});

// Modal focus trap
(function () {
  const overlay = document.getElementById('enquiry-overlay');
  if (!overlay) return;
  const sel = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
  overlay.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    const items = Array.from(overlay.querySelectorAll(sel)).filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();

// Enquiry form validation: shared by the modal, product-page and contact forms
function validateLeadForm(form) {
  var valid = true;
  function check(el, testFn, emptyMsg, invalidMsg) {
    var err = el.nextElementSibling;
    var val = el.tagName === 'SELECT' ? el.value : el.value.trim();
    if (!val) {
      if (err) err.textContent = emptyMsg;
      el.classList.add('input-error');
      valid = false;
    } else if (testFn && !testFn(val)) {
      if (err) err.textContent = invalidMsg;
      el.classList.add('input-error');
      valid = false;
    } else {
      if (err) err.textContent = '';
      el.classList.remove('input-error');
    }
    // tie the message to its field for screen readers
    const bad = el.classList.contains('input-error');
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (err && el.id) {
      err.id = el.id + '_error';
      if (bad) el.setAttribute('aria-describedby', err.id); else el.removeAttribute('aria-describedby');
    }
  }
  check(form.querySelector('[name="name"]'), function (v) { return v.length >= 2; }, 'Full name is required.', 'Name must be at least 2 characters.');
  check(form.querySelector('[name="email"]'), function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }, 'Email address is required.', 'Enter a valid email address.');
  check(form.querySelector('[name="phone"]'), function (v) {
    if (/[^\d\s+\-()]/.test(v)) return false;
    return v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15;
  }, 'Phone number is required.', 'Enter a valid international phone number.');
  check(form.querySelector('[name="company"]'), null, 'Company name is required.', '');
  check(form.querySelector('[name="country"]'), null, 'Country is required.', '');
  if (!valid) form.querySelector('.input-error').focus(); // first invalid field in page order
  return valid;
}
