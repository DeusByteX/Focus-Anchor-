const BRAND_STEPS = {
  stock: [
    'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield or Usage Access.',
    'In Android Settings, tap the greyed-out FocusAnchor entry once so the "Restricted setting" popup appears, then tap OK.',
    'Return to FocusAnchor and tap "Open App Info" → tap ⋮ (top-right) → "Allow restricted settings" and confirm with your PIN or fingerprint.',
    'Go back to Accessibility and Usage Access and switch FocusAnchor ON.'
  ],
  samsung: [
    'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield or Usage Access.',
    'Tap the greyed-out FocusAnchor service once so Samsung One UI shows the "Restricted setting" notice.',
    'Open FocusAnchor App Info → tap ⋮ (top-right) → "Allow restricted settings" and verify with biometrics or PIN.',
    'Return to Accessibility and Usage Access and turn FocusAnchor ON.'
  ],
  xiaomi: [
    'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield or Usage Access.',
    'Tap the greyed-out FocusAnchor entry once so HyperOS / MIUI registers the restricted prompt.',
    'Open FocusAnchor App Info → scroll to the bottom and toggle "Allow restricted settings" ON (or tap ⋮ top-right if visible).',
    'Return to Accessibility and Usage Access and switch FocusAnchor ON.'
  ],
  oneplus: [
    'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield or Usage Access.',
    'Tap the greyed-out FocusAnchor entry once to trigger the Restricted setting notice.',
    'Open FocusAnchor App Info → tap ⋮ (top-right) → "Allow restricted settings".',
    'Go back to Accessibility and Usage Access and enable FocusAnchor.'
  ],
  vivo: [
    'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield or Usage Access.',
    'Tap the greyed-out FocusAnchor entry once to trigger the Restricted setting popup.',
    'Open FocusAnchor App Info → tap ⋮ (top-right) or scroll down → "Allow restricted settings".',
    'Return to Accessibility and Usage Access and switch FocusAnchor ON.'
  ]
};

const guideContainer = document.getElementById('guide-steps');
const tabs = document.querySelectorAll('.brand-tab');

function renderGuide(brand) {
  const steps = BRAND_STEPS[brand] || BRAND_STEPS.stock;
  guideContainer.innerHTML = steps
    .map(
      (text, idx) => `
      <div class="guide-step" style="animation-delay: ${idx * 65}ms">
        <span class="step-num">${idx + 1}</span>
        <p>${text}</p>
      </div>`
    )
    .join('');
}

// Scroll-triggered reveal for cards and sections
const revealTargets = document.querySelectorAll(
  '.pill-card, .bento-card, .brand-tabs, .guide-box, .download-panel'
);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealTargets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    observer.observe(el);
  });
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    renderGuide(tab.dataset.brand);
  });
});

renderGuide('stock');

// Live countdown inside hero phone illustration
const timerText = document.getElementById('hero-timer-text');
const ringArc = document.getElementById('hero-ring-arc');
if (timerText && ringArc) {
  const total = 1500;
  let remaining = 1485;
  const circumference = 339.29;
  const tick = () => {
    const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
    const secs = String(remaining % 60).padStart(2, '0');
    timerText.textContent = `${mins}:${secs}`;
    const progress = 1 - remaining / total;
    ringArc.style.strokeDashoffset = String(circumference * (1 - progress));
    remaining = remaining > 0 ? remaining - 1 : total;
  };
  tick();
  setInterval(tick, 1000);
}

// Top scroll progress bar
const scrollBar = document.getElementById('scroll-progress');
if (scrollBar) {
  window.addEventListener(
    'scroll',
    () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      scrollBar.style.width = max > 0 ? `${(h.scrollTop / max) * 100}%` : '0%';
    },
    { passive: true }
  );
}

// Cursor spotlight on bento cards
document.querySelectorAll('.bento-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// Toast helper + Copy update.json + Download feedback
const toastEl = document.getElementById('toast');
let toastTimer;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

const copyBtn = document.getElementById('copy-update-json');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const sample = JSON.stringify(
      {
        versionCode: 2,
        versionName: '1.0.1',
        apkUrl: 'https://your-domain.com/FocusAnchor-release.apk',
        notes: 'Bug fixes and improvements.'
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(sample);
      showToast('Copied update.json template to clipboard');
    } catch {
      showToast('Copy failed — see update.json in project root');
    }
  });
}

document.querySelectorAll('a[download]').forEach((link) => {
  link.addEventListener('click', () => {
    showToast('Downloading FocusAnchor-release.apk (51.2 MB)...');
  });
});

// Mobile navigation drawer
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}
