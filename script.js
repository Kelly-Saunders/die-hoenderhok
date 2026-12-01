/* ==========================================================================
   DIE HOENDERHOK — OFFICIAL WEBSITE SCRIPT
   Pure Vanilla JavaScript • Timezone locked to Africa/Johannesburg (SAST)
   ========================================================================== */

const SITE_CONFIG = {
  businessName: 'Die Hoenderhok',
  whatsappNumber: '27832574708',
  displayPhone: '083 257 4708',
  defaultContactMessage: 'Good day Die Hoenderhok, I would like to get in touch regarding...',
  timeZone: 'Africa/Johannesburg',

  // Day index: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  restaurantHours: {
    0: null,                               // Sunday (Closed)
    1: null,                              // Monday (Closed)
    2: null,                              // Tuesday (Closed)
    3: { open: '12:00', close: '20:00' }, // Wednesday
    4: { open: '12:00', close: '20:00' }, // Thursday
    5: { open: '12:00', close: '22:00' }, // Friday
    6: { open: '07:00', close: '22:00' }  // Saturday
  },

  // Bookings & Admin Office Hours (Mon–Fri 09:00–17:00)
  officeHours: {
    0: null,
    1: { open: '09:00', close: '17:00' },
    2: { open: '09:00', close: '17:00' },
    3: { open: '09:00', close: '17:00' },
    4: { open: '09:00', close: '17:00' },
    5: { open: '09:00', close: '17:00' },
    6: null
  }
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* ==================== SAST TIME HELPERS ==================== */
function getSASTNow() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SITE_CONFIG.timeZone,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(now);

  const map = {};
  parts.forEach((p) => {
    map[p.type] = p.value;
  });

  const dayIndex = DAY_NAMES.indexOf(map.weekday);
  const hour = parseInt(map.hour, 10) % 24;
  const minute = parseInt(map.minute, 10);

  return {
    dayIndex,
    weekday: map.weekday,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
    isoDate: `${map.year}-${map.month}-${map.day}`,
    year: map.year
  };
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function evaluateSchedule(schedule, sastNow) {
  const todayRule = schedule[sastNow.dayIndex];

  // Currently within today's open window
  if (todayRule) {
    const openMin = toMinutes(todayRule.open);
    const closeMin = toMinutes(todayRule.close);

    if (sastNow.totalMinutes >= openMin && sastNow.totalMinutes < closeMin) {
      return {
        isOpen: true,
        openTime: todayRule.open,
        closeTime: todayRule.close,
        nextDayLabel: 'today',
        nextOpenTime: todayRule.open
      };
    }

    // Earlier today before opening
    if (sastNow.totalMinutes < openMin) {
      return {
        isOpen: false,
        nextDayLabel: 'today',
        nextOpenTime: todayRule.open
      };
    }
  }

  // Otherwise look ahead up to 7 days for next open day
  for (let offset = 1; offset <= 7; offset++) {
    const checkDay = (sastNow.dayIndex + offset) % 7;
    const rule = schedule[checkDay];
    if (rule) {
      return {
        isOpen: false,
        nextDayLabel: offset === 1 ? 'tomorrow' : DAY_NAMES[checkDay],
        nextDayName: DAY_NAMES[checkDay],
        nextOpenTime: rule.open
      };
    }
  }

  return { isOpen: false, nextDayLabel: 'soon', nextDayName: 'soon', nextOpenTime: '' };
}

/* ==================== LIVE STATUS WIDGETS ==================== */
function updateLiveHoursWidgets() {
  const sastNow = getSASTNow();
  const restStatus = evaluateSchedule(SITE_CONFIG.restaurantHours, sastNow);
  const officeStatus = evaluateSchedule(SITE_CONFIG.officeHours, sastNow);

  // 1. Restaurant status badges (Hero + Trading Hours Card)
  document.querySelectorAll('[data-restaurant-badge]').forEach((badge) => {
    badge.classList.toggle('is-open', restStatus.isOpen);
    badge.classList.toggle('is-closed', !restStatus.isOpen);
  });

  document.querySelectorAll('[data-restaurant-state]').forEach((el) => {
    el.textContent = restStatus.isOpen ? 'Open Now' : 'Closed Now';
  });

  const restDetailText = restStatus.isOpen
    ? `Closes today at ${restStatus.closeTime}`
    : `Opens ${restStatus.nextDayLabel === 'today' ? 'today' : restStatus.nextDayName || restStatus.nextDayLabel} at ${restStatus.nextOpenTime}`;

  document.querySelectorAll('[data-restaurant-detail]').forEach((el) => {
    el.textContent = restDetailText;
  });

  // 2. Compact Restaurant pills (Header + Floating Dock)
  document.querySelectorAll('[data-restaurant-status-pill]').forEach((pill) => {
    pill.classList.toggle('is-open', restStatus.isOpen);
    pill.classList.toggle('is-closed', !restStatus.isOpen);
    const label = pill.querySelector('.status-label');
    if (label) {
      label.textContent = restStatus.isOpen ? 'Open Now' : 'Closed Now';
    }
  });

  // 3. Highlight today's row in weekly schedule
  document.querySelectorAll('#restaurantHoursList li').forEach((row) => {
    const rowDay = parseInt(row.dataset.day, 10);
    row.classList.toggle('is-today', rowDay === sastNow.dayIndex);
  });

  // 4. Office Hours indicators (Contact Hub + Booking Modal)
  const officeText = officeStatus.isOpen
    ? 'Office Open (09:00 – 17:00)'
    : `Office Closed — opens ${officeStatus.nextDayLabel === 'today' ? 'today' : officeStatus.nextDayName || officeStatus.nextDayLabel} at 09:00`;

  document.querySelectorAll('[data-office-pill]').forEach((pill) => {
    pill.textContent = officeText;
    pill.classList.toggle('is-open', officeStatus.isOpen);
    pill.classList.toggle('is-closed', !officeStatus.isOpen);
  });

  document.querySelectorAll('[data-office-modal-hint]').forEach((hint) => {
    hint.textContent = `${officeText} • Send a WhatsApp enquiry anytime!`;
  });
}

/* ==================== WHATSAPP DIRECT CONTACT LINKS ==================== */
function initWhatsAppContactLinks() {
  const url = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(SITE_CONFIG.defaultContactMessage)}`;
  document.querySelectorAll('.js-contact-whatsapp').forEach((link) => {
    link.setAttribute('href', url);
  });
}

/* ==================== MOBILE NAVIGATION DRAWER ==================== */
function initMobileDrawer() {
  const toggle = document.getElementById('mobileMenuToggle');
  const drawer = document.getElementById('mobileDrawer');
  if (!toggle || !drawer) return;

  const closeDrawer = () => {
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () => {
    const isOpen = drawer.classList.toggle('is-open');
    drawer.setAttribute('aria-hidden', String(!isOpen));
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  drawer.querySelectorAll('a, button').forEach((item) => {
    item.addEventListener('click', closeDrawer);
  });
}

/* ==================== INTERACTIVE MENU TABS ==================== */
function initMenuTabs() {
  const tabs = document.querySelectorAll('.menu-tab');
  const groups = document.querySelectorAll('.menu-category-group');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const selected = tab.dataset.category;

      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      groups.forEach((group) => {
        const show = selected === 'all' || group.dataset.group === selected;
        group.classList.toggle('is-hidden', !show);
      });
    });
  });
}

/* ==================== BOOK AN EVENT MODAL & WHATSAPP BUILDER ==================== */
function formatReadableDate(isoDateStr) {
  if (!isoDateStr) return '[date]';
  const [year, month, day] = isoDateStr.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(dateObj);
}

function initBookingModal() {
  const modal = document.getElementById('bookingModal');
  const closeBtn = document.getElementById('closeBookingModal');
  const form = document.getElementById('eventBookingForm');
  const nameInput = document.getElementById('bookingName');
  const typeSelect = document.getElementById('bookingType');
  const otherGroup = document.getElementById('otherEventGroup');
  const otherInput = document.getElementById('bookingOtherType');
  const dateInput = document.getElementById('bookingDate');
  const timeInput = document.getElementById('bookingTime');
  const guestsInput = document.getElementById('bookingGuests');
  const previewEl = document.getElementById('waPreviewText');
  const errorEl = document.getElementById('bookingFormError');

  if (!modal || !form) return;

  // Set min date dynamically to today's SAST date
  const sastNow = getSASTNow();
  dateInput.min = sastNow.isoDate;

  const getEventTypeValue = () => {
    if (typeSelect.value === 'Other') {
      return otherInput.value.trim() || '[type of event]';
    }
    return typeSelect.value || '[type of event]';
  };

  const buildWhatsAppMessage = () => {
    const name = nameInput.value.trim() || '[name]';
    const eventType = getEventTypeValue();
    const formattedDate = formatReadableDate(dateInput.value);
    const eventTime = timeInput.value || '[time]';
    const guests = guestsInput.value.trim() || '[number of people]';
    const cateringRadio = form.querySelector('input[name="catering"]:checked');
    const cateringText = cateringRadio ? cateringRadio.value : '[will/will not]';

    return `Good day, my name is, ${name}. I would like to book a ${eventType} for ${formattedDate} at ${eventTime}. There will be about ${guests} people attending the function. We ${cateringText} be needing a quotation for catering.`;
  };

  const updatePreview = () => {
    previewEl.textContent = buildWhatsAppMessage();
  };

  const openModal = () => {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    errorEl.textContent = '';
    updatePreview();
    setTimeout(() => nameInput.focus(), 50);
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  };

  document.querySelectorAll('.js-open-booking-modal').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  typeSelect.addEventListener('change', () => {
    const isOther = typeSelect.value === 'Other';
    otherGroup.classList.toggle('is-hidden', !isOther);
    otherInput.required = isOther;
    if (!isOther) otherInput.value = '';
    updatePreview();
  });

  form.addEventListener('input', updatePreview);
  form.addEventListener('change', updatePreview);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorEl.textContent = '';

    const name = nameInput.value.trim();
    const isOther = typeSelect.value === 'Other';
    const eventType = isOther ? otherInput.value.trim() : typeSelect.value;
    const dateVal = dateInput.value;
    const timeVal = timeInput.value;
    const guestsVal = parseInt(guestsInput.value, 10);
    const cateringRadio = form.querySelector('input[name="catering"]:checked');

    if (!name) {
      errorEl.textContent = 'Please enter your name.';
      nameInput.focus();
      return;
    }
    if (!eventType) {
      errorEl.textContent = isOther ? 'Please specify your type of event.' : 'Please select a type of event.';
      (isOther ? otherInput : typeSelect).focus();
      return;
    }
    if (!dateVal) {
      errorEl.textContent = 'Please select an event date.';
      dateInput.focus();
      return;
    }
    if (dateVal < dateInput.min) {
      errorEl.textContent = 'Please select today or a future date.';
      dateInput.focus();
      return;
    }
    if (!timeVal) {
      errorEl.textContent = 'Please select an event time.';
      timeInput.focus();
      return;
    }
    if (!guestsVal || guestsVal < 1) {
      errorEl.textContent = 'Please enter an estimated number of guests (at least 1).';
      guestsInput.focus();
      return;
    }
    if (!cateringRadio) {
      errorEl.textContent = 'Please select whether you need a catering quotation.';
      return;
    }

    const message = buildWhatsAppMessage();
    const waUrl = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    closeModal();
  });

  // Expose Escape handler helper
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}

/* ==================== GALLERY & MENU LIGHTBOX ==================== */
function initLightbox() {
  const lightbox = document.getElementById('lightboxModal');
  const imgEl = document.getElementById('lightboxImage');
  const captionEl = document.getElementById('lightboxCaption');
  const closeBtn = document.getElementById('lightboxClose');
  const prevBtn = document.getElementById('lightboxPrev');
  const nextBtn = document.getElementById('lightboxNext');
  const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));

  if (!lightbox) return;

  let currentIndex = 0;
  let mode = 'gallery'; // 'gallery' | 'single'

  const showGallerySlide = (index) => {
    currentIndex = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[currentIndex];
    imgEl.src = item.dataset.src;
    imgEl.alt = item.querySelector('img')?.alt || 'Die Hoenderhok Photo';
    captionEl.textContent = item.dataset.caption || '';
    prevBtn.classList.remove('is-hidden');
    nextBtn.classList.remove('is-hidden');
  };

  const openLightbox = () => {
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  };

  const closeLightbox = () => {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  };

  galleryItems.forEach((item, index) => {
    item.addEventListener('click', () => {
      mode = 'gallery';
      showGallerySlide(index);
      openLightbox();
    });
  });

  // Official Menu Poster Lightbox Triggers
  const openMenuPoster = () => {
    mode = 'single';
    imgEl.src = 'Website/MenuHoenderHok.png';
    imgEl.alt = 'Official Menu for The Rustic Chick Restaurant at Die Hoenderhok';
    captionEl.textContent = 'The Rustic Chick Restaurant at Die Hoenderhok — Official Menu';
    prevBtn.classList.add('is-hidden');
    nextBtn.classList.add('is-hidden');
    openLightbox();
  };

  const menuThumb = document.getElementById('openMenuPosterBtn');
  const menuBtn = document.getElementById('viewMenuLightboxBtn');
  if (menuBtn) menuBtn.addEventListener('click', openMenuPoster);
  if (menuThumb) {
    menuThumb.addEventListener('click', openMenuPoster);
    menuThumb.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenuPoster();
      }
    });
  }

  prevBtn.addEventListener('click', () => {
    if (mode === 'gallery') showGallerySlide(currentIndex - 1);
  });

  nextBtn.addEventListener('click', () => {
    if (mode === 'gallery') showGallerySlide(currentIndex + 1);
  });

  closeBtn.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (mode === 'gallery' && e.key === 'ArrowLeft') showGallerySlide(currentIndex - 1);
    if (mode === 'gallery' && e.key === 'ArrowRight') showGallerySlide(currentIndex + 1);
  });
}

/* ==================== INITIALIZE APP ==================== */
document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = getSASTNow().year;

  initWhatsAppContactLinks();
  initMobileDrawer();
  initMenuTabs();
  initBookingModal();
  initLightbox();

  // Live SAST hours check immediately & every 60 seconds
  updateLiveHoursWidgets();
  setInterval(updateLiveHoursWidgets, 60000);
});
