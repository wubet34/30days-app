/* =============================================
   30-DAY TRANSFORMATION TRACKER – APP LOGIC
   ============================================= */

'use strict';

// ─────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────
const TOTAL_DAYS = 30;
const XP_PER_TASK = 20;
const XP_PER_DAY  = 100;
const STORAGE_KEY  = 'transform30_v2';
const START_DATE_KEY = 'transform30_startDate';

const TASKS = [
  {
    id: 'body',
    name: 'Body Workout',
    desc: 'Complete your daily workout session',
    icon: '💪',
    cat: 'Body',
    catClass: 'cat-body'
  },
  {
    id: 'coding',
    name: 'Coding Study',
    desc: 'Study code for 2–4 hours (PERN, DSA, projects)',
    icon: '💻',
    cat: 'Code',
    catClass: 'cat-coding'
  },
  {
    id: 'movement',
    name: 'Movement Walk',
    desc: 'Walk 20–30 minutes outside',
    icon: '🚶',
    cat: 'Move',
    catClass: 'cat-move'
  },
  {
    id: 'discipline',
    name: 'Sleep Discipline',
    desc: 'Sleep before 12 AM tonight',
    icon: '🌙',
    cat: 'Disc',
    catClass: 'cat-disc'
  },
  {
    id: 'social',
    name: 'Social Interaction',
    desc: 'Talk or meaningfully interact with someone',
    icon: '🤝',
    cat: 'Social',
    catClass: 'cat-social'
  }
];

const QUOTES = [
  'Every rep counts. Every line of code counts. Every step counts.',
  'Small steps every day = massive change over time.',
  'You are building discipline. Keep going.',
  'The version of you in 30 days is watching right now.',
  'Discipline is the bridge between goals and accomplishment.',
  'Hard days build the strongest people.',
  'You showed up. That already separates you.',
  'Don\'t count the days — make the days count.',
  'Your only competition is who you were yesterday.',
  'Progress is not always visible. It\'s always real.',
  'The habit you build today is the character you own tomorrow.',
  'Momentum is earned. You\'re earning it.',
  'Excellence is not a sprint. It\'s 30 days of showing up.',
  'Rest if you must. But do not quit.',
  'You are becoming who you want to be. One day at a time.'
];

const MOTIVATIONAL = [
  'Keep going 🔥',
  'You are building discipline 💪',
  'Small steps = big change ⚡',
  'Stay locked in 🎯',
  'Built different 🏆'
];

const ACHIEVEMENTS = [
  { id: 'first_day',   icon: '🌱', name: 'First Step',      desc: 'Complete Day 1',            check: (s) => s.completedDays >= 1 },
  { id: 'streak3',     icon: '🔥', name: 'On Fire',         desc: '3-day streak',               check: (s) => s.streak >= 3 },
  { id: 'streak7',     icon: '⚡', name: 'Week Warrior',    desc: '7-day streak',               check: (s) => s.streak >= 7 },
  { id: 'halfway',     icon: '🎯', name: 'Halfway There',   desc: 'Reach Day 15',               check: (s) => s.completedDays >= 15 },
  { id: 'streak14',    icon: '💎', name: 'Fortnight Beast', desc: '14-day streak',              check: (s) => s.streak >= 14 },
  { id: 'all_cats',    icon: '🌟', name: 'Full Stack Day',  desc: 'Complete all 5 tasks in a day', check: (s) => s.perfectDays >= 1 },
  { id: 'xp500',       icon: '🚀', name: 'XP Grinder',      desc: 'Earn 500 XP',                check: (s) => s.xp >= 500 },
  { id: 'xp2000',      icon: '🏆', name: 'Elite Mode',      desc: 'Earn 2000 XP',               check: (s) => s.xp >= 2000 },
  { id: 'finished',    icon: '👑', name: '30-Day Legend',   desc: 'Complete all 30 days',       check: (s) => s.completedDays >= 30 }
];

// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
let state = {
  days: {},          // { "1": { body: true, coding: false, ... }, ... }
  currentDay: 1,
  xp: 0,
  streak: 0,
  completedDays: 0,
  perfectDays: 0,
  unlockedAchievements: []
};

let deferredPrompt = null;
let currentView = 'today';
let startDate = null;

// ─────────────────────────────────────────────
// STORAGE
// ─────────────────────────────────────────────
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch(e) { console.error('Save failed', e); }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...state, ...parsed };
    }
  } catch(e) {
    console.error('Load failed', e);
  }
}

function getStartDate() {
  let d = localStorage.getItem(START_DATE_KEY);
  if (!d) {
    d = new Date().toISOString().split('T')[0];
    localStorage.setItem(START_DATE_KEY, d);
  }
  return new Date(d);
}

// ─────────────────────────────────────────────
// COMPUTED / HELPERS
// ─────────────────────────────────────────────
function getDayData(dayNum) {
  return state.days[dayNum] || {};
}

function getCompletedCount(dayNum) {
  const d = getDayData(dayNum);
  return TASKS.filter(t => d[t.id]).length;
}

function isDayComplete(dayNum) {
  return getCompletedCount(dayNum) === TASKS.length;
}

function getOverallProgress() {
  let totalTasks = TOTAL_DAYS * TASKS.length;
  let doneTasks = 0;
  for (let i = 1; i <= TOTAL_DAYS; i++) {
    doneTasks += getCompletedCount(i);
  }
  return Math.round((doneTasks / totalTasks) * 100);
}

function computeStreak() {
  let streak = 0;
  for (let i = state.currentDay - 1; i >= 1; i--) {
    if (isDayComplete(i)) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function computeCompletedDays() {
  let count = 0;
  for (let i = 1; i <= TOTAL_DAYS; i++) {
    if (isDayComplete(i)) count++;
  }
  return count;
}

function computePerfectDays() {
  let count = 0;
  for (let i = 1; i <= TOTAL_DAYS; i++) {
    if (isDayComplete(i)) count++;
  }
  return count;
}

function computeXP() {
  let xp = 0;
  for (let i = 1; i <= TOTAL_DAYS; i++) {
    const cnt = getCompletedCount(i);
    xp += cnt * XP_PER_TASK;
    if (isDayComplete(i)) xp += XP_PER_DAY - (TASKS.length * XP_PER_TASK);
  }
  return xp;
}

function getPhase(dayNum) {
  if (dayNum <= 10)  return { name: 'RESET PHASE',   label: 'Days 1–10',  cls: '' };
  if (dayNum <= 20)  return { name: 'BUILD PHASE',   label: 'Days 11–20', cls: 'phase-build' };
  return               { name: 'UPGRADE PHASE', label: 'Days 21–30', cls: 'phase-upgrade' };
}

function getDayPhaseClass(dayNum) {
  if (dayNum <= 10)  return 'phase-reset';
  if (dayNum <= 20)  return 'phase-build';
  return 'phase-upgrade';
}

function getQuote() {
  const idx = (state.currentDay - 1) % QUOTES.length;
  return QUOTES[idx];
}

function getMotivational() {
  return MOTIVATIONAL[Math.floor(Math.random() * MOTIVATIONAL.length)];
}

function getDayLabel(dayNum) {
  const d = new Date(startDate);
  d.setDate(d.getDate() + dayNum - 1);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// ─────────────────────────────────────────────
// RENDER – TODAY VIEW
// ─────────────────────────────────────────────
function renderTasks() {
  const grid = document.getElementById('tasksGrid');
  const dayData = getDayData(state.currentDay);
  
  grid.innerHTML = TASKS.map(task => {
    const done = !!dayData[task.id];
    return `
      <div class="task-card ${done ? 'done' : ''}" 
           onclick="toggleTask('${task.id}')"
           role="checkbox"
           aria-checked="${done}"
           tabindex="0">
        <div class="task-check">${done ? '✓' : ''}</div>
        <div class="task-icon">${task.icon}</div>
        <div class="task-content">
          <div class="task-name">${task.name}</div>
          <div class="task-desc">${task.desc}</div>
        </div>
        <div class="task-cat ${task.catClass}">${task.cat}</div>
      </div>
    `;
  }).join('');

  // keyboard support
  grid.querySelectorAll('.task-card').forEach(card => {
    card.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        card.click();
      }
    });
  });
}

function renderDayHeader() {
  document.getElementById('dayNumber').textContent = `Day ${state.currentDay}`;
  document.getElementById('dayDate').textContent = getDayLabel(state.currentDay);

  const phase = getPhase(state.currentDay);
  const banner = document.getElementById('phaseBanner');
  banner.className = `phase-banner ${phase.cls}`;
  document.getElementById('phaseLabel').textContent = phase.name;
  document.getElementById('phaseDays').textContent = phase.label;

  document.getElementById('prevBtn').disabled = state.currentDay <= 1;
  document.getElementById('nextBtn').disabled = state.currentDay >= TOTAL_DAYS;

  document.getElementById('quoteText').textContent = getQuote();
}

function renderProgress() {
  const count = getCompletedCount(state.currentDay);
  const total = TASKS.length;
  const pct = Math.round((count / total) * 100);

  document.getElementById('dailyPct').textContent = `${count} / ${total}`;
  document.getElementById('dailyFill').style.width = `${pct}%`;

  const overall = getOverallProgress();
  document.getElementById('overallPct').textContent = `${overall}%`;
  document.getElementById('overallFill').style.width = `${overall}%`;

  // Streak & XP
  state.streak = computeStreak();
  state.xp = computeXP();
  state.completedDays = computeCompletedDays();
  state.perfectDays = computePerfectDays();

  document.getElementById('streakCount').textContent = state.streak;
  document.getElementById('xpCount').textContent = state.xp.toLocaleString();

  // Complete banner
  const banner = document.getElementById('completeBanner');
  if (isDayComplete(state.currentDay)) {
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

// ─────────────────────────────────────────────
// TOGGLE TASK
// ─────────────────────────────────────────────
function toggleTask(taskId) {
  if (!state.days[state.currentDay]) {
    state.days[state.currentDay] = {};
  }

  const wasComplete = isDayComplete(state.currentDay);
  state.days[state.currentDay][taskId] = !state.days[state.currentDay][taskId];
  const isNowComplete = isDayComplete(state.currentDay);

  saveState();
  renderTasks();
  renderProgress();
  checkAchievements();

  if (!wasComplete && isNowComplete) {
    triggerDayComplete();
  }
}

function triggerDayComplete() {
  showConfetti();
  // Schedule a short notification if permission granted
  if (Notification.permission === 'granted') {
    new Notification('🏆 Day Complete!', {
      body: `${getMotivational()} +100 XP earned!`,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-72.png',
      tag: 'day-complete'
    });
  }
}

// ─────────────────────────────────────────────
// CONFETTI
// ─────────────────────────────────────────────
function showConfetti() {
  const colors = ['#3b82f6','#a855f7','#22c55e','#f97316','#eab308','#ec4899'];
  for (let i = 0; i < 40; i++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.cssText = `
        left: ${Math.random() * 100}%;
        top: -10px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        --dur: ${0.8 + Math.random() * 1.2}s;
        transform: rotate(${Math.random() * 360}deg);
        width: ${4 + Math.random() * 8}px;
        height: ${4 + Math.random() * 8}px;
      `;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2500);
    }, i * 40);
  }
}

// ─────────────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────────────
function navigateDay(delta) {
  const next = state.currentDay + delta;
  if (next < 1 || next > TOTAL_DAYS) return;
  state.currentDay = next;
  saveState();
  renderAll();
}

function goToDay(dayNum) {
  state.currentDay = dayNum;
  saveState();
  showView('today');
  renderAll();
}

// ─────────────────────────────────────────────
// VIEW SWITCHING
// ─────────────────────────────────────────────
function showView(view) {
  currentView = view;

  // Hide all panels
  document.querySelectorAll('.view-panel').forEach(p => p.classList.add('hidden'));

  // Update bottom nav
  document.querySelectorAll('.bnav-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.getElementById(`bnav-${view}`);
  if (activeBtn) activeBtn.classList.add('active');

  // Show app or panel
  const mainContent = document.querySelector('.header, .day-nav, .quote-card, .daily-progress-wrap, .tasks-grid, .complete-banner');
  
  if (view === 'today') {
    document.querySelector('.header').style.display = '';
    document.querySelector('.day-nav').style.display = '';
    document.querySelector('.quote-card').style.display = '';
    document.querySelector('.daily-progress-wrap').style.display = '';
    document.querySelector('.tasks-grid').style.display = '';
    document.querySelector('.complete-banner').style.display = '';
  } else {
    // hide main content
    document.querySelector('.header').style.display = 'none';
    document.querySelector('.day-nav').style.display = 'none';
    document.querySelector('.quote-card').style.display = 'none';
    document.querySelector('.daily-progress-wrap').style.display = 'none';
    document.querySelector('.tasks-grid').style.display = 'none';
    document.querySelector('.complete-banner').style.display = 'none';

    const panel = document.getElementById(`view-${view}`);
    if (panel) {
      panel.classList.remove('hidden');
      if (view === 'overview') renderOverview();
      if (view === 'stats') renderStats();
    }
  }
}

// ─────────────────────────────────────────────
// OVERVIEW RENDER
// ─────────────────────────────────────────────
function renderOverview() {
  const grid = document.getElementById('dayGrid');
  grid.innerHTML = '';

  for (let i = 1; i <= TOTAL_DAYS; i++) {
    const cnt = getCompletedCount(i);
    const pct = Math.round((cnt / TASKS.length) * 100);
    const complete = cnt === TASKS.length;
    const partial = cnt > 0 && !complete;
    const isCurrent = i === state.currentDay;
    const phaseClass = getDayPhaseClass(i);

    const cell = document.createElement('div');
    cell.className = `day-cell ${phaseClass} ${complete ? 'done' : ''} ${partial ? 'partial' : ''} ${isCurrent ? 'current' : ''}`;
    cell.innerHTML = `
      <span class="dc-num">${i}</span>
      <div class="dc-bar"><div class="dc-fill" style="width:${pct}%"></div></div>
    `;
    cell.title = `Day ${i} – ${cnt}/${TASKS.length} tasks`;
    cell.onclick = () => goToDay(i);
    grid.appendChild(cell);
  }
}

// ─────────────────────────────────────────────
// STATS RENDER
// ─────────────────────────────────────────────
function renderStats() {
  const statsGrid = document.getElementById('statsGrid');
  const totalTasks = () => {
    let n = 0;
    for (let i = 1; i <= TOTAL_DAYS; i++) n += getCompletedCount(i);
    return n;
  };

  const stats = [
    { icon: '🔥', val: state.streak, label: 'Day Streak' },
    { icon: '⚡', val: state.xp.toLocaleString(), label: 'Total XP' },
    { icon: '✅', val: state.completedDays, label: 'Days Done' },
    { icon: '📋', val: totalTasks(), label: 'Tasks Done' },
    { icon: '📊', val: `${getOverallProgress()}%`, label: 'Progress' },
    { icon: '🏆', val: state.perfectDays, label: 'Perfect Days' }
  ];

  statsGrid.innerHTML = stats.map(s => `
    <div class="stat-card">
      <div class="stat-icon">${s.icon}</div>
      <div class="stat-val">${s.val}</div>
      <div class="stat-label">${s.label}</div>
    </div>
  `).join('');

  // Achievements
  const achGrid = document.getElementById('achievementsGrid');
  achGrid.innerHTML = '<h3>Achievements</h3><div class="achieve-list">' +
    ACHIEVEMENTS.map(a => {
      const unlocked = state.unlockedAchievements.includes(a.id);
      return `
        <div class="achieve-item ${unlocked ? 'unlocked' : ''}">
          <div class="achieve-icon">${a.icon}</div>
          <div class="achieve-info">
            <div class="achieve-name">${a.name}</div>
            <div class="achieve-desc">${a.desc}</div>
          </div>
          ${unlocked ? '<div class="achieve-badge">UNLOCKED</div>' : ''}
        </div>
      `;
    }).join('') + '</div>';
}

// ─────────────────────────────────────────────
// ACHIEVEMENTS
// ─────────────────────────────────────────────
function checkAchievements() {
  const before = [...state.unlockedAchievements];
  ACHIEVEMENTS.forEach(a => {
    if (!state.unlockedAchievements.includes(a.id) && a.check(state)) {
      state.unlockedAchievements.push(a.id);
    }
  });
  if (state.unlockedAchievements.length > before.length) {
    const newOnes = state.unlockedAchievements.filter(id => !before.includes(id));
    newOnes.forEach(id => {
      const ach = ACHIEVEMENTS.find(a => a.id === id);
      if (ach) showAchievementToast(ach);
    });
    saveState();
  }
}

function showAchievementToast(ach) {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position:fixed; top:calc(var(--safe-top,0px) + 70px); left:50%;
    transform:translateX(-50%);
    background:rgba(234,179,8,0.12); border:1px solid rgba(234,179,8,0.4);
    border-radius:12px; padding:12px 16px; z-index:300;
    display:flex; align-items:center; gap:10px;
    width:calc(100% - 32px); max-width:440px;
    font-family:'Syne',sans-serif; font-size:0.85rem; font-weight:700;
    color:#facc15; animation:slideDown 0.4s cubic-bezier(0.34,1.56,0.64,1);
    box-shadow:0 0 24px rgba(234,179,8,0.2);
  `;
  toast.innerHTML = `
    <span style="font-size:1.6rem">${ach.icon}</span>
    <div>
      <div>Achievement Unlocked!</div>
      <div style="font-size:0.7rem;color:#a0a0c0;font-family:'Space Mono',monospace">${ach.name}</div>
    </div>
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// ─────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────
function askNotificationPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    scheduleNotifications();
    return;
  }
  if (Notification.permission === 'denied') return;

  // Show custom toast first
  showNotifToast();
}

function showNotifToast() {
  const existing = document.getElementById('notifToast');
  if (existing) return;

  const toast = document.createElement('div');
  toast.id = 'notifToast';
  toast.className = 'notif-toast';
  toast.innerHTML = `
    <div class="notif-toast-text">
      <strong>🔔 Daily Reminders</strong>
      Enable notifications for 8 AM daily check-in reminders
    </div>
    <button class="notif-allow" id="notifAllow">Allow</button>
  `;
  document.body.appendChild(toast);

  document.getElementById('notifAllow').addEventListener('click', () => {
    Notification.requestPermission().then(perm => {
      toast.remove();
      if (perm === 'granted') {
        scheduleNotifications();
        new Notification('🔥 30-Day Transformation', {
          body: 'Reminders enabled! We\'ll check in every day at 8 AM.',
          icon: 'icons/icon-192.png',
          badge: 'icons/icon-72.png'
        });
      }
    });
  });

  // Auto-dismiss after 8 seconds
  setTimeout(() => { if (document.getElementById('notifToast')) toast.remove(); }, 8000);
}

function scheduleNotifications() {
  if (!('serviceWorker' in navigator) || Notification.permission !== 'granted') return;

  const now = new Date();
  const target = new Date();
  target.setHours(8, 0, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);

  const delay = target - now;

  // Schedule via setTimeout for the current session
  setTimeout(() => {
    triggerMorningNotification();
    // Re-schedule daily
    setInterval(triggerMorningNotification, 24 * 60 * 60 * 1000);
  }, delay);
}

function triggerMorningNotification() {
  if (Notification.permission !== 'granted') return;
  new Notification('🔥 Time for your 30-Day Transformation tasks', {
    body: `Day ${state.currentDay} – ${getMotivational()}`,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-72.png',
    tag: 'daily-reminder',
    requireInteraction: false
  });
}

// ─────────────────────────────────────────────
// INSTALL PROMPT (PWA)
// ─────────────────────────────────────────────
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;

  // Show install toast after 3 seconds
  setTimeout(() => {
    const toast = document.getElementById('installToast');
    if (toast) toast.classList.remove('hidden');
  }, 3000);
});

function setupInstallPrompt() {
  const installBtn = document.getElementById('installBtn');
  const dismissBtn = document.getElementById('dismissInstall');
  const toast = document.getElementById('installToast');

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    toast.classList.add('hidden');
  });

  dismissBtn.addEventListener('click', () => {
    toast.classList.add('hidden');
  });
}

window.addEventListener('appinstalled', () => {
  const toast = document.getElementById('installToast');
  if (toast) toast.classList.add('hidden');
  deferredPrompt = null;
});

// ─────────────────────────────────────────────
// SERVICE WORKER
// ─────────────────────────────────────────────
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js')
      .then(reg => {
        console.log('[SW] Registered:', reg.scope);
      })
      .catch(err => console.error('[SW] Failed:', err));
  }
}

// ─────────────────────────────────────────────
// DETECT CURRENT DAY
// ─────────────────────────────────────────────
function detectCurrentDay() {
  const start = getStartDate();
  const today = new Date();
  today.setHours(0,0,0,0);
  start.setHours(0,0,0,0);
  const diff = Math.floor((today - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.min(Math.max(diff, 1), TOTAL_DAYS);
}

// ─────────────────────────────────────────────
// RENDER ALL
// ─────────────────────────────────────────────
function renderAll() {
  renderDayHeader();
  renderTasks();
  renderProgress();
  checkAchievements();
}

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
function init() {
  loadState();
  startDate = getStartDate();

  // Set current day to today's calculated day (but allow manual nav)
  if (!localStorage.getItem('transform30_lastDay')) {
    state.currentDay = detectCurrentDay();
  }
  // Clamp
  state.currentDay = Math.min(Math.max(state.currentDay || 1, 1), TOTAL_DAYS);

  renderAll();
  setupInstallPrompt();
  registerServiceWorker();

  // Show app after splash
  setTimeout(() => {
    const splash = document.getElementById('splash');
    const app = document.getElementById('app');
    splash.style.opacity = '0';
    splash.style.transition = 'opacity 0.5s ease';
    setTimeout(() => {
      splash.classList.add('hidden');
      app.classList.remove('hidden');
      // Ask for notifications after app is shown
      setTimeout(askNotificationPermission, 2000);
    }, 500);
  }, 2000);
}

// ─────────────────────────────────────────────
// KEYBOARD NAV
// ─────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (currentView !== 'today') return;
  if (e.key === 'ArrowLeft')  navigateDay(-1);
  if (e.key === 'ArrowRight') navigateDay(1);
});

// ─────────────────────────────────────────────
// VISIBILITY CHANGE – Update day on return
// ─────────────────────────────────────────────
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    const today = detectCurrentDay();
    if (today !== state.currentDay && today <= TOTAL_DAYS) {
      state.currentDay = today;
      saveState();
      renderAll();
    }
  }
});

// ─────────────────────────────────────────────
// START
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
