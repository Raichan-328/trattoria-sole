/**
 * Trattoria SOLE - Shared JavaScript
 * Handles mobile menu drawer, scroll reveal animations, back-to-top button,
 * and the interactive reservation form (date restriction, period time slots,
 * URL course auto-selection, Japanese validation, and confirmation step).
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileDrawer();
  initScrollReveal();
  initBackToTop();
  initReservationForm();
});

/* --------------------------------------------------------------------------
   1. Mobile Hamburger Menu
   -------------------------------------------------------------------------- */
function initMobileDrawer() {
  const toggleBtn = document.getElementById('hamburgerBtn');
  const drawer = document.getElementById('mobileDrawer');
  if (!toggleBtn || !drawer) return;

  const closeDrawer = () => {
    toggleBtn.setAttribute('aria-expanded', 'false');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
  };

  toggleBtn.addEventListener('click', () => {
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    toggleBtn.setAttribute('aria-expanded', String(!isExpanded));
    drawer.classList.toggle('is-open', !isExpanded);
    drawer.setAttribute('aria-hidden', String(isExpanded));
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeDrawer);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
      closeDrawer();
      toggleBtn.focus();
    }
  });
}

/* --------------------------------------------------------------------------
   2. Scroll Reveal (respects prefers-reduced-motion)
   -------------------------------------------------------------------------- */
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

/* --------------------------------------------------------------------------
   3. Back to Top Button
   -------------------------------------------------------------------------- */
function initBackToTop() {
  const btn = document.getElementById('backToTop');
  if (!btn) return;

  window.addEventListener(
    'scroll',
    () => {
      btn.classList.toggle('is-visible', window.scrollY > 360);
    },
    { passive: true }
  );

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* --------------------------------------------------------------------------
   4. Reservation Form (Validation, Course Auto-Select, Confirm & Demo Submit)
   -------------------------------------------------------------------------- */
function initReservationForm() {
  const form = document.getElementById('reservationForm');
  if (!form) return;

  const dateInput = document.getElementById('resDate');
  const timeSelect = document.getElementById('resTime');
  const courseSelect = document.getElementById('resCourse');
  const periodRadios = document.querySelectorAll('input[name="resPeriod"]');

  const stepInput = document.getElementById('reservationInputStep');
  const stepConfirm = document.getElementById('reservationConfirmStep');
  const stepDone = document.getElementById('reservationDoneStep');

  const backToEditBtn = document.getElementById('backToEditBtn');
  const submitDemoBtn = document.getElementById('submitDemoBtn');
  const resetFormBtn = document.getElementById('resetFormBtn');

  // Set minimum date to today (prevent past date selection)
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const todayStr = `${yyyy}-${mm}-${dd}`;
  dateInput.setAttribute('min', todayStr);

  // Time slots by service period
  const timeSlots = {
    lunch: ['11:30', '12:00', '12:30', '13:00', '13:30'],
    dinner: ['17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00']
  };

  function populateTimeSlots(period, preservedValue = '') {
    timeSelect.innerHTML = '<option value="">ご希望時間をお選びください</option>';
    (timeSlots[period] || []).forEach((slot) => {
      const opt = document.createElement('option');
      opt.value = slot;
      opt.textContent = `${slot} 〜`;
      if (slot === preservedValue) opt.selected = true;
      timeSelect.appendChild(opt);
    });
  }

  periodRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      populateTimeSlots(radio.value);
      clearFieldError('resTime');
    });
  });

  // Auto-select course from URL query (?course=lunch|dinner|anniversary|alacarte)
  const params = new URLSearchParams(window.location.search);
  const courseParam = params.get('course');
  const courseMap = {
    alacarte: 'アラカルト',
    lunch: 'ランチコース（¥3,800）',
    dinner: 'ディナーコース（¥8,500）',
    anniversary: '記念日コース（¥12,000）'
  };

  let initialPeriod = 'dinner';
  if (courseParam && courseMap[courseParam]) {
    courseSelect.value = courseMap[courseParam];
    if (courseParam === 'lunch') {
      initialPeriod = 'lunch';
      const lunchRadio = document.getElementById('periodLunch');
      if (lunchRadio) lunchRadio.checked = true;
    }
  }
  populateTimeSlots(initialPeriod);

  // Error helpers
  function setFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const errEl = document.getElementById(`${fieldId}Error`);
    if (field) field.classList.add('is-invalid');
    if (errEl) errEl.textContent = message;
  }

  function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    const errEl = document.getElementById(`${fieldId}Error`);
    if (field) field.classList.remove('is-invalid');
    if (errEl) errEl.textContent = '';
  }

  ['resDate', 'resTime', 'resGuests', 'resName', 'resPhone', 'resEmail', 'resCourse'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => clearFieldError(id));
    el.addEventListener('change', () => clearFieldError(id));
  });

  function validateForm() {
    let isValid = true;
    let firstInvalidEl = null;

    const markError = (id, msg) => {
      setFieldError(id, msg);
      if (!firstInvalidEl) firstInvalidEl = document.getElementById(id);
      isValid = false;
    };

    const dateVal = dateInput.value.trim();
    if (!dateVal) {
      markError('resDate', 'ご希望日を選択してください。');
    } else if (dateVal < todayStr) {
      markError('resDate', '過去の日付は選択できません。本日以降をお選びください。');
    }

    if (!timeSelect.value) {
      markError('resTime', 'ご希望時間を選択してください。');
    }

    const guestsEl = document.getElementById('resGuests');
    if (!guestsEl.value) {
      markError('resGuests', 'ご来店人数を選択してください。');
    }

    const nameEl = document.getElementById('resName');
    if (!nameEl.value.trim()) {
      markError('resName', 'お名前をご入力ください。');
    }

    const phoneEl = document.getElementById('resPhone');
    const phoneDigits = phoneEl.value.replace(/[-\s()]/g, '');
    if (!phoneEl.value.trim()) {
      markError('resPhone', 'お電話番号をご入力ください。');
    } else if (!/^0\d{9,10}$/.test(phoneDigits)) {
      markError('resPhone', '正しい電話番号の形式（例：03-1234-5678 / 090-1234-5678）でご入力ください。');
    }

    const emailEl = document.getElementById('resEmail');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailEl.value.trim()) {
      markError('resEmail', 'メールアドレスをご入力ください。');
    } else if (!emailPattern.test(emailEl.value.trim())) {
      markError('resEmail', '正しいメールアドレスの形式（例：sample@example.com）でご入力ください。');
    }

    if (!courseSelect.value) {
      markError('resCourse', 'ご希望のコースをお選びください。');
    }

    if (firstInvalidEl) {
      firstInvalidEl.focus();
    }
    return isValid;
  }

  // Step 1 -> Step 2 (Confirmation)
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const selectedPeriod = document.querySelector('input[name="resPeriod"]:checked')?.value === 'lunch'
      ? 'ランチ（11:30〜14:00）'
      : 'ディナー（17:30〜22:00）';

    document.getElementById('confirmDate').textContent = dateInput.value;
    document.getElementById('confirmPeriod').textContent = selectedPeriod;
    document.getElementById('confirmTime').textContent = `${timeSelect.value} 〜`;
    document.getElementById('confirmGuests').textContent = `${document.getElementById('resGuests').value}名様`;
    document.getElementById('confirmCourse').textContent = courseSelect.value;
    document.getElementById('confirmName').textContent = document.getElementById('resName').value.trim();
    document.getElementById('confirmPhone').textContent = document.getElementById('resPhone').value.trim();
    document.getElementById('confirmEmail').textContent = document.getElementById('resEmail').value.trim();

    const notes = document.getElementById('resNotes').value.trim();
    document.getElementById('confirmNotes').textContent = notes || 'なし';

    stepInput.hidden = true;
    stepConfirm.hidden = false;
    stepConfirm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Step 2 -> Back to Edit (preserves all inputs)
  if (backToEditBtn) {
    backToEditBtn.addEventListener('click', () => {
      stepConfirm.hidden = true;
      stepInput.hidden = false;
      stepInput.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // Step 2 -> Step 3 (Demo Completion, no external data sent)
  if (submitDemoBtn) {
    submitDemoBtn.addEventListener('click', () => {
      stepConfirm.hidden = true;
      stepDone.hidden = false;
      stepDone.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // Reset to new demo input
  if (resetFormBtn) {
    resetFormBtn.addEventListener('click', () => {
      form.reset();
      populateTimeSlots('dinner');
      stepDone.hidden = true;
      stepInput.hidden = false;
      stepInput.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}
