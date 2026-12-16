(() => {
  'use strict';

  const S = window.NikoStorage;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let db = S.cloneDefaults();

  const state = {
    page: 'home',
    activeSectionId: '',
    filters: {
      health: 'all',
      food: 'all',
      wish: 'all',
      care: 'all',
    },
    showDone: {
      wish: false,
      reminder: false,
    },
    modal: {
      type: '',
      id: '',
      sectionId: '',
      pendingPhotoData: '',
      removePhoto: false,
    },
    undo: {
      snapshot: null,
      timer: null,
    },
    confirmCallback: null,
    toastTimer: null,
  };

  const PAGE_META = {
    home: { title: 'Нико', backTo: 'home', backLabel: 'Домой' },
    health: { title: 'Здоровье 💙', backTo: 'home', backLabel: 'Домой', addType: 'health' },
    food: { title: 'Корма и питание 🥣', backTo: 'home', backLabel: 'Домой', addType: 'food' },
    wishlist: { title: 'Вишлист Нико 🎁', backTo: 'home', backLabel: 'Домой', addType: 'wish' },
    reminders: { title: 'Напоминания 🔔', backTo: 'home', backLabel: 'Домой', addType: 'reminder' },
    care: { title: 'Уход и активность ✨', backTo: 'home', backLabel: 'Домой', addType: 'care' },
    docs: { title: 'Документы 📁', backTo: 'home', backLabel: 'Домой', addType: 'doc' },
    sections: { title: 'Свои разделы 🧩', backTo: 'home', backLabel: 'Домой', addType: 'section' },
    sectionDetail: { title: 'Раздел', backTo: 'home', backLabel: 'Домой', addType: 'sectionItem' },
    settings: { title: 'Настройки ⚙', backTo: 'home', backLabel: 'Домой' },
  };

  const HEALTH_CATEGORIES = {
    vaccine: { label: 'Прививка', icon: '💉' },
    parasite: { label: 'Обработка', icon: '🛡️' },
    vet: { label: 'Врач', icon: '🩺' },
    analysis: { label: 'Анализы', icon: '🧪' },
    allergy: { label: 'Аллергия', icon: '⚠️' },
    other: { label: 'Другое', icon: '💙' },
  };

  const FOOD_STATUSES = {
    active: { label: 'Ест сейчас', pillClass: '' },
    good: { label: 'Подошёл', pillClass: 'blue' },
    testing: { label: 'Пробуем', pillClass: 'warn' },
    bad: { label: 'Не подошёл', pillClass: 'danger' },
  };

  const WISH_CATEGORIES = {
    treats: 'Вкусняшки',
    toys: 'Игрушки',
    gear: 'Амуниция',
    clothes: 'Одежда',
    care: 'Уход',
    other: 'Другое',
  };

  const CARE_CATEGORIES = {
    grooming: { label: 'Груминг', icon: '✂️' },
    bath: { label: 'Купание', icon: '🛁' },
    nails: { label: 'Когти', icon: '💅' },
    teeth: { label: 'Зубы', icon: '🦷' },
    walk: { label: 'Прогулка', icon: '🐾' },
    other: { label: 'Другое', icon: '✨' },
  };

  const REPEAT_LABELS = {
    none: 'Без повтора',
    weekly: 'Каждую неделю',
    '2weeks': 'Каждые 2 недели',
    monthly: 'Каждый месяц',
    '6weeks': 'Каждые 6 недель',
    '3months': 'Каждые 3 месяца',
    yearly: 'Раз в год',
  };

  const DAILY_ITEMS = [
    { key: 'breakfast', label: '🌅 Завтрак' },
    { key: 'dinner', label: '🌙 Ужин' },
    { key: 'walk1', label: '🐾 Утро' },
    { key: 'walk2', label: '🌆 Вечер' },
    { key: 'care', label: '✨ Уход' },
  ];

  const REMINDER_PRESETS = [
    { label: '🛡️ Клещи (1 мес)', title: 'Обработка от клещей', repeat: 'monthly', days: 30, category: 'health' },
    { label: '💊 Глисты (3 мес)', title: 'Обработка от гельминтов', repeat: '3months', days: 90, category: 'health' },
    { label: '💉 Прививка (1 год)', title: 'Ежегодная вакцинация', repeat: 'yearly', days: 365, category: 'health' },
    { label: '✂️ Груминг (6 нед)', title: 'Груминг / тримминг', repeat: '6weeks', days: 42, category: 'grooming' },
    { label: '💅 Когти (2 нед)', title: 'Подстричь когти', repeat: '2weeks', days: 14, category: 'grooming' },
  ];

  const QUICK_ADD_TILES = [
    { type: 'reminder', icon: '🔔', title: 'Напоминание', sub: 'Обработка, приём, дело', tint: 'tint-green' },
    { type: 'weight', icon: '⚖️', title: 'Записать вес', sub: 'Обновить график', tint: 'tint-blue' },
    { type: 'health', icon: '💉', title: 'Здоровье', sub: 'Прививка, врач, анализы', tint: 'tint-blue' },
    { type: 'food', icon: '🥣', title: 'Корм / лакомство', sub: 'Состав и реакция', tint: 'tint-pink' },
    { type: 'wish', icon: '🎁', title: 'В вишлист', sub: 'Покупки для Нико', tint: 'tint-yellow' },
    { type: 'care', icon: '✂️', title: 'Уход', sub: 'Груминг, ванна, прогулка', tint: 'tint-green' },
    { type: 'doc', icon: '📁', title: 'Документ', sub: 'Паспорт, скан, справка', tint: 'tint-pink' },
    { type: 'section', icon: '🧩', title: 'Свой раздел', sub: 'Новый личный блок', tint: 'tint-yellow' },
  ];

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function plural(n, [one, few, many]) {
    const abs = Math.abs(Number(n) || 0) % 100;
    const n1 = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }

  function parseIsoDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null;
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatIso(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDays(iso, days) {
    const base = parseIsoDate(iso) || new Date();
    base.setDate(base.getDate() + days);
    return formatIso(base);
  }

  function addRecurrenceDate(iso, repeat) {
    const dt = parseIsoDate(iso) || new Date();
    if (repeat === 'weekly') {
      dt.setDate(dt.getDate() + 7);
    } else if (repeat === '2weeks') {
      dt.setDate(dt.getDate() + 14);
    } else if (repeat === '6weeks') {
      dt.setDate(dt.getDate() + 42);
    } else if (repeat === 'monthly' || repeat === '3months') {
      const months = repeat === '3months' ? 3 : 1;
      const targetDay = dt.getDate();
      dt.setDate(1);
      dt.setMonth(dt.getMonth() + months);
      const maxDays = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
      dt.setDate(Math.min(targetDay, maxDays));
    } else if (repeat === 'yearly') {
      const targetDay = dt.getDate();
      dt.setDate(1);
      dt.setFullYear(dt.getFullYear() + 1);
      const maxDays = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
      dt.setDate(Math.min(targetDay, maxDays));
    }
    return formatIso(dt);
  }

  function formatRuDate(iso) {
    const dt = parseIsoDate(iso);
    if (!dt) return '';
    return dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function diffFromTodayDays(iso) {
    const dt = parseIsoDate(iso);
    if (!dt) return null;
    const today = parseIsoDate(S.todayIso());
    return Math.round((dt - today) / 86400000);
  }

  function relativeDue(iso) {
    if (!iso) return null;
    const diff = diffFromTodayDays(iso);
    if (diff === null) return null;
    if (diff < 0) {
      const d = Math.abs(diff);
      return { label: `Просрочено ${d} ${plural(d, ['день', 'дня', 'дней'])}`, cls: 'danger', diff };
    }
    if (diff === 0) return { label: 'Сегодня', cls: 'warn', diff };
    if (diff === 1) return { label: 'Завтра', cls: 'warn', diff };
    if (diff <= 7) return { label: `Через ${diff} ${plural(diff, ['день', 'дня', 'дней'])}`, cls: 'blue', diff };
    return { label: formatRuDate(iso), cls: 'blue', diff };
  }

  function daysSince(iso) {
    const diff = diffFromTodayDays(iso);
    if (diff === null) return '—';
    if (diff === 0) return 'Сегодня';
    if (diff === -1) return 'Вчера';
    if (diff < -1) {
      const d = Math.abs(diff);
      return `${d} ${plural(d, ['день', 'дня', 'дней'])} назад`;
    }
    return formatRuDate(iso);
  }

  function computeAge(birthdayIso) {
    const birth = parseIsoDate(birthdayIso);
    if (!birth) return null;
    const now = new Date();
    if (birth > now) return null;
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    if (now.getDate() < birth.getDate()) months -= 1;
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const isBirthdayToday =
      birth.getDate() === now.getDate() && birth.getMonth() === now.getMonth();

    const parts = [];
    if (years > 0) parts.push(`${years} ${plural(years, ['год', 'года', 'лет'])}`);
    if (months > 0) parts.push(`${months} мес.`);
    if (parts.length === 0) parts.push('меньше месяца');
    return { text: parts.join(' '), isBirthdayToday };
  }

  function fallbackPortraitSvg() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f2f9ff"/>
          <stop offset="100%" stop-color="#cae5fb"/>
        </linearGradient>
      </defs>
      <rect width="240" height="280" rx="34" fill="url(#g)"/>
      <circle cx="120" cy="116" r="64" fill="#ffffff" opacity="0.52"/>
      <g transform="translate(16,12) scale(0.41)">
        <path d="M168 412 C168 352 204 330 256 330 C308 330 344 352 344 412 C344 426 330 434 256 434 C182 434 168 426 168 412 Z" fill="#ffffff"/>
        <path d="M188 356 Q256 382 324 356 L332 378 Q256 406 180 378 Z" fill="#2573c4"/>
        <path d="M256 426 C256 426 235 412 235 399 C235 391 242 386 249 386 C253 386 255 388 256 391 C257 388 259 386 263 386 C270 386 277 391 277 399 C277 412 256 426 256 426 Z" fill="#ffd25a"/>
        <path d="M150 226 C135 162 146 106 174 100 C198 96 218 144 224 190 Z" fill="#ffffff"/>
        <path d="M362 226 C377 162 366 106 338 100 C314 96 294 144 288 190 Z" fill="#ffffff"/>
        <path d="M161 208 C153 166 159 124 176 118 C191 114 205 148 210 184 Z" fill="#ffafb9"/>
        <path d="M351 208 C359 166 353 124 336 118 C321 114 307 148 302 184 Z" fill="#ffafb9"/>
        <path d="M256 146 C296 146 330 166 344 198 C365 206 376 226 368 246 C378 266 370 292 349 304 C340 330 316 352 286 360 C272 365 240 365 226 360 C196 352 172 330 163 304 C142 292 134 266 144 246 C136 226 147 206 168 198 C182 166 216 146 256 146 Z" fill="#ffffff"/>
        <ellipse cx="182" cy="284" rx="19" ry="11" fill="#ff9fb2" opacity="0.28"/>
        <ellipse cx="330" cy="284" rx="19" ry="11" fill="#ff9fb2" opacity="0.28"/>
        <circle cx="209" cy="244" r="15.5" fill="#172436"/>
        <circle cx="203.5" cy="238" r="5.2" fill="#ffffff"/>
        <circle cx="303" cy="244" r="15.5" fill="#172436"/>
        <circle cx="297.5" cy="238" r="5.2" fill="#ffffff"/>
        <path d="M236 278 C236 266 276 266 276 278 C276 290 264 298 256 298 C248 298 236 290 236 278 Z" fill="#182435"/>
        <path d="M256 298 L256 310 M235 313 Q246 324 256 310 Q266 324 277 313" fill="none" stroke="#2c3e55" stroke-width="4.2" stroke-linecap="round"/>
      </g>
      <text x="120" y="218" font-size="13.5" fill="#23649e" text-anchor="middle" font-weight="700" font-family="-apple-system,Arial,sans-serif">Добавь фото Нико</text>
    </svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === 'dark' || theme === 'light') {
      root.dataset.theme = theme;
    } else {
      delete root.dataset.theme;
    }
    const prefersDark =
      theme === 'dark' ||
      (theme === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const meta = $('#themeColorMeta');
    if (meta) {
      meta.setAttribute('content', prefersDark ? '#2768a8' : '#4b9de5');
    }
  }

  function persist(shouldRender = true) {
    const res = S.saveDB(db);
    if (!res.ok) {
      showToast('Не удалось сохранить в память устройства');
    }
    if (shouldRender) render();
  }

  function showUndoFromSnapshot(snapshot, message) {
    state.undo.snapshot = snapshot;
    showToast(message, () => {
      if (!state.undo.snapshot) return;
      try {
        db = S.normalizeDb(JSON.parse(state.undo.snapshot));
        state.undo.snapshot = null;
        persist();
        showToast('Изменение отменено');
      } catch {
        showToast('Не удалось отменить');
      }
    });
  }

  function captureUndo(message) {
    showUndoFromSnapshot(JSON.stringify(db), message);
  }

  function showToast(message, onUndo = null) {
    const toast = $('#toast');
    const textEl = $('#toastText');
    const undoBtn = $('#toastUndoBtn');
    clearTimeout(state.toastTimer);
    textEl.textContent = message;
    if (typeof onUndo === 'function') {
      undoBtn.hidden = false;
      undoBtn.onclick = () => {
        toast.classList.remove('show');
        clearTimeout(state.toastTimer);
        onUndo();
      };
    } else {
      undoBtn.hidden = true;
      undoBtn.onclick = null;
    }
    toast.classList.add('show');
    state.toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      state.undo.snapshot = null;
    }, onUndo ? 5000 : 2800);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('show');
    el.setAttribute('aria-hidden', 'true');
  }

  function openConfirm(title, message, onAccept) {
    $('#confirmTitle').textContent = title;
    $('#confirmMessage').textContent = message;
    state.confirmCallback = onAccept;
    openModal('confirmModalBack');
  }

  function openLightbox(src, caption = '') {
    if (!src) return;
    $('#lightboxImg').src = src;
    $('#lightboxCaption').textContent = caption;
    openModal('lightbox');
  }

  function go(page, sectionId = '') {
    if (page === 'sectionDetail' && sectionId) {
      state.activeSectionId = sectionId;
    }
    if (!PAGE_META[page]) page = 'home';
    state.page = page;
    $('#appShell').dataset.activePage = page;

    $$('.page').forEach((el) => el.classList.remove('active'));
    const targetPage = document.getElementById(`${page}Page`);
    if (targetPage) targetPage.classList.add('active');

    $$('.nav[data-page]').forEach((btn) => {
      const active =
        btn.dataset.page === page ||
        (page === 'sectionDetail' && btn.dataset.page === 'home');
      btn.classList.toggle('active', active);
    });

    renderSubHeader();
    renderActivePage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderSubHeader() {
    const page = state.page;
    const meta = PAGE_META[page] || PAGE_META.home;
    let title = meta.title;
    let addActionAttr = '';

    if (page === 'sectionDetail') {
      const sec = db.sections.find((s) => s.id === state.activeSectionId);
      title = sec ? `${sec.emoji} ${sec.title}` : 'Раздел';
      addActionAttr = 'data-action="add-section-item"';
    } else if (meta.addType) {
      addActionAttr = `data-action="add" data-type="${meta.addType}"`;
    }

    $('#subBackLabel').textContent = meta.backLabel || 'Домой';
    $('#subTitle').textContent = title;

    const actions = [];
    if (page === 'health') {
      actions.push('<button type="button" class="action" data-action="open-vet" aria-label="Вет-карта">🩺</button>');
    }
    if (addActionAttr) {
      actions.push(`<button type="button" class="action" ${addActionAttr} aria-label="Добавить">＋</button>`);
    }
    $('#subActions').innerHTML = actions.join('');
  }

  function renderHero() {
    const p = db.profile;
    $('#heroTitle').innerHTML = `Привет,<br>${esc(p.name || 'Нико')} 🐾`;
    $('#heroBreed').textContent = p.breed || 'Любимый питомец';

    const badges = [];
    if (p.sex) badges.push(p.sex);
    const age = computeAge(p.birthday);
    if (age) {
      badges.push(age.isBirthdayToday ? `🎂 Сегодня ДР! (${age.text})` : `🎂 ${age.text}`);
    }
    if (p.chip) badges.push('🪪 Чип');
    $('#heroMeta').innerHTML = badges
      .map((b) => `<span class="hero-badge">${esc(b)}</span>`)
      .join('');

    const photoData = S.getPhoto(p.photoId);
    const photoEl = $('#dogPhoto');
    photoEl.src = photoData || fallbackPortraitSvg();
    photoEl.dataset.hasPhoto = photoData ? '1' : '';
  }

  function renderHome() {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    $('#installBanner').hidden = isStandalone || db.settings.installBannerDismissed;

    // Quickstats
    const latestWeight = getLatestWeight();
    const weightText = latestWeight ? S.formatWeightText(latestWeight.kg) : (db.profile.weight || '—');
    $('#weightStat').textContent = weightText;

    const healthCount = db.health.length;
    const vaccineCount = db.health.filter((x) => x.category === 'vaccine' || /привив|вакцин/i.test(x.title)).length;
    $('#vaccineStat').textContent = vaccineCount > 0
      ? `${vaccineCount} ${plural(vaccineCount, ['прививка', 'прививки', 'прививок'])}`
      : (healthCount > 0 ? `${healthCount} ${plural(healthCount, ['запись', 'записи', 'записей'])}` : '—');

    const openWishes = db.wishes.filter((x) => !x.done).length;
    $('#wishStat').textContent = `${openWishes} ${plural(openWishes, ['покупка', 'покупки', 'покупок'])}`;

    // Daily Care
    const today = S.todayIso();
    const todayObj = db.daily[today] || {};
    $('#dailyDateLabel').textContent = new Date().toLocaleDateString('ru-RU', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    $('#dailyStrip').innerHTML = DAILY_ITEMS.map((item) => {
      const done = Boolean(todayObj[item.key]);
      return `<button type="button" class="daily-chip ${done ? 'is-done' : ''}" data-action="toggle-daily" data-key="${item.key}">
        <span>${done ? '✓' : '○'}</span>
        <span>${item.label}</span>
      </button>`;
    }).join('');

    const weekDots = [];
    for (let i = 6; i >= 0; i -= 1) {
      const iso = addDays(today, -i);
      const dayLog = db.daily[iso] || {};
      const count = DAILY_ITEMS.filter((it) => dayLog[it.key]).length;
      const cls = count >= 4 ? 'full' : count > 0 ? 'partial' : '';
      const dt = parseIsoDate(iso);
      const dayLabel = dt ? dt.toLocaleDateString('ru-RU', { weekday: 'narrow' }) : '';
      weekDots.push(`<div class="day-dot ${cls}" title="${esc(iso)}: ${count}/${DAILY_ITEMS.length}"><i></i><span>${esc(dayLabel)}</span></div>`);
    }
    $('#dailyWeekDots').innerHTML = weekDots.join('');

    // Home Reminders (top 3 sorted by due date)
    const activeReminders = getSortedReminders().filter((r) => !r.done).slice(0, 3);
    $('#homeReminders').innerHTML = activeReminders.length
      ? activeReminders.map((r) => {
          const due = relativeDue(r.date);
          const subParts = [];
          if (due) subParts.push(due.label);
          if (r.repeat && r.repeat !== 'none') subParts.push(REPEAT_LABELS[r.repeat]);
          if (r.note) subParts.push(r.note);
          return `<div class="glass reminder">
            <div class="rem-icon">${due && due.diff !== null && due.diff <= 0 ? '⏰' : '🔔'}</div>
            <div class="rem-body">
              <b>${esc(r.title)}</b>
              <p>${esc(subParts.join(' · ') || 'Без срока')}</p>
            </div>
            <button type="button" class="check-circle" data-action="toggle-done" data-key="reminders" data-id="${esc(r.id)}" aria-label="Выполнить">✓</button>
          </div>`;
        }).join('')
      : '<div class="glass empty"><span>🌤️</span>На сегодня всё спокойно. Можно просто обниматься.</div>';

    // Home Tiles (core + custom sections + add tile)
    const coreTiles = [
      {
        page: 'health',
        icon: '♡',
        title: 'Здоровье',
        sub: db.health.length ? `${db.health.length} ${plural(db.health.length, ['запись', 'записи', 'записей'])}` : 'Прививки, врачи, вес',
        tint: 'tint-blue',
      },
      {
        page: 'food',
        icon: '🥣',
        title: 'Корма',
        sub: db.foods.length ? `${db.foods.length} ${plural(db.foods.length, ['позиция', 'позиции', 'позиций'])}` : 'Рацион и реакции',
        tint: 'tint-pink',
      },
      {
        page: 'wishlist',
        icon: '🎁',
        title: 'Вишлист',
        sub: openWishes ? `${openWishes} в планах` : 'Покупки для Нико',
        tint: 'tint-yellow',
      },
      {
        page: 'reminders',
        icon: '🔔',
        title: 'Напоминания',
        sub: activeReminders.length ? `${db.reminders.filter((x) => !x.done).length} активных` : 'График и календарь',
        tint: 'tint-green',
      },
      {
        page: 'care',
        icon: '✂️',
        title: 'Уход',
        sub: db.care.length ? `${db.care.length} ${plural(db.care.length, ['событие', 'события', 'событий'])}` : 'Груминг, купание, когти',
        tint: 'tint-blue',
      },
      {
        page: 'docs',
        icon: '📁',
        title: 'Документы',
        sub: db.docs.length ? `${db.docs.length} ${plural(db.docs.length, ['документ', 'документа', 'документов'])}` : 'Паспорт и анализы',
        tint: 'tint-pink',
      },
    ];

    const customTiles = db.sections.map((sec) => `
      <button type="button" class="glass tile ${esc(sec.tint || 'tint-green')}" data-action="open-section" data-id="${esc(sec.id)}">
        <span class="tile-icon">${esc(sec.emoji || '🧩')}</span>
        <b>${esc(sec.title)}</b>
        <small>${sec.items.length ? `${sec.items.length} ${plural(sec.items.length, ['запись', 'записи', 'записей'])}` : (esc(sec.description) || 'Личный раздел')}</small>
        <span class="arrow">↗</span>
      </button>
    `).join('');

    const coreHtml = coreTiles.map((t) => `
      <button type="button" class="glass tile ${t.tint}" data-page="${t.page}">
        <span class="tile-icon">${t.icon}</span>
        <b>${esc(t.title)}</b>
        <small>${esc(t.sub)}</small>
        <span class="arrow">↗</span>
      </button>
    `).join('');

    const addSectionTile = `
      <button type="button" class="glass tile tint-green" data-page="sections">
        <span class="tile-icon">＋</span>
        <b>Свои разделы</b>
        <small>${db.sections.length ? 'Управлять разделами' : 'Создай любой блок'}</small>
        <span class="arrow">↗</span>
      </button>
    `;

    $('#homeTiles').innerHTML = coreHtml + customTiles + addSectionTile;

    $('#homeNote').textContent =
      db.notes || 'Здесь можно хранить наблюдения, смешные привычки и всё, что хочется не забыть. Нажми, чтобы изменить.';
  }

  function getLatestWeight() {
    if (!db.weights.length) return null;
    const sorted = [...db.weights].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return sorted[0];
  }

  function renderWeightChartCard() {
    const sorted = [...db.weights].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const latest = sorted.length ? sorted[sorted.length - 1] : null;
    const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;

    let deltaHtml = 'Нажми «Записать вес», чтобы вести историю';
    if (latest && prev) {
      const diff = Math.round((latest.kg - prev.kg) * 100) / 100;
      const sign = diff > 0 ? '+' : '';
      deltaHtml = `${sign}${String(diff).replace('.', ',')} кг с ${formatRuDate(prev.date)}`;
    } else if (latest) {
      deltaHtml = `Записано ${formatRuDate(latest.date)}`;
    }

    let svgHtml = '';
    if (sorted.length >= 2) {
      const pts = sorted.slice(-10);
      const w = 320;
      const h = 72;
      const padX = 14;
      const padY = 12;
      const kgs = pts.map((p) => p.kg);
      const minKg = Math.min(...kgs);
      const maxKg = Math.max(...kgs);
      const span = Math.max(0.2, maxKg - minKg);

      const coords = pts.map((p, idx) => {
        const x = padX + (idx / (pts.length - 1)) * (w - padX * 2);
        const y = h - padY - ((p.kg - minKg) / span) * (h - padY * 2);
        return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, kg: p.kg };
      });

      const linePts = coords.map((c) => `${c.x},${c.y}`).join(' ');
      const areaPts = `${coords[0].x},${h} ${linePts} ${coords[coords.length - 1].x},${h}`;
      const dots = coords
        .map((c, idx) => `<circle cx="${c.x}" cy="${c.y}" r="${idx === coords.length - 1 ? 4.5 : 3}" fill="${idx === coords.length - 1 ? '#246db5' : '#4b9de5'}" stroke="#fff" stroke-width="1.5"/>`)
        .join('');

      svgHtml = `<svg class="sparkline-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">
        <defs>
          <linearGradient id="wGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4b9de5" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#4b9de5" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <polygon points="${areaPts}" fill="url(#wGrad)"/>
        <polyline points="${linePts}" fill="none" stroke="#4b9de5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        ${dots}
      </svg>`;
    }

    const displayKg = latest ? S.formatWeightText(latest.kg) : (db.profile.weight || '—');
    return `<div class="glass weight-card">
      <div class="weight-top">
        <div>
          <span class="subtle">⚖️ Вес Нико</span>
          <div class="weight-val">${esc(displayKg)}</div>
          <div class="weight-delta">${esc(deltaHtml)}</div>
        </div>
        <button type="button" class="action" data-action="add" data-type="weight">＋ Записать вес</button>
      </div>
      ${svgHtml}
    </div>`;
  }

  function renderFilterChips(containerId, filterKey, options) {
    const activeVal = state.filters[filterKey];
    $(`#${containerId}`).innerHTML = options
      .map(([val, label]) => `<button type="button" class="chip ${activeVal === val ? 'active' : ''}" data-action="filter" data-filter-key="${filterKey}" data-val="${esc(val)}">${esc(label)}</button>`)
      .join('');
  }

  function renderHealth() {
    const p = db.profile;
    $('#healthAlertBanner').innerHTML = p.allergies
      ? `<div class="alert-banner">
          <div><b>⚠️ Аллергии и важное:</b> ${esc(p.allergies)}</div>
          <button type="button" class="action" data-action="open-vet">Вет-карта</button>
        </div>`
      : '';

    $('#weightChartCard').innerHTML = renderWeightChartCard();

    renderFilterChips('healthFilterBar', 'health', [
      ['all', 'Все'],
      ['vaccine', '💉 Прививки'],
      ['parasite', '🛡️ Обработки'],
      ['vet', '🩺 Врачи'],
      ['analysis', '🧪 Анализы'],
      ['allergy', '⚠️ Аллергии'],
    ]);

    const filter = state.filters.health;
    const items = db.health
      .filter((x) => filter === 'all' || x.category === filter)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    $('#healthList').innerHTML = items.length
      ? items.map((x) => {
          const cat = HEALTH_CATEGORIES[x.category] || HEALTH_CATEGORIES.other;
          const img = S.getPhoto(x.photoId);
          const nextDue = x.nextDate ? relativeDue(x.nextDate) : null;
          return `<div class="glass item">
            ${img
              ? `<img class="food-img" src="${img}" alt="${esc(x.title)}" data-action="lightbox" data-src="${img}" data-caption="${esc(x.title)}">`
              : `<div class="item-icon">${cat.icon}</div>`}
            <div class="item-main">
              <div class="item-head">
                <div class="item-title">${esc(x.title)}</div>
              </div>
              <div class="item-meta">
                <span class="pill blue">${esc(cat.label)}</span>
                ${x.date ? `<span class="pill">${esc(formatRuDate(x.date))}</span>` : ''}
                ${x.clinic ? `<span class="pill">${esc(x.clinic)}</span>` : ''}
                ${nextDue ? `<span class="pill ${nextDue.cls}">След.: ${esc(nextDue.label)}</span>` : ''}
              </div>
              ${x.note ? `<p class="item-note">${esc(x.note)}</p>` : ''}
              <div class="item-actions">
                ${x.nextDate ? `<button type="button" class="mini-btn" data-action="ics" data-title="${esc(x.title)}" data-date="${esc(x.nextDate)}" data-note="${esc(x.note || x.clinic || '')}">📅 В календарь</button>` : ''}
                <button type="button" class="mini-btn" data-action="edit" data-type="health" data-id="${esc(x.id)}">✎ Изменить</button>
                <button type="button" class="mini-btn danger-btn" data-action="delete" data-key="health" data-id="${esc(x.id)}">Удалить</button>
              </div>
            </div>
          </div>`;
        }).join('')
      : '<div class="glass empty"><span>💙</span>Пока нет записей в этом фильтре. Добавь прививку, обработку или визит к врачу.</div>';
  }

  function renderFood() {
    renderFilterChips('foodFilterBar', 'food', [
      ['all', 'Все'],
      ['active', '✅ Ест сейчас'],
      ['good', '👍 Подошёл'],
      ['testing', '🧪 Пробуем'],
      ['bad', '⚠️ Не подошёл'],
    ]);

    const filter = state.filters.food;
    const items = db.foods.filter((x) => filter === 'all' || x.status === filter);

    $('#foodList').innerHTML = items.length
      ? items.map((x) => {
          const st = FOOD_STATUSES[x.status] || FOOD_STATUSES.active;
          const img = S.getPhoto(x.photoId);
          const stars = '★'.repeat(Math.max(1, Math.min(5, Number(x.rating) || 5)));
          return `<div class="glass item">
            ${img
              ? `<img class="food-img" src="${img}" alt="${esc(x.title)}" data-action="lightbox" data-src="${img}" data-caption="${esc(x.title)}">`
              : `<div class="item-icon">🥣</div>`}
            <div class="item-main">
              <div class="item-head">
                <div class="item-title">${esc(x.title)}</div>
              </div>
              <div class="item-meta">
                <span class="pill ${st.pillClass}">${esc(st.label)}</span>
                <span class="pill warn">${stars}</span>
                ${x.portion ? `<span class="pill blue">${esc(x.portion)}</span>` : ''}
              </div>
              ${x.note ? `<p class="item-note">${esc(x.note)}</p>` : ''}
              <div class="item-actions">
                ${x.url ? `<a class="mini-btn" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Купить ↗</a>` : ''}
                <button type="button" class="mini-btn" data-action="edit" data-type="food" data-id="${esc(x.id)}">✎ Изменить</button>
                <button type="button" class="mini-btn danger-btn" data-action="delete" data-key="foods" data-id="${esc(x.id)}">Удалить</button>
              </div>
            </div>
          </div>`;
        }).join('')
      : '<div class="glass empty"><span>🥣</span>Корма не добавлены. Сохраняй бренд, граммовку и реакцию Нико.</div>';
  }

  function renderWishlist() {
    const active = db.wishes.filter((x) => !x.done);
    const done = db.wishes.filter((x) => x.done);
    const totalSum = active.reduce((acc, x) => {
      const n = parseFloat(String(x.price || '').replace(/[^\d.]/g, ''));
      return acc + (Number.isFinite(n) ? n : 0);
    }, 0);

    $('#wishSummary').innerHTML = `<div class="summary-strip">
      <div class="glass summary-pill"><small>В планах</small><b>${active.length}</b></div>
      <div class="glass summary-pill"><small>Куплено</small><b>${done.length}</b></div>
      <div class="glass summary-pill"><small>Бюджет</small><b>${totalSum > 0 ? `~${Math.round(totalSum).toLocaleString('ru-RU')} ₽` : '—'}</b></div>
    </div>`;

    renderFilterChips('wishFilterBar', 'wish', [
      ['all', 'Все'],
      ['high', '🔥 Срочно'],
      ['treats', 'Вкусняшки'],
      ['toys', 'Игрушки'],
      ['gear', 'Амуниция'],
      ['clothes', 'Одежда'],
      ['care', 'Уход'],
    ]);

    const filter = state.filters.wish;
    const filteredActive = active.filter((x) => {
      if (filter === 'all') return true;
      if (filter === 'high') return x.priority === 'high';
      return x.category === filter;
    });

    const renderWishItem = (x) => {
      const img = S.getPhoto(x.photoId);
      const catLabel = WISH_CATEGORIES[x.category] || 'Другое';
      const priceClean = String(x.price || '').trim();
      return `<div class="glass item ${x.done ? 'is-done' : ''}">
        ${img
          ? `<img class="food-img" src="${img}" alt="${esc(x.title)}" data-action="lightbox" data-src="${img}" data-caption="${esc(x.title)}">`
          : `<div class="item-icon">${x.done ? '✅' : '🎁'}</div>`}
        <div class="item-main">
          <div class="item-head">
            <div class="item-title">${esc(x.title)}</div>
          </div>
          <div class="item-meta">
            <span class="pill blue">${esc(catLabel)}</span>
            ${x.priority === 'high' ? '<span class="pill danger">🔥 Срочно</span>' : ''}
            ${priceClean ? `<span class="pill">${esc(priceClean)} ₽</span>` : ''}
          </div>
          ${x.note ? `<p class="item-note">${esc(x.note)}</p>` : ''}
          <div class="item-actions">
            <button type="button" class="mini-btn" data-action="toggle-done" data-key="wishes" data-id="${esc(x.id)}">${x.done ? '↩ Вернуть' : '✓ Куплено'}</button>
            ${x.url ? `<a class="mini-btn" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Открыть ↗</a>` : ''}
            <button type="button" class="mini-btn" data-action="edit" data-type="wish" data-id="${esc(x.id)}">✎</button>
            <button type="button" class="mini-btn danger-btn" data-action="delete" data-key="wishes" data-id="${esc(x.id)}">Удалить</button>
          </div>
        </div>
      </div>`;
    };

    $('#wishlistList').innerHTML = filteredActive.length
      ? filteredActive.map(renderWishItem).join('')
      : '<div class="glass empty"><span>🎁</span>Список покупок пуст в этом фильтре.</div>';

    $('#wishlistDoneWrap').innerHTML = done.length
      ? `<button type="button" class="done-toggle" data-action="toggle-done-group" data-group="wish">
          <span>Купленное (${done.length})</span>
          <span>${state.showDone.wish ? '▾' : '▸'}</span>
        </button>
        ${state.showDone.wish ? done.map(renderWishItem).join('') : ''}`
      : '';
  }

  function getSortedReminders() {
    return [...db.reminders].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return String(a.date).localeCompare(String(b.date));
    });
  }

  function renderReminders() {
    $('#reminderPresets').innerHTML = REMINDER_PRESETS.map((p, idx) =>
      `<button type="button" class="preset-btn" data-action="preset-reminder" data-preset="${idx}">${esc(p.label)}</button>`
    ).join('');

    const sorted = getSortedReminders();
    const active = sorted.filter((x) => !x.done);
    const done = sorted.filter((x) => x.done);

    const renderRemItem = (x) => {
      const due = relativeDue(x.date);
      return `<div class="glass item ${x.done ? 'is-done' : ''}">
        <button type="button" class="check-circle ${x.done ? 'is-done' : ''}" data-action="toggle-done" data-key="reminders" data-id="${esc(x.id)}" aria-label="Отметить">${x.done ? '✓' : ''}</button>
        <div class="item-main">
          <div class="item-title">${esc(x.title)}</div>
          <div class="item-meta">
            ${due ? `<span class="pill ${due.cls}">${esc(due.label)}</span>` : '<span class="pill">Без даты</span>'}
            ${x.repeat && x.repeat !== 'none' ? `<span class="pill blue">↻ ${esc(REPEAT_LABELS[x.repeat] || x.repeat)}</span>` : ''}
          </div>
          ${x.note ? `<p class="item-note">${esc(x.note)}</p>` : ''}
          <div class="item-actions">
            ${x.date ? `<button type="button" class="mini-btn" data-action="ics" data-title="${esc(x.title)}" data-date="${esc(x.date)}" data-repeat="${esc(x.repeat || 'none')}" data-note="${esc(x.note || '')}">📅 В Календарь</button>` : ''}
            <button type="button" class="mini-btn" data-action="edit" data-type="reminder" data-id="${esc(x.id)}">✎ Изменить</button>
            <button type="button" class="mini-btn danger-btn" data-action="delete" data-key="reminders" data-id="${esc(x.id)}">Удалить</button>
          </div>
        </div>
      </div>`;
    };

    $('#reminderList').innerHTML = active.length
      ? active.map(renderRemItem).join('')
      : '<div class="glass empty"><span>🔔</span>Нет активных напоминаний. Выбери шаблон сверху или создай своё.</div>';

    $('#reminderDoneWrap').innerHTML = done.length
      ? `<button type="button" class="done-toggle" data-action="toggle-done-group" data-group="reminder">
          <span>Выполненные (${done.length})</span>
          <span>${state.showDone.reminder ? '▾' : '▸'}</span>
        </button>
        ${state.showDone.reminder ? done.map(renderRemItem).join('') : ''}`
      : '';
  }

  function latestCareByCategory(cat) {
    const hits = db.care
      .filter((x) => x.category === cat && x.date)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return hits.length ? daysSince(hits[0].date) : '—';
  }

  function renderCare() {
    $('#careSummary').innerHTML = `<div class="summary-strip">
      <div class="glass summary-pill"><small>✂️ Груминг</small><b>${esc(latestCareByCategory('grooming'))}</b></div>
      <div class="glass summary-pill"><small>🛁 Купание</small><b>${esc(latestCareByCategory('bath'))}</b></div>
      <div class="glass summary-pill"><small>💅 Когти</small><b>${esc(latestCareByCategory('nails'))}</b></div>
    </div>`;

    renderFilterChips('careFilterBar', 'care', [
      ['all', 'Все'],
      ['grooming', '✂️ Груминг'],
      ['bath', '🛁 Купание'],
      ['nails', '💅 Когти'],
      ['teeth', '🦷 Зубы'],
      ['walk', '🐾 Прогулка'],
      ['other', '✨ Другое'],
    ]);

    const filter = state.filters.care;
    const items = db.care
      .filter((x) => filter === 'all' || x.category === filter)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    $('#careList').innerHTML = items.length
      ? items.map((x) => {
          const cat = CARE_CATEGORIES[x.category] || CARE_CATEGORIES.other;
          const img = S.getPhoto(x.photoId);
          return `<div class="glass item">
            ${img
              ? `<img class="food-img" src="${img}" alt="${esc(x.title)}" data-action="lightbox" data-src="${img}" data-caption="${esc(x.title)}">`
              : `<div class="item-icon">${cat.icon}</div>`}
            <div class="item-main">
              <div class="item-title">${esc(x.title)}</div>
              <div class="item-meta">
                <span class="pill blue">${esc(cat.label)}</span>
                ${x.date ? `<span class="pill">${esc(daysSince(x.date))} · ${esc(formatRuDate(x.date))}</span>` : ''}
              </div>
              ${x.note ? `<p class="item-note">${esc(x.note)}</p>` : ''}
              <div class="item-actions">
                <button type="button" class="mini-btn" data-action="edit" data-type="care" data-id="${esc(x.id)}">✎ Изменить</button>
                <button type="button" class="mini-btn danger-btn" data-action="delete" data-key="care" data-id="${esc(x.id)}">Удалить</button>
              </div>
            </div>
          </div>`;
        }).join('')
      : '<div class="glass empty"><span>✨</span>История ухода пуста. Фиксируй тримминг, ванну, стрижку когтей и прогулки.</div>';
  }

  function renderDocs() {
    const items = [...db.docs].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    $('#docsList').innerHTML = items.length
      ? items.map((x) => {
          const img = S.getPhoto(x.photoId);
          return `<div class="glass item">
            ${img
              ? `<img class="food-img" src="${img}" alt="${esc(x.title)}" data-action="lightbox" data-src="${img}" data-caption="${esc(x.title)}">`
              : '<div class="item-icon">📄</div>'}
            <div class="item-main">
              <div class="item-title">${esc(x.title)}</div>
              <div class="item-meta">
                ${x.docNumber ? `<span class="pill blue">№ ${esc(x.docNumber)}</span>` : ''}
                ${x.date ? `<span class="pill">${esc(formatRuDate(x.date))}</span>` : ''}
              </div>
              ${x.note ? `<p class="item-note">${esc(x.note)}</p>` : ''}
              <div class="item-actions">
                ${x.docNumber ? `<button type="button" class="mini-btn" data-action="copy" data-copy="${esc(x.docNumber)}">Копировать №</button>` : ''}
                ${img ? `<button type="button" class="mini-btn" data-action="lightbox" data-src="${img}" data-caption="${esc(x.title)}">Открыть фото</button>` : ''}
                ${x.url ? `<a class="mini-btn" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Файл ↗</a>` : ''}
                <button type="button" class="mini-btn" data-action="edit" data-type="doc" data-id="${esc(x.id)}">✎</button>
                <button type="button" class="mini-btn danger-btn" data-action="delete" data-key="docs" data-id="${esc(x.id)}">Удалить</button>
              </div>
            </div>
          </div>`;
        }).join('')
      : '<div class="glass empty"><span>📁</span>Документы ещё не добавлены. Сохраняй фото ветпаспорта, справок и анализов.</div>';
  }

  function renderSections() {
    $('#customList').innerHTML = db.sections.length
      ? db.sections.map((sec) => `
        <div class="glass item">
          <div class="item-icon">${esc(sec.emoji || '🧩')}</div>
          <div class="item-main">
            <div class="item-title">${esc(sec.title)}</div>
            <div class="item-meta">
              <span class="pill blue">${sec.items.length} ${plural(sec.items.length, ['запись', 'записи', 'записей'])}</span>
            </div>
            ${sec.description ? `<p class="item-note">${esc(sec.description)}</p>` : ''}
            <div class="item-actions">
              <button type="button" class="mini-btn" data-action="open-section" data-id="${esc(sec.id)}">Открыть ↗</button>
              <button type="button" class="mini-btn" data-action="edit" data-type="section" data-id="${esc(sec.id)}">✎ Изменить</button>
              <button type="button" class="mini-btn danger-btn" data-action="delete-section" data-id="${esc(sec.id)}">Удалить</button>
            </div>
          </div>
        </div>
      `).join('')
      : '<div class="glass empty"><span>🧩</span>Своих разделов пока нет. Например: «Команды», «Поездки», «Грумеры», «Любимые парки».</div>';
  }

  function renderSectionDetail() {
    const sec = db.sections.find((s) => s.id === state.activeSectionId);
    if (!sec) {
      go('sections');
      return;
    }

    $('#sectionDetailHeader').innerHTML = `<div class="glass settings-block">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div>
          <b>${esc(sec.emoji)} ${esc(sec.title)}</b>
          ${sec.description ? `<p class="page-intro" style="margin:4px 0 0">${esc(sec.description)}</p>` : ''}
        </div>
        <button type="button" class="action" data-action="edit" data-type="section" data-id="${esc(sec.id)}">✎</button>
      </div>
    </div>`;

    $('#sectionDetailList').innerHTML = sec.items.length
      ? sec.items.map((it) => {
          const img = S.getPhoto(it.photoId);
          return `<div class="glass item ${it.done ? 'is-done' : ''}">
            <button type="button" class="check-circle ${it.done ? 'is-done' : ''}" data-action="toggle-section-item" data-section-id="${esc(sec.id)}" data-id="${esc(it.id)}" aria-label="Отметить">${it.done ? '✓' : ''}</button>
            ${img ? `<img class="food-img" src="${img}" alt="${esc(it.title)}" data-action="lightbox" data-src="${img}" data-caption="${esc(it.title)}">` : ''}
            <div class="item-main">
              <div class="item-title">${esc(it.title)}</div>
              ${it.date ? `<div class="item-meta"><span class="pill">${esc(formatRuDate(it.date))}</span></div>` : ''}
              ${it.note ? `<p class="item-note">${esc(it.note)}</p>` : ''}
              <div class="item-actions">
                ${it.url ? `<a class="mini-btn" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Открыть ↗</a>` : ''}
                <button type="button" class="mini-btn" data-action="edit" data-type="sectionItem" data-section-id="${esc(sec.id)}" data-id="${esc(it.id)}">✎ Изменить</button>
                <button type="button" class="mini-btn danger-btn" data-action="delete-section-item" data-section-id="${esc(sec.id)}" data-id="${esc(it.id)}">Удалить</button>
              </div>
            </div>
          </div>`;
        }).join('')
      : `<div class="glass empty"><span>${esc(sec.emoji || '🧩')}</span>В разделе пока пусто. Добавь первую запись.</div>`;
  }

  function renderSettings() {
    const p = db.profile;
    const age = computeAge(p.birthday);
    const metaLine = [p.breed, p.sex, p.weight, age ? age.text : ''].filter(Boolean).join(' · ');

    $('#settingsProfileCard').innerHTML = `<div class="glass item">
      <div class="item-icon">🐶</div>
      <div class="item-main">
        <div class="item-title">${esc(p.name)}</div>
        <p class="item-note">${esc(metaLine || 'Профиль питомца')}</p>
        ${p.chip ? `<p class="item-note">Чип: ${esc(p.chip)}</p>` : ''}
      </div>
      <button type="button" class="action" data-action="add" data-type="profile">Изменить</button>
    </div>`;

    $$('#themeControl button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeVal === db.settings.theme);
    });

    const stats = S.getStorageStats(db);
    $('#storageStatsCard').innerHTML = `
      <b>Хранилище на устройстве</b>
      <p class="subtle" style="margin:6px 0 0">
        Записей: <b>${stats.entriesCount}</b> · Фото: <b>${stats.photoCount}</b> · Память: <b>${stats.localKb} КБ + ${stats.mediaKb} КБ медиа</b>
      </p>
      <p class="subtle" style="margin:6px 0 0">
        Всё хранится локально на твоём устройстве и работает без интернета. Делай JSON-бэкап перед сменой телефона.
      </p>
    `;
  }

  function renderActivePage() {
    const p = state.page;
    if (p === 'home') renderHome();
    else if (p === 'health') renderHealth();
    else if (p === 'food') renderFood();
    else if (p === 'wishlist') renderWishlist();
    else if (p === 'reminders') renderReminders();
    else if (p === 'care') renderCare();
    else if (p === 'docs') renderDocs();
    else if (p === 'sections') renderSections();
    else if (p === 'sectionDetail') renderSectionDetail();
    else if (p === 'settings') renderSettings();
  }

  function render() {
    renderHero();
    renderSubHeader();
    renderActivePage();
  }

  function openQuickAdd() {
    $('#quickAddGrid').innerHTML = QUICK_ADD_TILES.map((t) => `
      <button type="button" class="quick-tile ${t.tint}" data-action="quick-pick" data-type="${t.type}">
        <span>${t.icon}</span>
        <b>${esc(t.title)}</b>
        <small>${esc(t.sub)}</small>
      </button>
    `).join('');
    openModal('quickAddBack');
  }

  function findItemForEdit(type, id, sectionId) {
    if (!id) return null;
    if (type === 'sectionItem') {
      const sec = db.sections.find((s) => s.id === sectionId);
      return sec ? sec.items.find((it) => it.id === id) || null : null;
    }
    const keyMap = {
      health: 'health',
      food: 'foods',
      wish: 'wishes',
      reminder: 'reminders',
      care: 'care',
      doc: 'docs',
      section: 'sections',
    };
    const arr = db[keyMap[type]];
    return Array.isArray(arr) ? arr.find((x) => x.id === id) || null : null;
  }

  function openEntryModal(type, options = {}) {
    const { id = '', sectionId = state.activeSectionId, preset = null } = options;
    const existing = findItemForEdit(type, id, sectionId);

    state.modal = {
      type,
      id: existing ? existing.id : '',
      sectionId,
      pendingPhotoData: '',
      removePhoto: false,
    };

    const isEdit = Boolean(existing);
    const titleMap = {
      profile: 'Профиль питомца',
      notes: 'Маленькие заметки',
      weight: 'Записать вес',
      health: isEdit ? 'Изменить запись о здоровье' : 'Запись о здоровье',
      food: isEdit ? 'Изменить корм' : 'Новый корм или лакомство',
      wish: isEdit ? 'Изменить покупку' : 'Добавить в вишлист',
      reminder: isEdit ? 'Изменить напоминание' : 'Новое напоминание',
      care: isEdit ? 'Изменить событие ухода' : 'Событие ухода',
      doc: isEdit ? 'Изменить документ' : 'Новый документ',
      section: isEdit ? 'Настройки раздела' : 'Новый раздел',
      sectionItem: isEdit ? 'Изменить запись' : 'Новая запись в раздел',
    };

    $('#modalTitle').textContent = titleMap[type] || 'Запись';
    let html = '';

    if (type === 'profile') {
      const p = db.profile;
      html = `
        <label>Имя питомца</label>
        <input name="name" required value="${esc(p.name)}">
        <label>Порода</label>
        <input name="breed" value="${esc(p.breed)}">
        <div class="formrow">
          <div>
            <label>Пол</label>
            <select name="sex">
              <option value="Мальчик" ${p.sex === 'Мальчик' ? 'selected' : ''}>Мальчик</option>
              <option value="Девочка" ${p.sex === 'Девочка' ? 'selected' : ''}>Девочка</option>
            </select>
          </div>
          <div>
            <label>Вес (кг)</label>
            <input name="weightKg" type="number" step="0.05" min="0.2" max="120" value="${esc(p.weightKg || '')}" placeholder="6.0">
          </div>
        </div>
        <div class="formrow">
          <div>
            <label>Дата рождения</label>
            <input name="birthday" type="date" value="${esc(p.birthday)}">
          </div>
          <div>
            <label>Номер чипа / клейма</label>
            <input name="chip" value="${esc(p.chip)}" placeholder="643094...">
          </div>
        </div>
        <label>Аллергии и особенности</label>
        <input name="allergies" value="${esc(p.allergies)}" placeholder="Например: нельзя курицу">
        <div class="formrow">
          <div>
            <label>Ветклиника</label>
            <input name="vetClinic" value="${esc(p.vetClinic)}" placeholder="Название клиники">
          </div>
          <div>
            <label>Телефон клиники</label>
            <input name="vetPhone" type="tel" value="${esc(p.vetPhone)}" placeholder="+7...">
          </div>
        </div>
      `;
    } else if (type === 'notes') {
      html = `
        <label>Привычки, смешные моменты и наблюдения</label>
        <textarea name="notes" rows="5" placeholder="Что любит Нико, чего боится, милые привычки…">${esc(db.notes)}</textarea>
      `;
    } else if (type === 'weight') {
      const latest = getLatestWeight();
      const suggestedKg = latest ? latest.kg : db.profile.weightKg || 6.0;
      html = `
        <div class="formrow">
          <div>
            <label>Вес (кг)</label>
            <input name="kg" type="number" step="0.05" min="0.2" max="120" required value="${esc(suggestedKg)}">
          </div>
          <div>
            <label>Дата взвешивания</label>
            <input name="date" type="date" required value="${esc(S.todayIso())}">
          </div>
        </div>
        <label>Комментарий</label>
        <input name="note" placeholder="Например: после стрижки, в клинике">
      `;
    } else if (type === 'section') {
      const tint = existing?.tint || 'tint-green';
      html = `
        <label>Название раздела</label>
        <input name="title" required value="${esc(existing?.title || '')}" placeholder="Например: Команды, Поездки, Грумеры">
        <div class="formrow">
          <div>
            <label>Эмодзи-иконка</label>
            <input name="emoji" value="${esc(existing?.emoji || '🧩')}" maxlength="6">
          </div>
          <div>
            <label>Оттенок карточки</label>
            <select name="tint">
              <option value="tint-blue" ${tint === 'tint-blue' ? 'selected' : ''}>Небесный</option>
              <option value="tint-pink" ${tint === 'tint-pink' ? 'selected' : ''}>Розовый</option>
              <option value="tint-green" ${tint === 'tint-green' ? 'selected' : ''}>Мятный</option>
              <option value="tint-yellow" ${tint === 'tint-yellow' ? 'selected' : ''}>Тёплый</option>
            </select>
          </div>
        </div>
        <label>Описание</label>
        <textarea name="description" placeholder="Что здесь храним?">${esc(existing?.description || '')}</textarea>
      `;
    } else if (type === 'health') {
      const cat = existing?.category || 'vaccine';
      html = `
        <label>Категория</label>
        <select name="category">
          ${Object.entries(HEALTH_CATEGORIES).map(([k, v]) => `<option value="${k}" ${cat === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}
        </select>
        <label>Название</label>
        <input name="title" required value="${esc(existing?.title || '')}" placeholder="Например: Nobivac / Симпарика / Осмотр">
        <div class="formrow">
          <div>
            <label>Дата</label>
            <input name="date" type="date" value="${esc(existing?.date || S.todayIso())}">
          </div>
          <div>
            <label>Следующий раз</label>
            <input name="nextDate" type="date" value="${esc(existing?.nextDate || '')}">
          </div>
        </div>
        ${!isEdit ? `<label style="display:flex;align-items:center;gap:8px;margin-top:10px;color:var(--ink)">
          <input type="checkbox" name="createReminder" checked style="width:auto">
          <span>Создать напоминание, если указана следующая дата</span>
        </label>` : ''}
        <label>Клиника / врач</label>
        <input name="clinic" value="${esc(existing?.clinic || '')}" placeholder="Например: Белый Клык">
        <label>Назначения и заметки</label>
        <textarea name="note" placeholder="Дозировка, реакция, рекомендации…">${esc(existing?.note || '')}</textarea>
        ${renderPhotoField(existing?.photoId)}
      `;
    } else if (type === 'food') {
      const status = existing?.status || 'active';
      const rating = Number(existing?.rating || 5);
      html = `
        <label>Название корма или лакомства</label>
        <input name="title" required value="${esc(existing?.title || '')}" placeholder="Бренд и линейка">
        <div class="formrow">
          <div>
            <label>Статус</label>
            <select name="status">
              ${Object.entries(FOOD_STATUSES).map(([k, v]) => `<option value="${k}" ${status === k ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
          </div>
          <div>
            <label>Оценка Нико</label>
            <select name="rating">
              ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${rating === n ? 'selected' : ''}>${'★'.repeat(n)} (${n}/5)</option>`).join('')}
            </select>
          </div>
        </div>
        <label>Суточная норма / порция</label>
        <input name="portion" value="${esc(existing?.portion || '')}" placeholder="Например: 110 г/день">
        <label>Состав, реакция и заметки</label>
        <textarea name="note" placeholder="Шерсть, пищеварение, вкус…">${esc(existing?.note || '')}</textarea>
        <label>Ссылка на покупку</label>
        <input name="url" type="url" value="${esc(existing?.url || '')}" placeholder="https://...">
        ${renderPhotoField(existing?.photoId)}
      `;
    } else if (type === 'wish') {
      const cat = existing?.category || 'treats';
      const prio = existing?.priority || 'normal';
      html = `
        <label>Что купить</label>
        <input name="title" required value="${esc(existing?.title || '')}" placeholder="Название товара">
        <div class="formrow">
          <div>
            <label>Категория</label>
            <select name="category">
              ${Object.entries(WISH_CATEGORIES).map(([k, label]) => `<option value="${k}" ${cat === k ? 'selected' : ''}>${label}</option>`).join('')}
            </select>
          </div>
          <div>
            <label>Приоритет</label>
            <select name="priority">
              <option value="normal" ${prio === 'normal' ? 'selected' : ''}>Обычный</option>
              <option value="high" ${prio === 'high' ? 'selected' : ''}>🔥 Срочно</option>
            </select>
          </div>
        </div>
        <label>Примерная цена (₽)</label>
        <input name="price" type="number" min="0" step="1" value="${esc(existing?.price || '')}" placeholder="1500">
        <label>Комментарий</label>
        <textarea name="note" placeholder="Размер, цвет, магазин…">${esc(existing?.note || '')}</textarea>
        <label>Ссылка на товар</label>
        <input name="url" type="url" value="${esc(existing?.url || '')}" placeholder="https://...">
        ${renderPhotoField(existing?.photoId)}
      `;
    } else if (type === 'reminder') {
      const defTitle = existing?.title || preset?.title || '';
      const defDate = existing?.date || (preset ? addDays(S.todayIso(), preset.days) : S.todayIso());
      const defRepeat = existing?.repeat || preset?.repeat || 'none';
      html = `
        <label>Что нужно сделать</label>
        <input name="title" required value="${esc(defTitle)}" placeholder="Например: обработка от клещей">
        <div class="formrow">
          <div>
            <label>Дата</label>
            <input name="date" type="date" value="${esc(defDate)}">
          </div>
          <div>
            <label>Повтор</label>
            <select name="repeat">
              ${Object.entries(REPEAT_LABELS).map(([k, label]) => `<option value="${k}" ${defRepeat === k ? 'selected' : ''}>${label}</option>`).join('')}
            </select>
          </div>
        </div>
        <label>Комментарий</label>
        <textarea name="note" placeholder="Дозировка, телефон мастера, детали…">${esc(existing?.note || '')}</textarea>
      `;
    } else if (type === 'care') {
      const cat = existing?.category || 'grooming';
      html = `
        <label>Тип события</label>
        <select name="category">
          ${Object.entries(CARE_CATEGORIES).map(([k, v]) => `<option value="${k}" ${cat === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}
        </select>
        <label>Название</label>
        <input name="title" required value="${esc(existing?.title || '')}" placeholder="Например: тримминг или купание">
        <label>Дата</label>
        <input name="date" type="date" value="${esc(existing?.date || S.todayIso())}">
        <label>Заметки</label>
        <textarea name="note" placeholder="Как прошло, какой шампунь…">${esc(existing?.note || '')}</textarea>
        ${renderPhotoField(existing?.photoId)}
      `;
    } else if (type === 'doc') {
      html = `
        <label>Название документа</label>
        <input name="title" required value="${esc(existing?.title || '')}" placeholder="Например: ветпаспорт, анализ крови">
        <div class="formrow">
          <div>
            <label>Номер документа</label>
            <input name="docNumber" value="${esc(existing?.docNumber || '')}" placeholder="RU-77-...">
          </div>
          <div>
            <label>Дата выдачи</label>
            <input name="date" type="date" value="${esc(existing?.date || S.todayIso())}">
          </div>
        </div>
        <label>Описание / клиника</label>
        <textarea name="note" placeholder="Кратко о документе…">${esc(existing?.note || '')}</textarea>
        <label>Ссылка на облако / PDF</label>
        <input name="url" type="url" value="${esc(existing?.url || '')}" placeholder="https://...">
        ${renderPhotoField(existing?.photoId)}
      `;
    } else if (type === 'sectionItem') {
      html = `
        <label>Заголовок</label>
        <input name="title" required value="${esc(existing?.title || '')}" placeholder="Новая запись">
        <label>Дата (необязательно)</label>
        <input name="date" type="date" value="${esc(existing?.date || '')}">
        <label>Заметки</label>
        <textarea name="note" placeholder="Подробности…">${esc(existing?.note || '')}</textarea>
        <label>Ссылка (необязательно)</label>
        <input name="url" type="url" value="${esc(existing?.url || '')}" placeholder="https://...">
        ${renderPhotoField(existing?.photoId)}
      `;
    }

    const form = $('#entryForm');
    form.innerHTML = `${html}<button class="primary" type="submit">${isEdit ? 'Сохранить изменения' : 'Сохранить'}</button>`;

    const fileInput = $('#formPhotoInput');
    if (fileInput) {
      fileInput.onchange = async (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        try {
          const compressed = await S.compressImage(file, 960, 0.82);
          state.modal.pendingPhotoData = compressed;
          state.modal.removePhoto = false;
          updateFormPhotoPreview(compressed);
        } catch {
          showToast('Не удалось обработать изображение');
        }
      };
    }

    const removePhotoBtn = $('#removeFormPhotoBtn');
    if (removePhotoBtn) {
      removePhotoBtn.onclick = () => {
        state.modal.pendingPhotoData = '';
        state.modal.removePhoto = true;
        updateFormPhotoPreview('');
      };
    }

    openModal('modalBack');
  }

  function renderPhotoField(existingPhotoId) {
    const existingSrc = S.getPhoto(existingPhotoId);
    return `
      <label>Фото (сжимается автоматически)</label>
      <input id="formPhotoInput" name="photoFile" type="file" accept="image/*">
      <div class="photo-preview-box" id="formPhotoPreviewBox" ${existingSrc ? '' : 'hidden'}>
        <img id="formPhotoPreviewImg" src="${existingSrc || ''}" alt="Предпросмотр">
        <button type="button" class="mini-btn danger-btn" id="removeFormPhotoBtn">Удалить фото</button>
      </div>
    `;
  }

  function updateFormPhotoPreview(src) {
    const box = $('#formPhotoPreviewBox');
    const img = $('#formPhotoPreviewImg');
    if (!box || !img) return;
    if (src) {
      img.src = src;
      box.hidden = false;
    } else {
      img.src = '';
      box.hidden = true;
    }
  }

  async function resolveFormPhoto(existingPhotoId = '') {
    if (state.modal.pendingPhotoData) {
      const nextId = existingPhotoId || S.uid('ph');
      await S.savePhoto(nextId, state.modal.pendingPhotoData);
      return nextId;
    }
    if (state.modal.removePhoto && existingPhotoId) {
      await S.deletePhoto(existingPhotoId);
      return '';
    }
    return existingPhotoId || '';
  }

  async function handleFormSubmit(ev) {
    ev.preventDefault();
    const form = ev.target;
    const fd = new FormData(form);
    const v = Object.fromEntries(fd.entries());
    const { type, id, sectionId } = state.modal;

    if (type === 'profile') {
      const kg = S.parseWeightKg(v.weightKg, db.profile.weightKg);
      db.profile = {
        ...db.profile,
        name: String(v.name || 'Нико').trim() || 'Нико',
        breed: String(v.breed || '').trim(),
        sex: String(v.sex || 'Мальчик'),
        weightKg: kg,
        weight: S.formatWeightText(kg),
        birthday: String(v.birthday || ''),
        chip: String(v.chip || '').trim(),
        allergies: String(v.allergies || '').trim(),
        vetClinic: String(v.vetClinic || '').trim(),
        vetPhone: String(v.vetPhone || '').trim(),
      };
      showToast('Профиль обновлён');
    } else if (type === 'notes') {
      db.notes = String(v.notes || '').trim();
      showToast('Заметки сохранены');
    } else if (type === 'weight') {
      const kg = S.parseWeightKg(v.kg);
      if (!kg) {
        showToast('Укажи корректный вес');
        return;
      }
      const date = String(v.date || S.todayIso());
      db.weights.push({
        id: S.uid('w'),
        date,
        kg,
        note: String(v.note || '').trim(),
      });
      const latest = getLatestWeight();
      if (latest) {
        db.profile.weightKg = latest.kg;
        db.profile.weight = S.formatWeightText(latest.kg);
      }
      showToast(`Вес ${S.formatWeightText(kg)} записан`);
    } else if (type === 'section') {
      const existing = id ? db.sections.find((s) => s.id === id) : null;
      if (existing) {
        existing.title = String(v.title || '').trim() || 'Раздел';
        existing.emoji = String(v.emoji || '🧩').trim() || '🧩';
        existing.tint = String(v.tint || 'tint-green');
        existing.description = String(v.description || '').trim();
        showToast('Раздел обновлён');
      } else {
        const newSec = {
          id: S.uid('sec'),
          title: String(v.title || '').trim() || 'Раздел',
          emoji: String(v.emoji || '🧩').trim() || '🧩',
          tint: String(v.tint || 'tint-green'),
          description: String(v.description || '').trim(),
          items: [],
          createdAt: new Date().toISOString(),
        };
        db.sections.unshift(newSec);
        showToast('Раздел создан');
      }
    } else if (type === 'sectionItem') {
      const sec = db.sections.find((s) => s.id === sectionId);
      if (!sec) return;
      const existing = id ? sec.items.find((it) => it.id === id) : null;
      const photoId = await resolveFormPhoto(existing?.photoId || '');
      const nextItem = {
        id: existing?.id || S.uid('si'),
        title: String(v.title || '').trim(),
        date: String(v.date || ''),
        note: String(v.note || '').trim(),
        url: S.normalizeUrl(v.url),
        photoId,
        done: Boolean(existing?.done),
        createdAt: existing?.createdAt || new Date().toISOString(),
      };
      if (existing) {
        Object.assign(existing, nextItem);
        showToast('Запись обновлена');
      } else {
        sec.items.unshift(nextItem);
        showToast('Запись добавлена');
      }
    } else {
      const keyMap = {
        health: 'health',
        food: 'foods',
        wish: 'wishes',
        reminder: 'reminders',
        care: 'care',
        doc: 'docs',
      };
      const arrKey = keyMap[type];
      if (!arrKey) return;
      const existing = id ? db[arrKey].find((x) => x.id === id) : null;
      const photoId = ['health', 'food', 'wish', 'care', 'doc'].includes(type)
        ? await resolveFormPhoto(existing?.photoId || '')
        : '';

      const base = {
        id: existing?.id || S.uid(type.slice(0, 2)),
        title: String(v.title || '').trim(),
        date: String(v.date || ''),
        note: String(v.note || '').trim(),
        url: v.url ? S.normalizeUrl(v.url) : '',
        photoId,
        createdAt: existing?.createdAt || new Date().toISOString(),
      };

      if (type === 'health') {
        Object.assign(base, {
          category: String(v.category || 'other'),
          nextDate: String(v.nextDate || ''),
          clinic: String(v.clinic || '').trim(),
        });
        if (!existing && v.nextDate && form.querySelector('[name="createReminder"]')?.checked) {
          db.reminders.unshift({
            id: S.uid('rm'),
            title: base.title,
            date: base.nextDate,
            repeat: 'none',
            category: 'health',
            note: base.clinic ? `Клиника: ${base.clinic}` : base.note,
            done: false,
            createdAt: new Date().toISOString(),
          });
        }
      } else if (type === 'food') {
        Object.assign(base, {
          status: String(v.status || 'active'),
          rating: Number(v.rating || 5),
          portion: String(v.portion || '').trim(),
        });
      } else if (type === 'wish') {
        Object.assign(base, {
          category: String(v.category || 'other'),
          priority: String(v.priority || 'normal'),
          price: String(v.price || '').trim(),
          done: Boolean(existing?.done),
        });
      } else if (type === 'reminder') {
        Object.assign(base, {
          repeat: String(v.repeat || 'none'),
          category: existing?.category || 'care',
          done: Boolean(existing?.done),
        });
      } else if (type === 'care') {
        Object.assign(base, {
          category: String(v.category || 'other'),
        });
      } else if (type === 'doc') {
        Object.assign(base, {
          docNumber: String(v.docNumber || '').trim(),
        });
      }

      if (existing) {
        Object.assign(existing, base);
        showToast('Изменения сохранены');
      } else {
        db[arrKey].unshift(base);
        showToast('Сохранено');
      }
    }

    closeModal('modalBack');
    persist();
  }

  function openVetCard() {
    const p = db.profile;
    const photo = S.getPhoto(p.photoId) || fallbackPortraitSvg();
    const age = computeAge(p.birthday);
    const vaccines = db.health
      .filter((x) => x.category === 'vaccine' || x.category === 'parasite')
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, 3);

    const telHref = p.vetPhone ? `tel:${p.vetPhone.replace(/[^\d+]/g, '')}` : '';

    $('#vetModalBody').innerHTML = `
      <div class="vet-hero">
        <img src="${photo}" alt="${esc(p.name)}">
        <div>
          <b style="font-size:17px">${esc(p.name)}</b>
          <div class="subtle">${esc(p.breed)}</div>
          <div class="subtle">${esc([p.sex, p.weight, age ? age.text : ''].filter(Boolean).join(' · '))}</div>
        </div>
      </div>

      <div class="vet-grid">
        <div class="vet-row">
          <div><small>Аллергии и ограничения</small><b>${esc(p.allergies || 'Не указаны')}</b></div>
        </div>
        <div class="vet-row">
          <div><small>Чип / клеймо</small><b>${esc(p.chip || 'Не указан')}</b></div>
          ${p.chip ? `<button type="button" class="mini-btn" data-action="copy" data-copy="${esc(p.chip)}">Копировать</button>` : ''}
        </div>
        <div class="vet-row">
          <div><small>Ветклиника</small><b>${esc(p.vetClinic || 'Не указана')}${p.vetPhone ? ` · ${esc(p.vetPhone)}` : ''}</b></div>
          ${telHref ? `<a class="mini-btn" href="${esc(telHref)}">📞 Позвонить</a>` : ''}
        </div>
        ${vaccines.map((v) => `
          <div class="vet-row">
            <div>
              <small>${v.category === 'vaccine' ? '💉 Прививка' : '🛡️ Обработка'} ${v.date ? `· ${esc(formatRuDate(v.date))}` : ''}</small>
              <b>${esc(v.title)}</b>
            </div>
          </div>
        `).join('')}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <button type="button" class="action" id="editVetProfileBtn">✎ Редактировать</button>
        <button type="button" class="action" id="shareVetBtn">↗ Поделиться</button>
      </div>
    `;

    $('#editVetProfileBtn').onclick = () => {
      closeModal('vetModalBack');
      openEntryModal('profile');
    };

    $('#shareVetBtn').onclick = async () => {
      const summary = [
        `🐾 Вет-карта: ${p.name}`,
        `Порода: ${p.breed}`,
        `Пол / Вес: ${p.sex || '—'}, ${p.weight || '—'}${age ? ` (${age.text})` : ''}`,
        p.chip ? `Чип: ${p.chip}` : '',
        p.allergies ? `⚠️ Аллергии: ${p.allergies}` : '',
        p.vetClinic ? `Клиника: ${p.vetClinic} ${p.vetPhone || ''}` : '',
        vaccines.length ? `Последние отметки:\n${vaccines.map((v) => `- ${v.title} (${v.date || 'без даты'})`).join('\n')}` : '',
      ].filter(Boolean).join('\n');

      if (navigator.share) {
        navigator.share({ title: `Вет-карта ${p.name}`, text: summary }).catch(() => {});
      } else {
        copyText(summary, 'Вет-карта скопирована');
      }
    };

    openModal('vetModalBack');
  }

  function runGlobalSearch(queryRaw) {
    const q = String(queryRaw || '').trim().toLowerCase();
    const box = $('#searchResults');
    if (!q) {
      box.innerHTML = '<div class="empty"><span>🔍</span>Введи название корма, прививки, документа, чипа или заметку.</div>';
      return;
    }

    const hits = [];
    const pushHit = (icon, title, meta, page, sectionId = '') => {
      hits.push({ icon, title, meta, page, sectionId });
    };

    const matchText = (...fields) => fields.some((f) => String(f || '').toLowerCase().includes(q));

    if (matchText(db.profile.name, db.profile.breed, db.profile.chip, db.profile.allergies, db.profile.vetClinic)) {
      pushHit('🐶', `Профиль: ${db.profile.name}`, `${db.profile.chip ? `Чип ${db.profile.chip} · ` : ''}${db.profile.allergies || db.profile.breed}`, 'settings');
    }
    if (matchText(db.notes)) {
      pushHit('📝', 'Маленькие заметки', db.notes.slice(0, 80), 'home');
    }

    db.health.forEach((x) => {
      if (matchText(x.title, x.note, x.clinic, x.date)) {
        pushHit('💙', x.title, `Здоровье · ${x.date || ''}`, 'health');
      }
    });
    db.foods.forEach((x) => {
      if (matchText(x.title, x.note, x.portion)) {
        pushHit('🥣', x.title, `Корма · ${x.portion || ''}`, 'food');
      }
    });
    db.wishes.forEach((x) => {
      if (matchText(x.title, x.note)) {
        pushHit('🎁', x.title, `Вишлист · ${x.done ? 'Куплено' : 'В планах'}`, 'wishlist');
      }
    });
    db.reminders.forEach((x) => {
      if (matchText(x.title, x.note, x.date)) {
        pushHit('🔔', x.title, `Напоминания · ${x.date || ''}`, 'reminders');
      }
    });
    db.care.forEach((x) => {
      if (matchText(x.title, x.note, x.date)) {
        pushHit('✨', x.title, `Уход · ${x.date || ''}`, 'care');
      }
    });
    db.docs.forEach((x) => {
      if (matchText(x.title, x.docNumber, x.note)) {
        pushHit('📁', x.title, `Документы · ${x.docNumber || x.date || ''}`, 'docs');
      }
    });
    db.sections.forEach((sec) => {
      if (matchText(sec.title, sec.description)) {
        pushHit(sec.emoji || '🧩', sec.title, 'Личный раздел', 'sectionDetail', sec.id);
      }
      sec.items.forEach((it) => {
        if (matchText(it.title, it.note)) {
          pushHit(sec.emoji || '🧩', it.title, sec.title, 'sectionDetail', sec.id);
        }
      });
    });

    box.innerHTML = hits.length
      ? hits.map((h) => `
          <button type="button" class="search-hit" data-action="search-jump" data-page="${esc(h.page)}" data-section-id="${esc(h.sectionId)}">
            <span style="font-size:22px">${esc(h.icon)}</span>
            <div>
              <b>${esc(h.title)}</b>
              <small>${esc(h.meta)}</small>
            </div>
          </button>
        `).join('')
      : '<div class="empty"><span>🐾</span>Ничего не нашлось. Попробуй другой запрос.</div>';
  }

  async function copyText(text, okMsg = 'Скопировано') {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(okMsg);
        return;
      }
    } catch {
      // Fallback below
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg);
    } catch {
      showToast('Не удалось скопировать');
    }
    ta.remove();
  }

  function toggleReminderOrWish(key, id) {
    const arr = db[key];
    if (!Array.isArray(arr)) return;
    const item = arr.find((x) => x.id === id);
    if (!item) return;

    const prevSnapshot = JSON.stringify(db);

    if (key === 'reminders' && !item.done && item.repeat && item.repeat !== 'none') {
      const nextDate = addRecurrenceDate(item.date || S.todayIso(), item.repeat);
      item.date = nextDate;
      item.completedAt = new Date().toISOString();
      persist();
      showUndoFromSnapshot(prevSnapshot, `Перенесено на ${formatRuDate(nextDate)}`);
      return;
    }

    item.done = !item.done;
    if (item.done) item.completedAt = new Date().toISOString();
    persist();
    showUndoFromSnapshot(prevSnapshot, item.done ? 'Отмечено выполненным' : 'Возвращено в список');
  }

  function handleDelegatedClick(ev) {
    const closeBtn = ev.target.closest('[data-close-modal]');
    if (closeBtn) {
      closeModal(closeBtn.dataset.closeModal);
      return;
    }

    if (ev.target.classList.contains('modal-back')) {
      closeModal(ev.target.id);
      return;
    }

    const actionEl = ev.target.closest('[data-action]');
    if (actionEl) {
      const { action } = actionEl.dataset;

      if (action === 'add') {
        openEntryModal(actionEl.dataset.type);
        return;
      }
      if (action === 'quick-pick') {
        closeModal('quickAddBack');
        openEntryModal(actionEl.dataset.type);
        return;
      }
      if (action === 'edit') {
        openEntryModal(actionEl.dataset.type, {
          id: actionEl.dataset.id,
          sectionId: actionEl.dataset.sectionId || state.activeSectionId,
        });
        return;
      }
      if (action === 'edit-notes') {
        openEntryModal('notes');
        return;
      }
      if (action === 'delete') {
        const { key, id } = actionEl.dataset;
        if (!Array.isArray(db[key])) return;
        captureUndo('Запись удалена');
        db[key] = db[key].filter((x) => x.id !== id);
        persist();
        return;
      }
      if (action === 'toggle-done') {
        toggleReminderOrWish(actionEl.dataset.key, actionEl.dataset.id);
        return;
      }
      if (action === 'toggle-daily') {
        const today = S.todayIso();
        if (!db.daily[today]) db.daily[today] = {};
        const k = actionEl.dataset.key;
        db.daily[today][k] = !db.daily[today][k];
        persist();
        return;
      }
      if (action === 'filter') {
        state.filters[actionEl.dataset.filterKey] = actionEl.dataset.val;
        renderActivePage();
        return;
      }
      if (action === 'toggle-done-group') {
        const g = actionEl.dataset.group;
        state.showDone[g] = !state.showDone[g];
        renderActivePage();
        return;
      }
      if (action === 'preset-reminder') {
        const preset = REMINDER_PRESETS[Number(actionEl.dataset.preset)];
        if (preset) openEntryModal('reminder', { preset });
        return;
      }
      if (action === 'open-section') {
        go('sectionDetail', actionEl.dataset.id);
        return;
      }
      if (action === 'add-section-item') {
        openEntryModal('sectionItem', { sectionId: state.activeSectionId });
        return;
      }
      if (action === 'toggle-section-item') {
        const sec = db.sections.find((s) => s.id === actionEl.dataset.sectionId);
        const it = sec?.items.find((x) => x.id === actionEl.dataset.id);
        if (it) {
          it.done = !it.done;
          persist();
        }
        return;
      }
      if (action === 'delete-section-item') {
        const sec = db.sections.find((s) => s.id === actionEl.dataset.sectionId);
        if (sec) {
          captureUndo('Запись удалена');
          sec.items = sec.items.filter((x) => x.id !== actionEl.dataset.id);
          persist();
        }
        return;
      }
      if (action === 'delete-section') {
        const secId = actionEl.dataset.id;
        const sec = db.sections.find((s) => s.id === secId);
        if (!sec) return;
        openConfirm(
          'Удалить раздел?',
          `Раздел «${sec.title}» и все записи внутри (${sec.items.length}) будут удалены.`,
          () => {
            captureUndo('Раздел удалён');
            db.sections = db.sections.filter((s) => s.id !== secId);
            persist();
          }
        );
        return;
      }
      if (action === 'ics') {
        S.downloadIcsEvent({
          title: actionEl.dataset.title,
          date: actionEl.dataset.date,
          repeat: actionEl.dataset.repeat || 'none',
          note: actionEl.dataset.note || '',
        });
        showToast('Файл .ics готов для Календаря');
        return;
      }
      if (action === 'copy') {
        copyText(actionEl.dataset.copy || '');
        return;
      }
      if (action === 'lightbox') {
        openLightbox(actionEl.dataset.src, actionEl.dataset.caption || '');
        return;
      }
      if (action === 'open-vet') {
        openVetCard();
        return;
      }
      if (action === 'search-jump') {
        closeModal('searchModalBack');
        go(actionEl.dataset.page, actionEl.dataset.sectionId || '');
        return;
      }
    }

    const pageEl = ev.target.closest('[data-page]');
    if (pageEl) {
      go(pageEl.dataset.page);
    }
  }

  function bindEvents() {
    document.addEventListener('click', handleDelegatedClick);

    $('#homeNote').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEntryModal('notes');
      }
    });

    $('#subBackBtn').onclick = () => go('home');
    $('#navAdd').onclick = openQuickAdd;
    $('#settingsBtn').onclick = () => go('settings');
    $('#vetCardBtn').onclick = openVetCard;

    $('#searchBtn').onclick = () => {
      $('#searchInput').value = '';
      runGlobalSearch('');
      openModal('searchModalBack');
      setTimeout(() => $('#searchInput').focus(), 60);
    };

    $('#searchInput').oninput = (e) => runGlobalSearch(e.target.value);

    $('#dismissInstallBtn').onclick = () => {
      db.settings.installBannerDismissed = true;
      persist();
    };

    $('#photoBtn').onclick = () => $('#photoInput').click();
    $('#dogPhoto').onclick = () => {
      const photoEl = $('#dogPhoto');
      if (photoEl.dataset.hasPhoto === '1') {
        openLightbox(photoEl.src, db.profile.name || 'Нико');
      } else {
        $('#photoInput').click();
      }
    };

    $('#photoInput').onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const compressed = await S.compressImage(file, 960, 0.84);
        const pid = db.profile.photoId || 'profile_photo';
        await S.savePhoto(pid, compressed);
        db.profile.photoId = pid;
        persist();
        showToast('Фото Нико обновлено');
      } catch {
        showToast('Не удалось загрузить фото');
      }
    };

    $('#entryForm').onsubmit = handleFormSubmit;
    $('#sectionDetailAddBtn').onclick = () => openEntryModal('sectionItem', { sectionId: state.activeSectionId });

    $('#themeControl').onclick = (e) => {
      const btn = e.target.closest('[data-theme-val]');
      if (!btn) return;
      db.settings.theme = btn.dataset.themeVal;
      applyTheme(db.settings.theme);
      persist();
    };

    $('#exportDataBtn').onclick = () => {
      S.exportBackup(db);
      showToast('Резервная копия сохранена');
    };

    $('#importInput').onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        openConfirm(
          'Восстановить резервную копию?',
          'Записи будут заменены данными из выбранного файла. Если восстановление не удастся, текущие записи и фото останутся на месте.',
          async () => {
            try {
              db = await S.importBackup(String(reader.result || ''));
              applyTheme(db.settings.theme);
              render();
              showToast('Резервная копия восстановлена');
            } catch (err) {
              showToast(err && err.message ? err.message : 'Ошибка чтения резервной копии');
            }
          }
        );
      };
      reader.readAsText(file);
    };

    $('#sampleDataBtn').onclick = () => {
      openConfirm(
        'Загрузить пример данных?',
        'Текущие записи будут заменены примером пространства для вестика (с прививками, кормом, весом и напоминаниями).',
        () => {
          db = S.createSampleData(db.profile.photoId);
          applyTheme(db.settings.theme);
          persist();
          showToast('Пример данных загружен');
        }
      );
    };

    $('#resetDataBtn').onclick = () => {
      openConfirm(
        'Очистить все данные?',
        'Все записи, заметки и сохранённые фотографии будут удалены с этого устройства без возможности восстановления.',
        async () => {
          await S.clearAllPhotos();
          db = S.cloneDefaults();
          applyTheme(db.settings.theme);
          persist();
          showToast('Все данные очищены');
        }
      );
    };

    $('#confirmAcceptBtn').onclick = async () => {
      const cb = state.confirmCallback;
      state.confirmCallback = null;
      closeModal('confirmModalBack');
      if (typeof cb === 'function') await cb();
    };

    $('#lightboxClose').onclick = () => closeModal('lightbox');
    $('#lightbox').onclick = (e) => {
      if (e.target.id === 'lightbox') closeModal('lightbox');
    };

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (db.settings.theme === 'auto') applyTheme('auto');
      });
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('Доступно обновление — обновите страницу');
            }
          });
        });
      })
      .catch(() => {});
  }

  async function init() {
    bindEvents();
    db = S.loadDBSync();
    applyTheme(db.settings.theme);
    render();
    registerServiceWorker();
    db = await S.loadDB();
    applyTheme(db.settings.theme);
    render();
  }

  init();
})();
