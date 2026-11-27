// TERNS EXIM — site behaviour: header, menu, dropdown, FAQ, modal focus trap, reveal, form validation

// Header shadow on scroll
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

// Mobile menu
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');

function openMenu() {
  navMenu.classList.add('open');
  navToggle.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  navMenu.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
}
navToggle.addEventListener('click', () => {
  if (navMenu.classList.contains('open')) closeMenu(); else openMenu();
});

// Products dropdown (hover/focus on desktop via CSS; button toggles for touch and keyboard)
document.querySelectorAll('.has-sub').forEach(item => {
  const btn = item.querySelector('.nav-sub-toggle');
  if (!btn) return;
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const open = item.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
});
function closeSubmenus() {
  document.querySelectorAll('.has-sub.open').forEach(item => {
    item.classList.remove('open');
    const btn = item.querySelector('.nav-sub-toggle');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
}

// Close menus on link click, outside click and Escape
document.querySelectorAll('.nav-link, .nav-cta, .nav-sub a').forEach(link => {
  link.addEventListener('click', () => { closeMenu(); closeSubmenus(); });
});
document.addEventListener('click', e => {
  if (!navbar.contains(e.target)) { closeMenu(); closeSubmenus(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMenu(); closeSubmenus(); }
});

// Reveal on scroll: fade + 8px lift. Content stays visible without JS or with reduced motion.
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll(
    '.card, .faq-item-main, .quality-item, .ep-step, .answer-block, .spec-table-caption, .brand-keywords'
  ).forEach(el => {
    el.classList.add('reveal');
    observer.observe(el);
  });
})();

// FAQ accordion (keyboard accessible) with aria-expanded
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

  const focusableSelectors =
    'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

  overlay.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    const focusable = Array.from(overlay.querySelectorAll(focusableSelectors))
      .filter(el => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else if (document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });
})();

// Enquiry form validation — shared by the modal, product-page and contact forms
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
  }

  check(
    form.querySelector('[name="name"]'),
    function (v) { return v.length >= 2; },
    'Full name is required.',
    'Name must be at least 2 characters.'
  );

  check(
    form.querySelector('[name="email"]'),
    function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); },
    'Email address is required.',
    'Enter a valid email address.'
  );

  check(
    form.querySelector('[name="phone"]'),
    function (v) {
      if (/[^\d\s+\-()]/.test(v)) return false;
      return v.replace(/\D/g, '').length >= 7 &&
             v.replace(/\D/g, '').length <= 15;
    },
    'Phone number is required.',
    'Enter a valid international phone number.'
  );

  check(
    form.querySelector('[name="company"]'),
    null,
    'Company name is required.',
    ''
  );

  check(
    form.querySelector('[name="country"]'),
    null,
    'Country is required.',
    ''
  );

  return valid;
}
