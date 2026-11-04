document.addEventListener('DOMContentLoaded', () => {
  const tg = window.Telegram?.WebApp;
  if (tg) {
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor?.('#111514');
      tg.setBackgroundColor?.('#111514');
    } catch (e) {
      // Ignore
    }
  }

  function triggerHaptic(type = 'light') {
    try {
      if (tg?.HapticFeedback) {
        if (type === 'selection') tg.HapticFeedback.selectionChanged();
        else if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else tg.HapticFeedback.impactOccurred(type);
      }
    } catch (e) {
      // Ignore
    }
  }

  // State
  let scheduleData = null;
  let bellsData = [];
  let statusData = null;
  let activeDay = 'Monday';
  let searchQuery = '';

  let listKey = '';
  let refreshing = false;
  let drawerTrigger = null;

  // Elements
  const currentDateBadge = document.getElementById('currentDateBadge');
  const liveHeroCard = document.getElementById('liveHeroCard');
  const liveStatusPill = document.getElementById('liveStatusPill');
  const liveStatusText = document.getElementById('liveStatusText');
  const liveClock = document.getElementById('liveClock');
  const liveHeroContent = document.getElementById('liveHeroContent');
  const survivalVal = document.getElementById('survivalVal');
  const survivalTrack = document.getElementById('survivalTrack');
  const daysNav = document.getElementById('daysNav');
  const selectedDayName = document.getElementById('selectedDayName');
  const lessonsCountBadge = document.getElementById('lessonsCountBadge');
  const lessonsList = document.getElementById('lessonsList');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const burgerBtn = document.getElementById('burgerBtn');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const drawerBellsList = document.getElementById('drawerBellsList');
  const quickBellsBtn = document.getElementById('quickBellsBtn');

  // Minimalist Monochrome SVG Icons
  const ICONS = {
    code: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>`,
    database: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>`,
    cpu: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line></svg>`,
    mobile: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>`,
    chart: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>`,
    activity: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
    briefcase: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>`,
    user: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`,
    clock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
  };

  function getSubjectIcon(name) {
    const s = name.toLowerCase();
    if (s.includes('web-дизайн') || s.includes('программный код')) return ICONS.code;
    if (s.includes('mysql') || s.includes('база данных')) return ICONS.database;
    if (s.includes('робототехника') || s.includes('роботизированного')) return ICONS.cpu;
    if (s.includes('мобильные приложения') || s.includes('мобильных')) return ICONS.mobile;
    if (s.includes('экономики') || s.includes('экономической')) return ICONS.chart;
    if (s.includes('физическая культура') || s.includes('спорт')) return ICONS.activity;
    if (s.includes('бизнеса') || s.includes('договоров')) return ICONS.briefcase;
    return ICONS.code;
  }

  function toMinutes(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  }

  function shortName(name) {
    return name.split(' / ').map(part => {
      const match = part.match(/\(([^)]+)\)/);
      const label = match ? match[1] : part.replace(/^РО [\d.]+\.?\s*/, '');
      return label + (part.includes('[числ]') ? ' · числ.' : part.includes('[знам]') ? ' · знам.' : '');
    }).join(' / ');
  }

  function pairCount(n) {
    const word = n % 100 >= 11 && n % 100 <= 14 ? 'пар' : n % 10 === 1 ? 'пара' : n % 10 >= 2 && n % 10 <= 4 ? 'пары' : 'пар';
    return `${n} ${word}`;
  }

  async function getJSON(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  function updateDate() {
    currentDateBadge.textContent = `${statusData.day_ru} · ${statusData.date_str}`;
    markTodayTab(statusData.day_name);
  }

  // Fetch Data
  async function loadData() {
    try {
      const [schedRes, bellsRes, statusRes] = await Promise.all([
        getJSON('/api/schedule'),
        getJSON('/api/bells').catch(() => ({ bells: [] })),
        getJSON('/api/status')
      ]);

      scheduleData = schedRes;
      bellsData = bellsRes.bells || [];
      statusData = statusRes;

      if (statusData) {
        updateDate();
        liveClock.textContent = statusData.time_str;

        markTodayTab(statusData.day_name);

        if (!statusData.is_weekend && scheduleData.days[statusData.day_name]) {
          activeDay = statusData.day_name;
        } else {
          activeDay = 'Monday';
        }
      }

      renderHero();
      renderDayTabs();
      renderLessons();
      renderDrawerBells();
    } catch (err) {
      console.error('Error loading schedule:', err);
      liveStatusText.textContent = 'Нет связи';
      liveHeroContent.innerHTML = '<div class="hero-subject-name">Не удалось загрузить расписание</div>';
      document.getElementById('survivalMeter').hidden = true;
      lessonsList.innerHTML = `
        <div class="empty-box">
          <div class="empty-box-title">СБОЙ СИНХРОНИЗАЦИИ</div>
          <p>Не удалось получить данные с сервера. Попробуйте обновить страницу.</p>
        </div>
      `;
    }
  }

  function markTodayTab(todayName) {
    document.querySelectorAll('.tab-pill').forEach(tab => {
      const isToday = tab.dataset.day === todayName;
      tab.classList.toggle('is-today', isToday);
    });
  }

  function renderHero() {
    if (!statusData) return;
    liveClock.textContent = statusData.time_str;
    liveHeroCard.className = 'bento-hero';
    const lessons = scheduleData?.days[statusData.day_name] || [];
    const nowMin = toMinutes(statusData.time_str);
    const completed = lessons.filter(l => toMinutes(l.end) <= nowMin).length;
    const cur = statusData.current_lesson;
    const next = statusData.next_lesson;
    const meter = document.getElementById('survivalMeter');
    meter.hidden = lessons.length === 0;

    const room = lesson => lesson.room && lesson.room !== '—'
      ? `<span class="mono-chip room-chip">${ICONS.pin} ${escapeHtml(lesson.room)}</span>`
      : '<span class="mono-chip">Кабинет не указан</span>';
    const teacher = lesson => `<span class="mono-chip">${ICONS.user} ${escapeHtml(lesson.teacher)}</span>`;
    const heading = text => `<div class="hero-subject-name">${text}</div>`;
    const lessonName = lesson => `${lesson.num ? lesson.num + ' пара · ' : ''}${escapeHtml(shortName(lesson.name))}`;

    if (cur) {
      liveHeroCard.classList.add('is-live');
      liveStatusText.textContent = 'Сегодня · идёт пара';
      const duration = toMinutes(cur.end) - toMinutes(cur.start);
      const percent = duration > 0 ? Math.min(100, Math.max(0, Math.round(100 * cur.elapsed / duration))) : 0;
      liveHeroContent.innerHTML = heading(lessonName(cur)) + `
        <div class="hero-chips-row">${teacher(cur)}${room(cur)}
          <span class="mono-chip timer-chip">${ICONS.clock} Ещё ${cur.left} мин</span>
        </div>
        <div class="hero-progress-line" role="progressbar" aria-label="Прогресс пары" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100">
          <div class="hero-progress-fill" style="width:${percent}%"></div>
        </div>`;
    } else if (next) {
      const minutes = next.starts_in ?? next.until;
      if (completed > 0) {
        liveHeroCard.classList.add('is-break');
        liveStatusText.textContent = 'Сегодня · перемена';
        liveHeroContent.innerHTML = heading(`Ещё ${minutes} мин`) + `
          <p class="hero-next">Далее · ${lessonName(next)}</p>
          <div class="hero-chips-row">${room(next)}<span class="mono-chip">${ICONS.clock} В ${next.start}</span></div>`;
      } else {
        liveHeroCard.classList.add('is-upcoming');
        liveStatusText.textContent = 'Сегодня · до занятий';
        const hours = Math.floor(minutes / 60);
        const countdown = hours ? `${hours} ч${minutes % 60 ? ' ' + minutes % 60 + ' мин' : ''}` : `${minutes} мин`;
        liveHeroContent.innerHTML = heading(`Начало в ${next.start}`) + `
          <p class="hero-next">${lessonName(next)}</p>
          <div class="hero-chips-row">${room(next)}<span class="mono-chip">${ICONS.clock} Через ${countdown}</span></div>`;
      }
    } else {
      liveHeroCard.classList.add('is-rest');
      liveStatusText.textContent = statusData.is_weekend ? 'Сегодня · выходной' : lessons.length ? 'Сегодня · после занятий' : 'Сегодня · без занятий';
      liveHeroContent.innerHTML = heading(lessons.length ? 'На сегодня всё' : 'Можно отдохнуть') +
        `<p class="hero-next">${lessons.length ? 'Занятия закончились в ' + escapeHtml(lessons[lessons.length - 1].end) : 'Пар в расписании нет'}</p>`;
    }
    survivalVal.textContent = `${completed} / ${lessons.length}`;
    survivalTrack.innerHTML = lessons.map((lesson, i) => {
      const cls = cur && lesson.start === cur.start ? ' current' : i < completed ? ' completed' : '';
      return `<div class="survival-block${cls}"></div>`;
    }).join('');
  }

  function renderDayTabs() {
    document.querySelectorAll('.tab-pill').forEach(tab => {
      const day = tab.dataset.day;
      const isActive = day === activeDay;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-pressed', String(isActive));
    });
  }

  function renderLessons() {
    if (!scheduleData) return;

    const key = JSON.stringify([activeDay, searchQuery, statusData?.date_str, statusData?.current_lesson?.start, statusData?.time_str && (scheduleData.days[activeDay] || []).filter(l => toMinutes(l.end) <= toMinutes(statusData.time_str)).length]);
    if (key === listKey) return;
    listKey = key;
    const dayRu = scheduleData.days_ru[activeDay] || activeDay;
    const shift = scheduleData?.shifts?.[activeDay];
    const shiftBadge = shift?.name && shift.shift ? ` · ${shift.name}` : '';
    selectedDayName.textContent = `${dayRu}${shiftBadge}`;

    const lessons = scheduleData.days[activeDay] || [];
    const filtered = lessons.filter(item => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.teacher.toLowerCase().includes(q) ||
        item.room.toLowerCase().includes(q)
      );
    });

    lessonsCountBadge.textContent = pairCount(filtered.length);

    if (filtered.length === 0) {
      lessonsList.innerHTML = `
        <div class="empty-box">
          <div class="empty-box-title">${searchQuery ? 'НИЧЕГО НЕ НАЙДЕНО' : 'ВЫХОДНОЙ ДЕНЬ'}</div>
          <p>${searchQuery ? 'Попробуйте изменить поисковый запрос' : 'В этот день занятий нет в расписании'}</p>
        </div>
      `;
      return;
    }

    const isToday = statusData && statusData.day_name === activeDay;
    const currentLesson = isToday ? statusData.current_lesson : null;

    lessonsList.innerHTML = filtered.map((lesson, idx) => {
      const pairNumber = lesson.num || (lessons.indexOf(lesson) + 1);
      const isCurrent = currentLesson && currentLesson.name === lesson.name && currentLesson.start === lesson.start;
      const roomBadge = (lesson.room && lesson.room !== '—')
        ? `<span class="room-tag">${ICONS.pin} ${escapeHtml(lesson.room)}</span>`
        : `<span class="room-tag room-muted">${ICONS.pin} Не указан</span>`;
      const subjectIcon = getSubjectIcon(lesson.name);

      return `
        <article class="timeline-card ${isCurrent ? 'is-current' : isToday && toMinutes(lesson.end) <= toMinutes(statusData.time_str) ? 'is-past' : ''}">
          <div class="lesson-time">${lesson.start}<span>${lesson.end}</span></div>
          <div class="lesson-body">
          <div class="card-meta-line">
            <span class="pair-index-badge">${pairNumber} пара</span>
            ${isCurrent ? '<span class="current-live-tag">Сейчас</span>' : ''}
          </div>
          <div class="card-subject-row">
            <details class="subject-details"><summary class="card-subject-title">${escapeHtml(shortName(lesson.name))}</summary><p class="subject-full">${escapeHtml(lesson.name)}</p></details>
          </div>
          <div class="card-bottom-chips">
            <span class="teacher-chip">
              ${ICONS.user} ${escapeHtml(lesson.teacher)}
            </span>
            ${roomBadge}
          </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderDrawerBells() {
    if (!bellsData.length) { drawerBellsList.textContent = 'Звонки не загрузились'; return; }
    drawerBellsList.innerHTML = bellsData.map(b => `
      <div class="bell-row-chip">
        <span class="b-name">${escapeHtml(b.name)}</span>
        <span class="b-time">${b.start} – ${b.end}</span>
      </div>
    `).join('');
  }

  function openDrawer(event) {
    const bellsOnly = event?.currentTarget === quickBellsBtn;
    drawerBackdrop.dataset.mode = bellsOnly ? 'bells' : 'menu';
    document.querySelector('.drawer-title').textContent = bellsOnly ? 'Звонки' : 'Меню';
    document.getElementById('drawerPanel').setAttribute('aria-label', bellsOnly ? 'Звонки' : 'Меню');
    drawerTrigger = document.activeElement;
    document.querySelector('.app-container').inert = true;
    drawerBackdrop.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    closeDrawerBtn.focus();
    triggerHaptic('light');
    if (tg?.BackButton) {
      tg.BackButton.show();
      tg.BackButton.onClick(closeDrawer);
    }
  }

  function closeDrawer() {
    drawerBackdrop.classList.add('hidden');
    document.body.style.overflow = '';
    document.querySelector('.app-container').inert = false;
    drawerTrigger?.focus();
    triggerHaptic('light');
    if (tg?.BackButton) {
      tg.BackButton.hide();
      tg.BackButton.offClick(closeDrawer);
    }
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Listeners
  daysNav.addEventListener('click', (e) => {
    const tab = e.target.closest('.tab-pill');
    if (!tab) return;
    const day = tab.dataset.day;
    if (day && day !== activeDay) {
      activeDay = day;
      triggerHaptic('selection');
      renderDayTabs();
      renderLessons();
    }
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    clearSearchBtn.classList.toggle('hidden', searchQuery.length === 0);
    renderLessons();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    triggerHaptic('light');
    renderLessons();
    searchInput.focus();
  });

  burgerBtn.addEventListener('click', openDrawer);
  quickBellsBtn.addEventListener('click', openDrawer);
  closeDrawerBtn.addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', (e) => {
    if (e.target === drawerBackdrop) closeDrawer();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !drawerBackdrop.classList.contains('hidden')) closeDrawer();
  });

  async function refreshStatus() {
    if (document.hidden || refreshing) return;
    refreshing = true;
    try {
      if (!scheduleData) { await loadData(); return; }
      statusData = await getJSON('/api/status');
      updateDate();
      renderHero();
      renderLessons();
    } catch (e) {
      currentDateBadge.textContent = 'Нет связи · данные могут устареть';
    } finally {
      refreshing = false;
    }
  }
  setInterval(refreshStatus, 25000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshStatus();
  });

  // Initial load
  loadData();
});
