// @ts-nocheck
// ═══════════════════════════════
//  DATA
// ═══════════════════════════════
let currentPage = 'home';
let currentUser = null;
let userXP = 0;
let userStreak = 0;
let currentLevel = 'starter';
let timerInterval = null;
let timerRunning = false;
let timerMode = 'pomodoro';
let timerSettings = { pomodoro: 25, short: 5, long: 15, deep: 50 };
let timerSeconds = 25 * 60;
let timerTotal = 25 * 60;
let sessionsCompleted = 0;
let sessionsDoneToday = 0;
let minutesToday = 0;
let quizzesToday = 0;
let wordsToday = 0;
let qLevel = 'all', qType = 'definition', qScore = 0, qStreak = 0, qTotal = 0, qCurrent = null, qLocked = false;
let vocabCurrentCat = 'all';
let vocabSortMode = 'default';
let assessScore = 0;
let assessQIdx = 0;
let assessLocked = false;
let assessChosenLevel = 'a1';
// ═══════════════════════════════
//  NAVIGATION
// ═══════════════════════════════
function goPage(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const pg = document.getElementById('page-' + id);
    if (pg)
        pg.classList.add('active');
    // Sidebar active
    document.querySelectorAll('.sb-item').forEach(b => {
        b.classList.toggle('active', b.dataset.page === id);
    });
    currentPage = id;
    if (id === 'dashboard')
        buildDashboard();
    if (id === 'reading')
        initReading();
    if (id === 'srs')
        initSRS();
    if (id === 'goals')
        renderGoals();
    if (id === 'profile')
        renderProfile();
    if (id === 'community')
        initChat();
    if (id === 'notes')
        renderNotes();
}
function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sb-overlay').classList.add('show');
}
function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sb-overlay').classList.remove('show');
}
function toggleMobileNav() { openSidebar(); }
// ═══════════════════════════════
//  AUTH
// ═══════════════════════════════
function openLoginModal() { document.getElementById('login-overlay').classList.add('show'); }
function closeLoginModal(e) { if (!e || e.target.id === 'login-overlay')
    document.getElementById('login-overlay').classList.remove('show'); }
function switchModalTab(t) {
    document.querySelectorAll('.modal-tab').forEach((b, i) => b.classList.toggle('active', ['login', 'signup'][i] === t));
    document.querySelectorAll('.modal-panel').forEach(p => p.classList.remove('active'));
    document.getElementById('modal-panel-' + t).classList.add('active');
}
function doLogin() {
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-pass').value;
    if (!email || !pass) {
        alert('Please enter email and password.');
        return;
    }
    const name = email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1);
    loginUser(name);
}
function doSignup() {
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    if (!name || !email) {
        alert('Please fill in all fields.');
        return;
    }
    loginUser(name);
}
function loginUser(name) {
    currentUser = { name };
    const saved = loadProgress(name);
    userXP = saved.xp;
    userStreak = saved.streak;
    document.getElementById('login-overlay').classList.remove('show');
    // Update sidebar user card
    const card = document.getElementById('sb-user-card');
    if (card) {
        card.style.display = 'flex';
        document.getElementById('sb-avatar').textContent = name.charAt(0).toUpperCase();
        document.getElementById('sb-username').textContent = name;
        document.getElementById('sb-streak').textContent = '🔥 ' + userStreak;
        document.getElementById('sb-xp').textContent = '⭐ ' + userXP + ' XP';
    }
    // Topbar stats
    const ts = document.getElementById('tb-streak');
    const tx = document.getElementById('tb-xp');
    if (ts) {
        ts.textContent = '🔥 ' + userStreak;
        ts.style.display = '';
    }
    if (tx) {
        tx.textContent = '⭐ ' + userXP;
        tx.style.display = '';
    }
    // Show sign-out, hide sign-in
    document.getElementById('sb-signin-btn').style.display = 'none';
    document.getElementById('sb-signout-btn').style.display = 'block';
    // Legacy pill (hidden but used elsewhere)
    document.getElementById('nav-login-btn').style.display = 'none';
    const pill = document.getElementById('user-pill');
    pill.classList.add('show');
    document.getElementById('user-avatar-letter').textContent = name.charAt(0).toUpperCase();
    document.getElementById('user-pill-name').textContent = name;
    document.getElementById('pill-streak').textContent = '🔥 ' + userStreak;
    document.getElementById('pill-xp').textContent = '⭐ ' + userXP + ' XP';
    if (currentPage === 'dashboard')
        buildDashboard();
}
function doSignOut() {
    currentUser = null;
    userXP = 0;
    userStreak = 0;
    const card = document.getElementById('sb-user-card');
    if (card)
        card.style.display = 'none';
    document.getElementById('sb-signin-btn').style.display = 'block';
    document.getElementById('sb-signout-btn').style.display = 'none';
    const ts = document.getElementById('tb-streak');
    const tx = document.getElementById('tb-xp');
    if (ts)
        ts.style.display = 'none';
    if (tx)
        tx.style.display = 'none';
    document.getElementById('user-pill').classList.remove('show');
    document.getElementById('nav-login-btn').style.display = '';
    goPage('home');
}
function toggleUserMenu() {
    const m = document.getElementById('login-overlay');
    m.classList.toggle('show');
}
// ═══════════════════════════════
//  LEVEL SELECTION
// ═══════════════════════════════
function selectLevel(lvl, btn) {
    document.querySelectorAll('.level-sel-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    currentLevel = lvl;
}
// ── Jump to Level Practice (quiz) pre-filtered to a CEFR level ──
function goQuizLevel(lvl) {
    goPage('quiz');
    qLevel = lvl;
    qScore = 0;
    qStreak = 0;
    qTotal = 0;
    document.querySelectorAll('.level-btn').forEach(b => {
        b.className = 'level-btn' + (b.textContent.toLowerCase() === lvl ? ' active-' + lvl : '');
    });
    updateQStats();
    nextQ();
}
// ═══════════════════════════════
//  ALPHABET
// ═══════════════════════════════
function buildAlphaGrid(view) {
    let letters = alphabetData;
    if (view === 'lower')
        letters = alphabetData;
    if (view === 'vowels')
        letters = alphabetData.filter(x => x.vowel);
    if (view === 'consonants')
        letters = alphabetData.filter(x => !x.vowel);
    const lower = (view === 'lower');
    const grid = document.getElementById('alpha-grid');
    grid.innerHTML = letters.map(a => `
    <div class="alpha-cell" onclick="showAlphaDetail(${JSON.stringify(a).replace(/"/g, "'")})">
      <span class="letter">${lower ? a.l.toLowerCase() : a.l}</span>
      <span class="phonetic">${a.ph}</span>
      <span class="example">${a.w[0]}</span>
    </div>`).join('');
}
function switchAlphaView(v, btn) {
    document.querySelectorAll('#alpha-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    buildAlphaGrid(v);
    document.getElementById('alpha-detail').classList.remove('show');
}
function showAlphaDetail(a) {
    const d = document.getElementById('alpha-detail');
    document.getElementById('ad-big').textContent = a.l;
    document.getElementById('ad-lower').textContent = a.l.toLowerCase();
    document.getElementById('ad-ipa').textContent = a.ipa;
    for (let i = 0; i < 3; i++) {
        document.getElementById('ad-w' + (i + 1)).textContent = a.w[i];
        document.getElementById('ad-d' + (i + 1)).textContent = a.d[i];
    }
    d.classList.add('show');
    d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
// ═══════════════════════════════
//  LESSONS
// ═══════════════════════════════
const levelKeys = ['starter', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const levelLabels = { starter: '🌱 Starter', a1: '☀️ A1 Beginner', a2: '🌤️ A2 Elementary', b1: '⛅ B1 Intermediate', b2: '🌬️ B2 Upper-Int.', c1: '🌪️ C1 Advanced', c2: '⚡ C2 Proficient' };
function buildLessonTabs() {
    const el = document.getElementById('lesson-tabs');
    el.innerHTML = '';
    levelKeys.forEach((k, i) => {
        const btn = document.createElement('button');
        btn.className = 'tab-btn' + (i === 0 ? ' active' : '');
        btn.textContent = levelLabels[k];
        btn.onclick = () => {
            document.querySelectorAll('#lesson-tabs .tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            buildLessons(k);
        };
        el.appendChild(btn);
    });
}
function buildLessons(lvl) {
    const data = lessonsData[lvl];
    const done = data.filter(x => x.done).length;
    const pct = Math.round(done / data.length * 100);
    document.getElementById('lesson-list').innerHTML = data.map(l => `
    <div class="lesson-row" onclick="awardXP(10)">
      <div class="lesson-num${l.done ? ' done' : ''}">${l.done ? '✓' : l.n}</div>
      <div class="lesson-info">
        <h4>${l.t}</h4>
        <p>${l.d}</p>
      </div>
      <div class="lesson-status${l.done ? ' done' : ''}">${l.done ? '✓ Done' : '→'}</div>
    </div>`).join('');
    document.getElementById('lesson-progress').style.width = pct + '%';
    document.getElementById('lesson-pct').textContent = pct + '%';
}
function buildGrammarTabs() {
    const el = document.getElementById('grammar-tabs');
    el.innerHTML = '';
    levelKeys.forEach((k, i) => {
        const btn = document.createElement('button');
        btn.className = 'tab-btn' + (i === 0 ? ' active' : '');
        btn.textContent = levelLabels[k];
        btn.onclick = () => {
            document.querySelectorAll('#grammar-tabs .tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            buildGrammar(k);
        };
        el.appendChild(btn);
    });
}
function buildGrammar(lvl) {
    document.getElementById('grammar-list').innerHTML = grammarData[lvl].map(g => `
    <div class="grammar-card">
      <div class="g-title">
        <span>${g.t}</span>
        <span class="badge ${g.badge}">${g.badge.toUpperCase()}</span>
      </div>
      <div class="g-rule">${g.rule}</div>
      <div class="g-example">${g.ex}</div>
    </div>`).join('');
}
// ═══════════════════════════════
//  VOCABULARY
// ═══════════════════════════════
const vocabCats = ['all', 'Greetings', 'Food', 'Colors', 'Numbers', 'Family', 'People', 'Places', 'Objects', 'Adjectives', 'Actions', 'Nature', 'Abstract', 'Culture', 'Adverbs', 'Connectives', 'Prepositions', 'Time'];
function buildVocabCatTabs() {
    const el = document.getElementById('vocab-cat-tabs');
    el.innerHTML = '';
    const cats = ['all', ...[...new Set(vocabData.map(v => v.cat))].sort()];
    cats.forEach((c, i) => {
        const btn = document.createElement('button');
        btn.className = 'tab-btn' + (i === 0 ? ' active' : '');
        btn.textContent = c === 'all' ? 'All Categories' : c;
        btn.onclick = () => {
            document.querySelectorAll('#vocab-cat-tabs .tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            vocabCurrentCat = c;
            filterVocab();
        };
        el.appendChild(btn);
    });
}
function getFilteredVocab() {
    const q = document.getElementById('vocab-search').value.trim().toLowerCase();
    let list = vocabData;
    if (vocabCurrentCat !== 'all')
        list = list.filter(v => v.cat === vocabCurrentCat);
    if (q)
        list = list.filter(v => v.w.toLowerCase().includes(q) || v.def.toLowerCase().includes(q) || v.ex.toLowerCase().includes(q));
    if (vocabSortMode === 'az')
        list = [...list].sort((a, b) => a.w.localeCompare(b.w));
    if (vocabSortMode === 'za')
        list = [...list].sort((a, b) => b.w.localeCompare(a.w));
    if (vocabSortMode === 'level')
        list = [...list].sort((a, b) => levelKeys.indexOf(a.lvl) - levelKeys.indexOf(b.lvl));
    return list;
}
function buildVocab() {
    buildVocabCatTabs();
    filterVocab();
}
function filterVocab() {
    const list = getFilteredVocab();
    document.getElementById('vocab-count').textContent = list.length + ' word' + (list.length !== 1 ? 's' : '');
    document.getElementById('vocab-list').innerHTML = list.map(v => `
    <div class="vocab-entry">
      <div>
        <div class="vocab-word">${v.w}</div>
        <div class="vocab-ipa">${v.ipa}</div>
        <div class="vocab-def">${v.def}</div>
        <div class="vocab-example">"${v.ex}"</div>
      </div>
      <div class="vocab-meta">
        <span class="badge ${v.lvl}">${v.lvl.toUpperCase()}</span>
        <div class="vocab-cat">${v.cat}</div>
      </div>
    </div>`).join('');
}
function sortVocab(mode, btn) {
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    vocabSortMode = mode;
    filterVocab();
}
// ═══════════════════════════════
//  QUIZ
// ═══════════════════════════════
function initQuiz() {
    // Build level buttons
    const lbEl = document.getElementById('level-btns');
    lbEl.innerHTML = '';
    ['starter', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'all'].forEach(lv => {
        const btn = document.createElement('button');
        btn.className = 'level-btn' + (lv === 'all' ? ' active-all' : '');
        btn.textContent = lv === 'all' ? 'All Levels' : lv.toUpperCase();
        btn.onclick = () => {
            document.querySelectorAll('.level-btn').forEach(b => b.className = 'level-btn');
            btn.classList.add('active-' + lv);
            qLevel = lv;
            qScore = 0;
            qStreak = 0;
            qTotal = 0;
            updateQStats();
            nextQ();
        };
        if (lv === 'all')
            btn.classList.add('active-all');
        lbEl.appendChild(btn);
    });
    // Build type buttons
    const tbEl = document.getElementById('type-btns');
    tbEl.innerHTML = '';
    [{ id: 'definition', l: 'Definition' }, { id: 'synonym', l: 'Synonym/Antonym' }, { id: 'fill', l: 'Fill the Gap' }, { id: 'spelling', l: 'Spelling' }].forEach((t, i) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-type-btn' + (i === 0 ? ' active' : '');
        btn.textContent = t.l;
        btn.onclick = () => {
            document.querySelectorAll('.quiz-type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            qType = t.id;
            qScore = 0;
            qStreak = 0;
            qTotal = 0;
            updateQStats();
            nextQ();
        };
        tbEl.appendChild(btn);
    });
    nextQ();
}
function getQPool() {
    let list = vocabData;
    if (qLevel !== 'all')
        list = list.filter(v => v.lvl === qLevel);
    return list.length >= 4 ? list : vocabData;
}
function shuffle(a) { return [...a].sort(() => Math.random() - .5); }
function updateQStats() {
    document.getElementById('q-score').textContent = qScore;
    document.getElementById('q-streak').textContent = qStreak;
    document.getElementById('q-total').textContent = qTotal;
    document.getElementById('q-acc').textContent = qTotal ? Math.round(qScore / qTotal * 100) + '%' : '—';
}
function nextQ() {
    qLocked = false;
    document.getElementById('quiz-feedback').textContent = '';
    const pool = getQPool();
    if (pool.length < 4)
        return;
    qCurrent = pool[Math.floor(Math.random() * pool.length)];
    let q = '', hint = '', sub = '', correct = '';
    if (qType === 'definition') {
        q = qCurrent.w;
        hint = 'What does this word mean?';
        sub = qCurrent.ipa;
        correct = qCurrent.def;
    }
    else if (qType === 'synonym') {
        q = qCurrent.def;
        hint = 'Which word matches this definition?';
        correct = qCurrent.w;
    }
    else if (qType === 'fill') {
        const ex = qCurrent.ex.replace(new RegExp(qCurrent.w, 'gi'), '______');
        q = ex;
        hint = 'Choose the correct word:';
        correct = qCurrent.w;
        sub = qCurrent.def;
    }
    else if (qType === 'spelling') {
        const scrambled = qCurrent.w.split('').sort(() => Math.random() - .5).join('');
        q = scrambled;
        hint = 'Unscramble this word:';
        sub = qCurrent.def;
        correct = qCurrent.w;
    }
    const charEl = document.getElementById('quiz-char');
    charEl.textContent = q;
    charEl.classList.remove('pop');
    void charEl.offsetWidth;
    charEl.classList.add('pop');
    document.getElementById('quiz-hint').textContent = hint;
    document.getElementById('quiz-sub').textContent = sub;
    // Build options
    const wrongs = shuffle(pool.filter(p => p.w !== qCurrent.w)).slice(0, 3);
    let opts;
    if (qType === 'definition' || qType === 'fill') {
        opts = shuffle([{ a: correct }, ...wrongs.map(w => ({ a: w.def }))]);
    }
    else {
        opts = shuffle([{ a: correct }, ...wrongs.map(w => ({ a: w.w }))]);
    }
    const el = document.getElementById('quiz-opts');
    el.innerHTML = '';
    opts.forEach(o => {
        const b = document.createElement('button');
        b.className = 'quiz-opt';
        b.textContent = o.a;
        b.onclick = () => checkQ(o.a, correct, b);
        el.appendChild(b);
    });
}
function checkQ(chosen, correct, btn) {
    if (qLocked)
        return;
    qLocked = true;
    qTotal++;
    const fb = document.getElementById('quiz-feedback');
    if (chosen === correct) {
        btn.classList.add('correct');
        qScore++;
        qStreak++;
        fb.textContent = '✓ Correct!' + (qStreak > 1 ? ' 🔥 ' + qStreak + ' streak!' : '');
        fb.style.color = 'var(--green)';
        awardXP(5);
        wordsToday++;
    }
    else {
        btn.classList.add('wrong');
        qStreak = 0;
        document.querySelectorAll('.quiz-opt').forEach(b => { if (b.textContent === correct)
            b.classList.add('correct'); });
        fb.textContent = '✗ Answer: ' + correct;
        fb.style.color = 'var(--red)';
    }
    updateQStats();
    quizzesToday++;
    setTimeout(nextQ, 1500);
}
// ═══════════════════════════════
//  XP
// ═══════════════════════════════
function awardXP(amt) {
    userXP += amt;
    if (document.getElementById('pill-xp'))
        document.getElementById('pill-xp').textContent = '⭐ ' + userXP + ' XP';
    if (document.getElementById('xp-big'))
        document.getElementById('xp-big').textContent = userXP;
    if (document.getElementById('sb-xp'))
        document.getElementById('sb-xp').textContent = '⭐ ' + userXP + ' XP';
    if (document.getElementById('tb-xp'))
        document.getElementById('tb-xp').textContent = '⭐ ' + userXP;
    updateGoals();
}
// ═══════════════════════════════
//  TIMER
// ═══════════════════════════════
const timerLabels = { pomodoro: 'POMODORO', short: 'SHORT BREAK', long: 'LONG BREAK', deep: 'DEEP STUDY' };
const timerColors = { pomodoro: '#E8446A', short: '#2DD4BF', long: '#A78BFA', deep: '#5EA8FF' };
function setTimerMode(mode, btn) {
    if (timerRunning)
        resetTimer();
    timerMode = mode;
    document.querySelectorAll('.timer-mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    timerTotal = timerSettings[mode] * 60;
    timerSeconds = timerTotal;
    document.getElementById('timer-ring').style.stroke = timerColors[mode];
    document.documentElement.style.setProperty('--timer-ring', timerColors[mode]);
    updateTimerDisplay();
    document.getElementById('timer-mode-label').textContent = timerLabels[mode];
    document.getElementById('timer-start-btn').textContent = '▶ Start';
}
function toggleTimer() {
    if (timerRunning) {
        clearInterval(timerInterval);
        timerRunning = false;
        document.getElementById('timer-start-btn').textContent = '▶ Resume';
    }
    else {
        timerRunning = true;
        document.getElementById('timer-start-btn').textContent = '⏸ Pause';
        timerInterval = setInterval(tickTimer, 1000);
    }
}
function tickTimer() {
    if (timerSeconds <= 0) {
        clearInterval(timerInterval);
        timerRunning = false;
        timerSeconds = 0;
        updateTimerDisplay();
        // Session done
        if (timerMode === 'pomodoro' || timerMode === 'deep') {
            sessionsCompleted++;
            sessionsDoneToday++;
            minutesToday += timerSettings[timerMode];
            awardXP(timerMode === 'pomodoro' ? 25 : 50);
            updateSessionDots();
            if (document.getElementById('sessions-done'))
                document.getElementById('sessions-done').textContent = sessionsDoneToday;
            if (document.getElementById('minutes-done'))
                document.getElementById('minutes-done').textContent = minutesToday;
        }
        document.getElementById('timer-start-btn').textContent = '▶ Start';
        // Auto-reset
        setTimeout(() => { timerSeconds = timerTotal; updateTimerDisplay(); }, 1200);
        return;
    }
    timerSeconds--;
    updateTimerDisplay();
}
function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = timerSettings[timerMode] * 60;
    timerTotal = timerSeconds;
    updateTimerDisplay();
    document.getElementById('timer-start-btn').textContent = '▶ Start';
}
function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60);
    const s = timerSeconds % 60;
    document.getElementById('timer-display').textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    // Ring progress
    const circumference = 2 * Math.PI * 85;
    const progress = timerSeconds / timerTotal;
    const offset = circumference * (1 - progress);
    document.getElementById('timer-ring').style.strokeDashoffset = offset;
    document.getElementById('timer-ring').style.strokeDasharray = circumference;
}
function updateSessionDots() {
    const dots = document.querySelectorAll('.session-dot');
    dots.forEach((d, i) => d.classList.toggle('done', i < sessionsCompleted % 4));
}
// ═══════════════════════════════
//  SETTINGS
// ═══════════════════════════════
function openSettings() { document.getElementById('settings-overlay').classList.add('show'); }
function closeSettings(e) { if (!e || e.target.id === 'settings-overlay')
    document.getElementById('settings-overlay').classList.remove('show'); }
function updateSettingVal(key, val) {
    document.getElementById('sd-' + key).textContent = val;
    document.getElementById('sv-' + key).textContent = val;
}
function saveSettings() {
    timerSettings.pomodoro = parseInt(document.getElementById('si-pomodoro').value);
    timerSettings.short = parseInt(document.getElementById('si-short').value);
    timerSettings.long = parseInt(document.getElementById('si-long').value);
    timerSettings.deep = parseInt(document.getElementById('si-deep').value);
    resetTimer();
    closeSettings();
}
// ═══════════════════════════════
//  DASHBOARD
// ═══════════════════════════════
function buildDashboard() {
    // Streak
    const streak = currentUser ? userStreak : 0;
    document.getElementById('streak-big').textContent = streak;
    // Week row
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const wr = document.getElementById('week-row');
    wr.innerHTML = days.map((d, i) => `
    <div class="day-dot ${i < (streak % 7) ? 'done' : ''}">
      <span class="d-name">${d}</span>
      <span class="d-check">${i < (streak % 7) ? '✓' : ''}</span>
    </div>`).join('');
    // XP
    const xp = currentUser ? userXP : 0;
    document.getElementById('xp-big').textContent = xp;
    updateGoals();
    // Sessions
    document.getElementById('sessions-done').textContent = sessionsDoneToday;
    document.getElementById('minutes-done').textContent = minutesToday;
    document.getElementById('quizzes-done').textContent = quizzesToday;
    document.getElementById('words-done').textContent = wordsToday;
    // Level overview
    document.getElementById('level-overview-list').innerHTML = levelKeys.map(k => `
    <div class="goal-row">
      <div class="goal-label" style="font-size:11px">${levelLabels[k].replace(/[🌱☀️🌤️⛅🌬️🌪️⚡]\s*/, '')}</div>
      <div class="goal-bar"><div class="goal-fill" style="width:${k === currentLevel ? 65 : levelKeys.indexOf(k) < levelKeys.indexOf(currentLevel) ? 100 : 0}%"></div></div>
      <div class="goal-val">${k === currentLevel ? 'Active' : levelKeys.indexOf(k) < levelKeys.indexOf(currentLevel) ? '✓' : ''}</div>
    </div>`).join('');
    // Init timer ring
    updateTimerDisplay();
}
function updateGoals() {
    const xp = currentUser ? userXP : 0;
    const daily = Math.min(100, Math.round((xp % 50) / 50 * 100));
    const weekly = Math.min(100, Math.round((xp % 300) / 300 * 100));
    const dEl = document.getElementById('daily-fill');
    const wEl = document.getElementById('weekly-fill');
    if (dEl)
        dEl.style.width = daily + '%';
    if (wEl)
        wEl.style.width = weekly + '%';
    const dv = document.getElementById('daily-val');
    const wv = document.getElementById('weekly-val');
    if (dv)
        dv.textContent = (xp % 50) + '/50 XP';
    if (wv)
        wv.textContent = (xp % 300) + '/300 XP';
}
// ═══════════════════════════════
//  ASSESSMENT
// ═══════════════════════════════
function openAssessment() {
    assessScore = 0;
    assessQIdx = 0;
    assessLocked = false;
    document.getElementById('assess-result').style.display = 'none';
    document.getElementById('assessment-modal').classList.add('show');
    showAssessQ();
}
function closeAssessment() { document.getElementById('assessment-modal').classList.remove('show'); }
function showAssessQ() {
    const q = assessmentQs[assessQIdx];
    document.getElementById('assess-fill').style.width = Math.round(assessQIdx / assessmentQs.length * 100) + '%';
    document.getElementById('assess-q').textContent = (assessQIdx + 1) + '/' + assessmentQs.length + ' — ' + q.q;
    document.getElementById('assess-opts').innerHTML = q.opts.map((o, i) => `
    <button class="assess-opt" onclick="checkAssessQ(${i})">${o}</button>`).join('');
}
function checkAssessQ(chosen) {
    if (assessLocked)
        return;
    assessLocked = true;
    const q = assessmentQs[assessQIdx];
    const btns = document.querySelectorAll('.assess-opt');
    btns[chosen].classList.add(chosen === q.ans ? 'correct-ans' : 'wrong-ans');
    if (chosen === q.ans) {
        assessScore += q.score;
        btns[q.ans].classList.add('correct-ans');
    }
    else
        btns[q.ans].classList.add('correct-ans');
    setTimeout(() => {
        assessQIdx++;
        assessLocked = false;
        if (assessQIdx >= assessmentQs.length) {
            showAssessResult();
        }
        else {
            showAssessQ();
        }
    }, 900);
}
function showAssessResult() {
    document.getElementById('assess-fill').style.width = '100%';
    const r = levelResults.find(x => assessScore >= x.min && assessScore <= x.max) || levelResults[2];
    assessChosenLevel = r.lvl;
    document.getElementById('assess-emoji').textContent = r.emoji;
    document.getElementById('assess-level-name').textContent = r.name;
    document.getElementById('assess-desc').textContent = r.desc;
    document.getElementById('assess-q').textContent = '';
    document.getElementById('assess-opts').innerHTML = '';
    document.getElementById('assess-result').style.display = 'block';
}
function applyAssessLevel() {
    currentLevel = assessChosenLevel;
    document.querySelectorAll('.level-sel-btn').forEach(b => b.classList.remove('selected'));
    const btn = document.querySelector('.' + assessChosenLevel + '-sel');
    if (btn)
        btn.classList.add('selected');
    closeAssessment();
}
// ═══════════════════════════════
//  VOCAB LEVEL FILTER
// ═══════════════════════════════
let vocabLevelFilter = 'all';
const origBuildVocabCatTabs = buildVocabCatTabs;
function buildVocabLevelTabs() {
    // Inject level filter row after cat tabs
    const container = document.getElementById('vocab-list').parentElement;
    if (document.getElementById('vocab-level-tabs'))
        return;
    const wrap = document.createElement('div');
    wrap.className = 'tab-row';
    wrap.id = 'vocab-level-tabs';
    ['all', 'starter', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2'].forEach((lv, i) => {
        const btn = document.createElement('button');
        btn.className = 'tab-btn' + (i === 0 ? ' active' : '');
        btn.textContent = lv === 'all' ? 'All Levels' : lv.toUpperCase();
        btn.onclick = () => {
            document.querySelectorAll('#vocab-level-tabs .tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            vocabLevelFilter = lv;
            filterVocab();
        };
        wrap.appendChild(btn);
    });
    const countEl = document.getElementById('vocab-count');
    countEl.parentElement.insertBefore(wrap, countEl);
}
// Override getFilteredVocab to include level filter
const _origGetFiltered = getFilteredVocab;
function getFilteredVocab() {
    const q = document.getElementById('vocab-search').value.trim().toLowerCase();
    let list = vocabData;
    if (vocabCurrentCat !== 'all')
        list = list.filter(v => v.cat === vocabCurrentCat);
    if (vocabLevelFilter !== 'all')
        list = list.filter(v => v.lvl === vocabLevelFilter);
    if (q)
        list = list.filter(v => v.w.toLowerCase().includes(q) || v.def.toLowerCase().includes(q) || v.cat.toLowerCase().includes(q));
    if (vocabSortMode === 'az')
        list = [...list].sort((a, b) => a.w.localeCompare(b.w));
    if (vocabSortMode === 'za')
        list = [...list].sort((a, b) => b.w.localeCompare(a.w));
    if (vocabSortMode === 'level')
        list = [...list].sort((a, b) => levelKeys.indexOf(a.lvl) - levelKeys.indexOf(b.lvl));
    return list;
}
const _origBuildVocab = buildVocab;
function buildVocab() {
    buildVocabCatTabs();
    buildVocabLevelTabs();
    filterVocab();
}
// ═══════════════════════════════
//  INIT
// ═══════════════════════════════
buildLessonTabs();
buildLessons('starter');
buildGrammarTabs();
buildGrammar('starter');
buildAlphaGrid('upper');
buildVocab();
initQuiz();
buildDashboard();
// Reset to home
goPage('home');
// ═══════════════════════════════
//  SYLLABUS — Multi-page system
// ═══════════════════════════════
// ── Full syllabus data ──
const sylData = [
    {
        key: 'starter', emoji: '🌱', label: 'Starter', badge: 'starter',
        color: 'var(--teal)', bg: 'var(--teal-light)', dotColor: '#2DD4BF',
        desc: 'Absolute beginner — alphabet, letters, sounds, first greetings and numbers',
        sections: [
            { id: 'grammar', icon: '📐', title: 'Grammar', type: 'grammar',
                topics: [
                    { name: 'Subject Pronouns', link: 'grammar', lvl: 'starter' },
                    { name: 'Singular & Plural Nouns', link: 'grammar', lvl: 'starter' },
                    { name: 'Articles: A, An, The', link: 'grammar', lvl: 'starter' },
                    { name: 'Basic greetings & introductions', link: null },
                    { name: 'Numbers, dates & time', link: 'vocab', cat: 'Numbers', lvl: 'starter' },
                    { name: 'Days / months / seasons', link: null },
                    { name: 'Basic frequency adverbs', link: null },
                    { name: 'Like / dislike expressions', link: null },
                    { name: 'Basic object pronouns', link: null },
                    { name: 'Demonstratives (this/that/these/those)', link: null },
                    { name: 'Wh-questions', link: null },
                    { name: 'Basic conjunctions', link: null },
                    { name: 'Simple requests', link: null },
                    { name: 'Common contractions', link: null },
                    { name: 'Survival English patterns', link: null },
                ]
            },
            { id: 'vocab', icon: '📚', title: 'Vocabulary', type: 'vocab',
                topics: [
                    { name: 'Greetings & Farewells', link: 'vocab', cat: 'Greetings', lvl: 'starter' },
                    { name: 'Numbers 1–20', link: 'vocab', cat: 'Numbers', lvl: 'starter' },
                    { name: 'Colors', link: 'vocab', cat: 'Colors', lvl: 'starter' },
                    { name: 'Animals', link: 'vocab', cat: 'Animals', lvl: 'starter' },
                    { name: 'Food & Drink basics', link: 'vocab', cat: 'Food', lvl: 'starter' },
                    { name: 'Body parts', link: 'vocab', cat: 'Body', lvl: 'starter' },
                    { name: 'Nature words', link: 'vocab', cat: 'Nature', lvl: 'starter' },
                ]
            },
            { id: 'pronunciation', icon: '🔊', title: 'Pronunciation', type: 'plain',
                topics: [
                    { name: 'Alphabet sounds A–Z' },
                    { name: 'Basic IPA symbols' },
                    { name: 'Word stress basics' },
                    { name: 'Silent letters' },
                    { name: 'Basic intonation' },
                    { name: 'Basic connected speech' },
                ]
            },
            { id: 'communication', icon: '💬', title: 'Communication', type: 'plain',
                topics: [
                    { name: 'Ordering food' },
                    { name: 'Introducing yourself' },
                    { name: 'Asking directions' },
                    { name: 'Shopping phrases' },
                    { name: 'Hotel communication' },
                    { name: 'Basic social expressions' },
                ]
            },
            { id: 'writing', icon: '✍️', title: 'Writing & Reading', type: 'plain',
                topics: [
                    { name: 'Simple messages & notes' },
                    { name: 'Reading single sentences' },
                    { name: 'Recognising common signs' },
                ]
            },
        ]
    },
    {
        key: 'a1', emoji: '☀️', label: 'A1 — Beginner', badge: 'a1',
        color: 'var(--blue)', bg: 'var(--blue-light)', dotColor: '#5EA8FF',
        desc: 'Introduce yourself, ask simple questions, talk about family and routines',
        sections: [
            { id: 'grammar', icon: '📐', title: 'Grammar', type: 'grammar',
                topics: [
                    { name: 'The Verb "To Be"', link: 'grammar', lvl: 'a1' },
                    { name: 'Simple Present', link: 'grammar', lvl: 'a1' },
                    { name: 'There is / There are', link: 'grammar', lvl: 'a1' },
                    { name: 'Used to (introduction)', link: null },
                    { name: 'Too / enough', link: null },
                    { name: 'So / such', link: null },
                    { name: 'Reflexive pronouns', link: null },
                    { name: 'Indefinite pronouns', link: null },
                    { name: 'Compound nouns', link: null },
                    { name: 'Basic participles', link: null },
                    { name: 'Preference structures', link: null },
                    { name: 'Permission & prohibition language', link: null },
                    { name: 'Simple speculation', link: null },
                    { name: 'Sequencing expressions', link: null },
                ]
            },
            { id: 'vocab', icon: '📚', title: 'Vocabulary', type: 'vocab',
                topics: [
                    { name: 'Family & relationships', link: 'vocab', cat: 'Family', lvl: 'a1' },
                    { name: 'Places (home)', link: 'vocab', cat: 'Places', lvl: 'a1' },
                    { name: 'Everyday objects', link: 'vocab', cat: 'Objects', lvl: 'a1' },
                    { name: 'Transport', link: 'vocab', cat: 'Transport', lvl: 'a1' },
                    { name: 'Adjectives (size/speed)', link: 'vocab', cat: 'Adjectives', lvl: 'a1' },
                    { name: 'Action verbs', link: 'vocab', cat: 'Actions', lvl: 'a1' },
                ]
            },
            { id: 'pronunciation', icon: '🔊', title: 'Pronunciation', type: 'plain',
                topics: [
                    { name: 'Vowel sound groups' },
                    { name: 'Consonant sounds' },
                    { name: 'Word endings (-s, -ed, -ing)' },
                    { name: 'Rising & falling intonation' },
                    { name: 'Question intonation' },
                ]
            },
            { id: 'communication', icon: '💬', title: 'Communication', type: 'plain',
                topics: [
                    { name: 'Giving personal information' },
                    { name: 'Talking about family' },
                    { name: 'Describing daily routine' },
                    { name: 'Telling the time' },
                    { name: 'Talking about the weather' },
                ]
            },
            { id: 'writing', icon: '✍️', title: 'Writing', type: 'plain',
                topics: [
                    { name: 'Simple emails' },
                    { name: 'Short personal notes' },
                    { name: 'Filling in forms' },
                ]
            },
        ]
    },
    {
        key: 'a2', emoji: '🌤️', label: 'A2 — Elementary', badge: 'a2',
        color: 'var(--amber)', bg: 'var(--amber-light)', dotColor: '#F0B429',
        desc: 'Describe experiences, express opinions, discuss routines and future plans',
        sections: [
            { id: 'grammar', icon: '📐', title: 'Grammar', type: 'grammar',
                topics: [
                    { name: 'Present Continuous', link: 'grammar', lvl: 'a2' },
                    { name: 'Past Simple', link: 'grammar', lvl: 'a2' },
                    { name: 'Object Pronouns', link: 'grammar', lvl: 'a2' },
                    { name: 'Future: going to', link: null },
                    { name: 'Future: will (predictions)', link: null },
                    { name: 'Countable & uncountable nouns', link: null },
                    { name: 'Much / many / a lot of', link: null },
                    { name: 'Comparative adjectives', link: null },
                    { name: 'Superlative adjectives', link: null },
                    { name: 'Time clauses (when, after, before)', link: null },
                    { name: 'Everyday spoken reductions', link: null },
                    { name: 'Common informal speech patterns', link: null },
                    { name: 'Email writing basics', link: null },
                ]
            },
            { id: 'vocab', icon: '📚', title: 'Vocabulary', type: 'vocab',
                topics: [
                    { name: 'Travel & transport', link: 'vocab', cat: 'Travel', lvl: 'a2' },
                    { name: 'Places (city)', link: 'vocab', cat: 'Places', lvl: 'a2' },
                    { name: 'Food & cooking', link: 'vocab', cat: 'Food', lvl: 'a2' },
                    { name: 'Adjectives (quality)', link: 'vocab', cat: 'Adjectives', lvl: 'a2' },
                    { name: 'Action verbs (A2)', link: 'vocab', cat: 'Actions', lvl: 'a2' },
                ]
            },
            { id: 'pronunciation', icon: '🔊', title: 'Pronunciation', type: 'plain',
                topics: [
                    { name: 'Past tense -ed endings' },
                    { name: 'Stress in compound nouns' },
                    { name: 'Weak forms (a, the, of)' },
                    { name: 'Linking sounds' },
                    { name: 'Schwa /ə/ sound' },
                ]
            },
            { id: 'communication', icon: '💬', title: 'Communication', type: 'plain',
                topics: [
                    { name: 'Giving opinions' },
                    { name: 'Explaining problems' },
                    { name: 'Shopping negotiation' },
                    { name: 'Asking for & giving directions' },
                    { name: 'Ordering at a restaurant' },
                    { name: 'Describing people & places' },
                ]
            },
            { id: 'writing', icon: '✍️', title: 'Writing', type: 'plain',
                topics: [
                    { name: 'Daily diary entries' },
                    { name: 'Short descriptive paragraphs' },
                    { name: 'Informal emails & messages' },
                ]
            },
        ]
    },
    {
        key: 'b1', emoji: '⛅', label: 'B1 — Intermediate', badge: 'b1',
        color: '#F0944D', bg: 'rgba(240,148,77,.12)', dotColor: '#F0944D',
        desc: 'Handle travel situations, discuss familiar topics, write simple connected text',
        sections: [
            { id: 'grammar', icon: '📐', title: 'Grammar', type: 'grammar',
                topics: [
                    { name: 'Present Perfect', link: 'grammar', lvl: 'b1' },
                    { name: 'Modal Verbs', link: 'grammar', lvl: 'b1' },
                    { name: 'Comparative Adjectives', link: 'grammar', lvl: 'b1' },
                    { name: 'First & Second Conditionals', link: null },
                    { name: 'Wish structures', link: null },
                    { name: 'Unreal past', link: null },
                    { name: 'Future perfect (introduction)', link: null },
                    { name: 'Indirect questions', link: null },
                    { name: 'Defining / non-defining clauses', link: null },
                    { name: 'Cleft sentences (introduction)', link: null },
                    { name: 'Emphasis structures', link: null },
                    { name: 'Softening language', link: null },
                    { name: 'Polite disagreement', link: null },
                    { name: 'Debate structures', link: null },
                    { name: 'Conversation repair strategies', link: null },
                    { name: 'Spoken fluency connectors', link: null },
                ]
            },
            { id: 'vocab', icon: '📚', title: 'Vocabulary', type: 'vocab',
                topics: [
                    { name: 'Work & careers', link: 'vocab', cat: 'Work', lvl: 'b1' },
                    { name: 'Adjectives (B1)', link: 'vocab', cat: 'Adjectives', lvl: 'b1' },
                    { name: 'Connectives (B1)', link: 'vocab', cat: 'Connectives', lvl: 'b1' },
                    { name: 'Adverbs (B1)', link: 'vocab', cat: 'Adverbs', lvl: 'b1' },
                    { name: 'Actions (B1)', link: 'vocab', cat: 'Actions', lvl: 'b1' },
                    { name: 'Culture vocabulary', link: 'vocab', cat: 'Culture', lvl: 'b1' },
                ]
            },
            { id: 'pronunciation', icon: '🔊', title: 'Pronunciation', type: 'plain',
                topics: [
                    { name: 'Sentence stress patterns' },
                    { name: 'Rhythm in English' },
                    { name: 'Reduction patterns' },
                    { name: 'Accent awareness' },
                    { name: 'Weak forms in fast speech' },
                ]
            },
            { id: 'communication', icon: '💬', title: 'Communication', type: 'plain',
                topics: [
                    { name: 'Giving & justifying opinions' },
                    { name: 'Storytelling' },
                    { name: 'Socialising & small talk' },
                    { name: 'Negotiating simple agreements' },
                    { name: 'Making complaints politely' },
                ]
            },
            { id: 'writing', icon: '✍️', title: 'Writing', type: 'plain',
                topics: [
                    { name: 'Opinion essays' },
                    { name: 'Formal emails' },
                    { name: 'Reviews (films, books)' },
                    { name: 'Narrative writing' },
                    { name: 'Reports (simple)' },
                ]
            },
            { id: 'listening', icon: '👂', title: 'Reading & Listening', type: 'plain',
                topics: [
                    { name: 'Skimming for gist' },
                    { name: 'Scanning for specific info' },
                    { name: 'Inference from context' },
                    { name: 'Native-speed comprehension (graded)' },
                    { name: 'Podcast comprehension (graded)' },
                ]
            },
        ]
    },
    {
        key: 'b2', emoji: '🌬️', label: 'B2 — Upper-Intermediate', badge: 'b2',
        color: 'var(--violet)', bg: 'var(--violet-light)', dotColor: '#A78BFA',
        desc: 'Interact fluently, write clear detailed text, understand complex ideas',
        sections: [
            { id: 'grammar', icon: '📐', title: 'Grammar', type: 'grammar',
                topics: [
                    { name: 'Passive Voice', link: 'grammar', lvl: 'b2' },
                    { name: 'Second Conditional', link: 'grammar', lvl: 'b2' },
                    { name: 'Reported Speech', link: 'grammar', lvl: 'b2' },
                    { name: 'Future Perfect Continuous', link: null },
                    { name: 'Advanced wishes & regrets', link: null },
                    { name: 'Ellipsis', link: null },
                    { name: 'Advanced determiners', link: null },
                    { name: 'Fronting', link: null },
                    { name: 'Parallel structures', link: null },
                    { name: 'Advanced quantifiers', link: null },
                    { name: 'Speculation & deduction', link: null },
                    { name: 'Persuasive language', link: null },
                    { name: 'Presentation English', link: null },
                    { name: 'Negotiation language', link: null },
                    { name: 'Formal discussion structures', link: null },
                    { name: 'Academic argument structures', link: null },
                    { name: 'Tone control', link: null },
                    { name: 'Advanced spoken discourse', link: null },
                ]
            },
            { id: 'vocab', icon: '📚', title: 'Vocabulary', type: 'vocab',
                topics: [
                    { name: 'Adjectives (B2)', link: 'vocab', cat: 'Adjectives', lvl: 'b2' },
                    { name: 'Abstract nouns (B2)', link: 'vocab', cat: 'Abstract', lvl: 'b2' },
                    { name: 'Connectives (B2)', link: 'vocab', cat: 'Connectives', lvl: 'b2' },
                    { name: 'Adverbs (B2)', link: 'vocab', cat: 'Adverbs', lvl: 'b2' },
                    { name: 'Actions (B2)', link: 'vocab', cat: 'Actions', lvl: 'b2' },
                ]
            },
            { id: 'pronunciation', icon: '🔊', title: 'Pronunciation', type: 'plain',
                topics: [
                    { name: 'Pragmatic intonation (sarcasm, emphasis)' },
                    { name: 'Fast speech decoding' },
                    { name: 'Linking & assimilation' },
                    { name: 'Stress-timed rhythm mastery' },
                ]
            },
            { id: 'communication', icon: '💬', title: 'Communication', type: 'plain',
                topics: [
                    { name: 'Academic presentations' },
                    { name: 'Professional meetings' },
                    { name: 'Debate participation' },
                    { name: 'Conflict resolution language' },
                    { name: 'Networking English' },
                    { name: 'Business email mastery' },
                    { name: 'Negotiation strategies' },
                ]
            },
            { id: 'writing', icon: '✍️', title: 'Writing', type: 'plain',
                topics: [
                    { name: 'Formal reports' },
                    { name: 'Argumentative essays' },
                    { name: 'Business letters' },
                    { name: 'Summaries & abstracts' },
                    { name: 'Editorial writing' },
                ]
            },
            { id: 'listening', icon: '👂', title: 'Reading & Listening', type: 'plain',
                topics: [
                    { name: 'Tone & bias detection' },
                    { name: 'Academic reading strategies' },
                    { name: 'Multi-speaker conversation tracking' },
                    { name: 'Lecture comprehension' },
                    { name: 'Inferring implied meaning' },
                ]
            },
        ]
    },
    {
        key: 'c1', emoji: '🌪️', label: 'C1 — Advanced', badge: 'c1',
        color: 'var(--red)', bg: 'var(--red-light)', dotColor: '#F87171',
        desc: 'Express spontaneously, use language flexibly, produce complex, structured text',
        sections: [
            { id: 'grammar', icon: '📐', title: 'Grammar', type: 'grammar',
                topics: [
                    { name: 'Inversion for Emphasis', link: 'grammar', lvl: 'c1' },
                    { name: 'Mixed Conditionals', link: 'grammar', lvl: 'c1' },
                    { name: 'Cleft Sentences', link: 'grammar', lvl: 'c1' },
                    { name: 'Advanced reduced clauses', link: null },
                    { name: 'Metadiscourse', link: null },
                    { name: 'Stance language', link: null },
                    { name: 'Evaluative language', link: null },
                    { name: 'Pragmatic softening', link: null },
                    { name: 'Advanced coherence systems', link: null },
                    { name: 'Citation & reporting language', link: null },
                    { name: 'Abstract noun structures', link: null },
                    { name: 'Sophisticated sentence rhythm', link: null },
                    { name: 'Professional diplomacy language', link: null },
                    { name: 'Advanced hedging', link: null },
                    { name: 'Semantic nuance', link: null },
                ]
            },
            { id: 'vocab', icon: '📚', title: 'Vocabulary', type: 'vocab',
                topics: [
                    { name: 'Adjectives (C1)', link: 'vocab', cat: 'Adjectives', lvl: 'c1' },
                    { name: 'Abstract nouns (C1)', link: 'vocab', cat: 'Abstract', lvl: 'c1' },
                    { name: 'Actions (C1)', link: 'vocab', cat: 'Actions', lvl: 'c1' },
                    { name: 'Advanced vocabulary', link: 'vocab', cat: 'Adjectives', lvl: 'c1' },
                ]
            },
            { id: 'pronunciation', icon: '🔊', title: 'Pronunciation', type: 'plain',
                topics: [
                    { name: 'Native-level intonation patterns' },
                    { name: 'Emotional intonation' },
                    { name: 'Persuasive speech delivery' },
                    { name: 'Regional pronunciation exposure (UK/US/AUS)' },
                ]
            },
            { id: 'communication', icon: '💬', title: 'Communication', type: 'plain',
                topics: [
                    { name: 'Leadership communication' },
                    { name: 'Public speaking' },
                    { name: 'Conflict mediation' },
                    { name: 'High-stakes negotiation' },
                    { name: 'Corporate communication' },
                    { name: 'Interview English (advanced)' },
                    { name: 'Critical academic discussion' },
                ]
            },
            { id: 'writing', icon: '✍️', title: 'Writing', type: 'plain',
                topics: [
                    { name: 'Academic essays (advanced)' },
                    { name: 'Research papers' },
                    { name: 'Professional reports' },
                    { name: 'Critical analysis' },
                    { name: 'Persuasive rhetoric' },
                ]
            },
            { id: 'professional', icon: '💼', title: 'Professional Modules', type: 'plain',
                topics: [
                    { name: 'Business English mastery' },
                    { name: 'Corporate communication' },
                    { name: 'Interview preparation' },
                    { name: 'CV / résumé language' },
                    { name: 'Meeting facilitation' },
                    { name: 'Presentation mastery' },
                    { name: 'Customer service English' },
                ]
            },
        ]
    },
    {
        key: 'c2', emoji: '⚡', label: 'C2 — Proficient', badge: 'c2',
        color: '#FBBF24', bg: 'var(--gold-light)', dotColor: '#FBBF24',
        desc: 'Near-native mastery — style, rhetoric, cultural nuance and literary expression',
        sections: [
            { id: 'grammar', icon: '📐', title: 'Grammar', type: 'grammar',
                topics: [
                    { name: 'Subjunctive Mood', link: 'grammar', lvl: 'c2' },
                    { name: 'Ellipsis & Substitution', link: 'grammar', lvl: 'c2' },
                    { name: 'Discourse Cohesion', link: 'grammar', lvl: 'c2' },
                    { name: 'Irony & sarcasm structures', link: null },
                    { name: 'Rhetorical manipulation', link: null },
                    { name: 'Stylistic compression', link: null },
                    { name: 'Literary rhetoric', link: null },
                    { name: 'Subtext interpretation', link: null },
                    { name: 'Pragmatic inference', link: null },
                    { name: 'Cultural implication structures', link: null },
                    { name: 'Advanced humor mechanisms', link: null },
                    { name: 'Native-like conversational pacing', link: null },
                    { name: 'Register blending', link: null },
                    { name: 'Dialectal flexibility', link: null },
                    { name: 'High-level debate rhetoric', link: null },
                    { name: 'Advanced storytelling structures', link: null },
                    { name: 'Cognitive framing language', link: null },
                ]
            },
            { id: 'vocab', icon: '📚', title: 'Vocabulary', type: 'vocab',
                topics: [
                    { name: 'Adjectives (C2)', link: 'vocab', cat: 'Adjectives', lvl: 'c2' },
                    { name: 'Abstract nouns (C2)', link: 'vocab', cat: 'Abstract', lvl: 'c2' },
                    { name: 'Actions (C2)', link: 'vocab', cat: 'Actions', lvl: 'c2' },
                ]
            },
            { id: 'pronunciation', icon: '🔊', title: 'Pronunciation', type: 'plain',
                topics: [
                    { name: 'Sophisticated prosody & rhythm' },
                    { name: 'Emotional & pragmatic tone' },
                    { name: 'Persuasive speech mastery' },
                    { name: 'Decoding rapid natural speech' },
                    { name: 'Dialect flexibility (RP, GenAm, AuE)' },
                ]
            },
            { id: 'communication', icon: '💬', title: 'Native-Level Speech', type: 'plain',
                topics: [
                    { name: 'Native-level conversation management' },
                    { name: 'Turn-taking & interruption strategies' },
                    { name: 'Fillers & discourse markers ("you know", "I mean", "sort of")' },
                    { name: 'Improvisation & spontaneous speech' },
                    { name: 'Storytelling fluency' },
                    { name: 'Advanced debate rhetoric' },
                    { name: 'Humour & wordplay in conversation' },
                ]
            },
            { id: 'writing', icon: '✍️', title: 'Writing', type: 'plain',
                topics: [
                    { name: 'Academic essays (publication level)' },
                    { name: 'Abstracts & research language' },
                    { name: 'Dialect & variation awareness' },
                    { name: 'Editorial & opinion writing' },
                    { name: 'Literary criticism' },
                    { name: 'Mastery review across all skills' },
                ]
            },
            { id: 'listening', icon: '👂', title: 'Advanced Listening', type: 'plain',
                topics: [
                    { name: 'Collocations & phrases (native level)' },
                    { name: 'Proverbs & idioms (full range)' },
                    { name: 'Semantic nuance & connotation' },
                    { name: 'Dialectal & regional vocabulary' },
                    { name: 'Literary & archaic vocabulary' },
                ]
            },
        ]
    },
];
// ── Config ──
const sylLevelMeta = {
    starter: { color: 'var(--teal)', bg: 'var(--teal-light)' },
    a1: { color: 'var(--blue)', bg: 'var(--blue-light)' },
    a2: { color: 'var(--amber)', bg: 'var(--amber-light)' },
    b1: { color: '#F0944D', bg: 'rgba(240,148,77,.12)' },
    b2: { color: 'var(--violet)', bg: 'var(--violet-light)' },
    c1: { color: 'var(--red)', bg: 'var(--red-light)' },
    c2: { color: '#FBBF24', bg: 'var(--gold-light)' },
};
let sylActivePage = 'index'; // 'index' | 'detail'
let sylActiveLevel = null;
let sylActiveSection = null;
let sylSearchActive = false;
// ── Sub-page navigation ──
function sylGoIndex() {
    sylActivePage = 'index';
    document.getElementById('syl-index').classList.add('active');
    document.getElementById('syl-detail').classList.remove('active');
    document.getElementById('syl-breadcrumb').innerHTML = '<span class="bc-cur">📋 Full Syllabus</span>';
    const si = document.getElementById('syl-search-input');
    if (si)
        si.value = '';
    document.getElementById('syl-search-results').style.display = 'none';
    sylSearchActive = false;
}
function sylGoDetail(levelKey) {
    sylActiveLevel = levelKey;
    sylActivePage = 'detail';
    document.getElementById('syl-index').classList.remove('active');
    document.getElementById('syl-detail').classList.add('active');
    const lv = sylData.find(l => l.key === levelKey);
    // breadcrumb
    document.getElementById('syl-breadcrumb').innerHTML =
        `<button class="bc-link" onclick="sylGoIndex()">📋 Full Syllabus</button>
     <span class="bc-sep">›</span>
     <span class="bc-cur">${lv.emoji} ${lv.label}</span>`;
    // hero
    const totalTopics = lv.sections.reduce((a, s) => a + s.topics.length, 0);
    const linkedCount = lv.sections.reduce((a, s) => a + s.topics.filter(t => t.link).length, 0);
    document.getElementById('syl-detail-hero').innerHTML = `
    <div class="syl-detail-emoji">${lv.emoji}</div>
    <div>
      <div style="margin-bottom:6px"><span class="badge ${lv.key}">${lv.key.toUpperCase()}</span></div>
      <div class="syl-detail-title">${lv.label}</div>
      <div class="syl-detail-sub">${lv.desc}</div>
      <div class="syl-detail-stats">
        <span class="syl-stat-pill" style="background:${lv.bg};color:${lv.color};border-color:${lv.color}33">${lv.sections.length} Sections</span>
        <span class="syl-stat-pill" style="background:${lv.bg};color:${lv.color};border-color:${lv.color}33">${totalTopics} Topics</span>
        <span class="syl-stat-pill" style="background:var(--green-light);color:var(--green);border-color:rgba(74,222,128,.4)">${linkedCount} Linked</span>
      </div>
    </div>`;
    // build section tabs
    const tabsEl = document.getElementById('syl-section-tabs');
    tabsEl.innerHTML = lv.sections.map((sec, i) => `<button class="syl-stab${i === 0 ? ' active' : ''}" onclick="sylActivateSection('${sec.id}',this)">${sec.icon} ${sec.title}</button>`).join('');
    // build section panels
    const panelsEl = document.getElementById('syl-section-panels');
    panelsEl.innerHTML = lv.sections.map((sec, i) => `<div class="syl-section-panel${i === 0 ? ' active' : ''}" id="syp-${levelKey}-${sec.id}">${buildSylSectionPanel(lv, sec)}</div>`).join('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
function sylActivateSection(secId, btn) {
    const lv = sylData.find(l => l.key === sylActiveLevel);
    document.querySelectorAll('#syl-section-tabs .syl-stab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('#syl-section-panels .syl-section-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`syp-${sylActiveLevel}-${secId}`).classList.add('active');
}
// ── Build a section panel ──
function buildSylSectionPanel(lv, sec) {
    if (sec.type === 'grammar') {
        return buildGrammarPanel(lv, sec);
    }
    else if (sec.type === 'vocab') {
        return buildVocabPanel(lv, sec);
    }
    else {
        return buildPlainPanel(lv, sec);
    }
}
function buildGrammarPanel(lv, sec) {
    // Show full grammar cards for topics that exist in grammarData
    const lvGrammar = grammarData[lv.key] || [];
    const linkedTopics = sec.topics.filter(t => t.link === 'grammar');
    const unlinkedTopics = sec.topics.filter(t => !t.link);
    let html = '';
    if (lvGrammar.length) {
        html += `<div class="syl-panel-heading">📐 Grammar Rules — Click to study</div>`;
        html += lvGrammar.map(g => `
      <div class="syl-grammar-preview" onclick="sylGoGrammar('${lv.key}')">
        <div class="syl-gp-title">
          <span>${g.t}</span>
          <span class="badge ${g.badge}" style="margin:0">${g.badge.toUpperCase()}</span>
        </div>
        <div class="syl-gp-rule">${g.rule}</div>
        <div class="syl-gp-ex">${g.ex}</div>
      </div>`).join('');
        html += `<button class="syl-view-all-btn" onclick="sylGoGrammar('${lv.key}')">📐 View all ${lv.label} Grammar →</button>`;
    }
    if (unlinkedTopics.length) {
        html += `<div class="syl-panel-heading" style="margin-top:1.25rem">📋 Additional Grammar Topics</div>`;
        html += `<div class="syl-plain-grid">`;
        html += unlinkedTopics.map(t => `
      <div class="syl-plain-chip">
        <span class="syl-plain-dot" style="background:${lv.dotColor}"></span>
        <span>${t.name}</span>
      </div>`).join('');
        html += `</div>`;
    }
    return html;
}
function buildVocabPanel(lv, sec) {
    // Group vocab by category for this level
    const lvVocab = vocabData.filter(v => v.lvl === lv.key);
    const cats = [...new Set(lvVocab.map(v => v.cat))];
    let html = '';
    if (cats.length) {
        html += `<div class="syl-panel-heading">📚 Vocabulary by Category — Click to study</div>`;
        // Show chips linking to vocab filtered by cat
        html += `<div class="syl-chip-grid">`;
        cats.forEach(cat => {
            const words = lvVocab.filter(v => v.cat === cat);
            html += `
        <div class="syl-chip linkable" style="--chip-accent:${lv.dotColor}" onclick="sylGoVocab('${lv.key}','${cat}')">
          <div class="syl-chip-icon" style="background:${lv.bg};color:${lv.color}">📚</div>
          <div class="syl-chip-text">
            <div class="syl-chip-name">${cat}</div>
            <div class="syl-chip-meta">${words.length} word${words.length !== 1 ? 's' : ''}</div>
          </div>
          <span class="syl-chip-arrow">→</span>
        </div>`;
        });
        html += `</div>`;
        // Preview first 4 words
        html += `<div class="syl-panel-heading" style="margin-top:1rem">Preview words</div>`;
        lvVocab.slice(0, 6).forEach(v => {
            html += `
        <div class="syl-vocab-row" onclick="sylGoVocab('${lv.key}','${v.cat}')">
          <div>
            <div class="syl-vr-word">${v.w}</div>
            <div class="syl-vr-ipa">${v.ipa}</div>
            <div class="syl-vr-def">${v.def}</div>
          </div>
          <div class="syl-vr-meta"><span class="badge ${lv.key}" style="margin:0">${v.cat}</span></div>
        </div>`;
        });
        html += `<button class="syl-view-all-btn" onclick="sylGoVocab('${lv.key}',null)">📚 View all ${lv.label} Vocabulary →</button>`;
    }
    return html;
}
function buildPlainPanel(lv, sec) {
    let html = `<div class="syl-panel-heading">${sec.icon} ${sec.title} Topics</div>`;
    html += `<div class="syl-plain-grid">`;
    html += sec.topics.map(t => `
    <div class="syl-plain-chip">
      <span class="syl-plain-dot" style="background:${lv.dotColor}"></span>
      <span>${t.name}</span>
    </div>`).join('');
    html += `</div>`;
    return html;
}
// ── Navigate from syllabus → grammar page ──
function sylGoGrammar(levelKey) {
    goPage('grammar');
    // activate the correct tab
    setTimeout(() => {
        buildGrammarTabs();
        buildGrammar(levelKey);
        const tabs = document.querySelectorAll('#grammar-tabs .tab-btn');
        tabs.forEach(b => { b.classList.toggle('active', b.textContent.toLowerCase().includes(levelKey)); });
        // flash highlight
        const firstCard = document.querySelector('#grammar-list .grammar-card');
        if (firstCard) {
            firstCard.classList.add('hl-flash');
            setTimeout(() => firstCard.classList.remove('hl-flash'), 1000);
        }
    }, 80);
}
// ── Navigate from syllabus → vocabulary page ──
function sylGoVocab(levelKey, catFilter) {
    goPage('vocab');
    setTimeout(() => {
        // set level filter
        vocabLevelFilter = levelKey;
        document.querySelectorAll('#vocab-level-tabs .tab-btn').forEach(b => {
            b.classList.toggle('active', b.textContent.toLowerCase() === levelKey || (levelKey === 'starter' && b.textContent === 'All Levels' && false) || b.textContent.toUpperCase() === levelKey.toUpperCase() || (levelKey === 'starter' && b.textContent === 'Starter'));
        });
        // filter
        filterVocab();
        // scroll to first result
        const first = document.querySelector('#vocab-list .vocab-entry');
        if (first) {
            first.classList.add('hl-flash');
            setTimeout(() => first.classList.remove('hl-flash'), 1000);
        }
    }, 80);
}
// ═══════════════════════════════
//  READING COMPREHENSION
// ═══════════════════════════════
const readingData = {
    starter: [
        {
            id: 's1', title: 'My Family', emoji: '👨‍👩‍👧',
            badge: 'starter',
            text: `My name is Sara. I have a small family. I have a mother, a father, and one brother. My brother's name is Tom. He is eight years old. I am ten years old.

My mother is a teacher. She teaches at a school near our house. My father is a doctor. He works at a big hospital in the city.

We have a cat. Her name is Luna. She is white and very soft. We all love Luna very much.

At the weekend, we go to the park together. We eat, play, and laugh. I am very happy with my family.`,
            qs: [
                { q: 'What is the girl\'s name?', opts: ['Luna', 'Sara', 'Tom', 'Anna'], ans: 1 },
                { q: 'How old is Tom?', opts: ['Six', 'Seven', 'Eight', 'Ten'], ans: 2 },
                { q: 'What is the mother\'s job?', opts: ['Doctor', 'Nurse', 'Teacher', 'Driver'], ans: 2 },
                { q: 'What is the cat\'s name?', opts: ['Lily', 'Luna', 'Lara', 'Lena'], ans: 1 },
                { q: 'Where do they go at the weekend?', opts: ['The school', 'The hospital', 'The shop', 'The park'], ans: 3 },
            ]
        },
        {
            id: 's2', title: 'Colors and Animals', emoji: '🌈',
            badge: 'starter',
            text: `I like animals. My favourite animal is a dog. Dogs are very friendly. My dog is brown and white. His name is Max.

My friend has a cat. The cat is black. Her name is Midnight. Midnight likes to sleep all day.

At school, we have a fish tank. There are six fish in the tank. Three fish are red and three fish are orange. They are very beautiful.

I also like birds. Birds can fly. Some birds are green. Some birds are blue. Blue is my favourite colour.`,
            qs: [
                { q: 'What is the boy\'s favourite animal?', opts: ['Cat', 'Fish', 'Bird', 'Dog'], ans: 3 },
                { q: 'What colour is Max?', opts: ['Black and white', 'Brown and white', 'Orange and red', 'Blue and green'], ans: 1 },
                { q: 'What is the friend\'s cat called?', opts: ['Luna', 'Midnight', 'Shadow', 'Blacky'], ans: 1 },
                { q: 'How many fish are in the tank?', opts: ['Three', 'Four', 'Five', 'Six'], ans: 3 },
                { q: 'What is the writer\'s favourite colour?', opts: ['Green', 'Red', 'Blue', 'Orange'], ans: 2 },
            ]
        },
    ],
    a1: [
        {
            id: 'a1a', title: 'A Day in My Life', emoji: '☀️',
            badge: 'a1',
            text: `My name is Ahmed. I am twelve years old. I live in a small town with my parents and my sister.

Every morning, I wake up at seven o'clock. I wash my face, brush my teeth, and have breakfast. I usually eat bread and drink a glass of milk. Then I walk to school with my sister.

At school, I study English, Maths, Science, and Art. My favourite subject is English because I like reading stories. School finishes at three o'clock.

In the evening, I do my homework first. After that, I watch TV or play outside with my friends. I go to bed at nine o'clock.

At the weekend, my family goes to the market. My mother buys vegetables and fruit. My father buys newspapers. I always buy a small book.`,
            qs: [
                { q: 'What time does Ahmed wake up?', opts: ['Six o\'clock', 'Seven o\'clock', 'Eight o\'clock', 'Nine o\'clock'], ans: 1 },
                { q: 'What does Ahmed eat for breakfast?', opts: ['Rice and eggs', 'Bread and milk', 'Fruit and juice', 'Cereal and tea'], ans: 1 },
                { q: 'What is Ahmed\'s favourite subject?', opts: ['Maths', 'Science', 'Art', 'English'], ans: 3 },
                { q: 'What does Ahmed do after homework?', opts: ['Goes to bed', 'Reads a book', 'Watches TV or plays outside', 'Helps his mother'], ans: 2 },
                { q: 'What does Ahmed buy at the market?', opts: ['Vegetables', 'Newspapers', 'A small book', 'Fruit'], ans: 2 },
            ]
        },
        {
            id: 'a1b', title: 'The New Puppy', emoji: '🐶',
            badge: 'a1',
            text: `Last Saturday, my family got a new puppy. His name is Buddy. He is small, brown, and very energetic.

Buddy wakes up early every morning. He barks and jumps on my bed. I do not always like this, but he is so cute that I cannot be angry.

My sister gives Buddy his food every morning. She puts water and special puppy food in two small bowls. Buddy eats very quickly!

In the afternoon, I take Buddy for a walk in the park. He loves to run and smell everything. Other people at the park always smile when they see him.

At night, Buddy sleeps in a small basket near my bed. Sometimes he cries a little, but then he falls asleep quickly. Having a puppy is a lot of work, but it is wonderful!`,
            qs: [
                { q: 'When did the family get the puppy?', opts: ['Last Friday', 'Last Saturday', 'Last Sunday', 'Last Monday'], ans: 1 },
                { q: 'What colour is Buddy?', opts: ['Black', 'White', 'Brown', 'Orange'], ans: 2 },
                { q: 'Who gives Buddy his food?', opts: ['The father', 'The mother', 'The narrator', 'The sister'], ans: 3 },
                { q: 'Where does the narrator take Buddy in the afternoon?', opts: ['To school', 'To the market', 'To the park', 'To a friend\'s house'], ans: 2 },
                { q: 'Where does Buddy sleep at night?', opts: ['On the bed', 'On the sofa', 'In the garden', 'In a small basket'], ans: 3 },
            ]
        },
    ],
    a2: [
        {
            id: 'a2a', title: 'My Hometown', emoji: '🏙️',
            badge: 'a2',
            text: `I come from a small city called Greenfield. It is not very large, but I love it. The city has a beautiful river that runs through the centre. People jog, cycle, and walk along the river every day.

There are two large parks in Greenfield. The older park has tall oak trees that are over a hundred years old. Families often have picnics there on sunny weekends. The newer park has a modern sports centre where young people play basketball, tennis, and football.

The city also has a weekly market every Thursday. Local farmers sell fresh vegetables, fruit, honey, and handmade bread. The market starts at eight in the morning and closes at two in the afternoon. It is always very busy.

My favourite place in Greenfield is the old library. It was built in 1890 and has thousands of books. You can also use the computers there for free. The librarians are very helpful and friendly.

I sometimes think about moving to a big city for work. But when I walk along the river in the evening and smell the fresh air, I always want to stay.`,
            qs: [
                { q: 'What runs through the centre of Greenfield?', opts: ['A road', 'A railway', 'A river', 'A canal'], ans: 2 },
                { q: 'How old are the oak trees in the older park?', opts: ['Over fifty years', 'Over seventy years', 'Over a hundred years', 'Over two hundred years'], ans: 2 },
                { q: 'When does the weekly market take place?', opts: ['Monday', 'Wednesday', 'Thursday', 'Friday'], ans: 2 },
                { q: 'When was the old library built?', opts: ['1860', '1880', '1890', '1900'], ans: 2 },
                { q: 'Why does the writer want to stay in Greenfield?', opts: ['Because of the market', 'Because of the library', 'Because of the evening walk along the river', 'Because of the sports centre'], ans: 2 },
            ]
        },
    ],
    b1: [
        {
            id: 'b1a', title: 'Social Media and Young People', emoji: '📱',
            badge: 'b1',
            text: `Social media has become a central part of life for millions of teenagers around the world. Platforms such as Instagram, YouTube, and TikTok allow young people to share photos, watch videos, and connect with friends. However, researchers and parents are increasingly concerned about the effects of heavy social media use.

Studies show that teenagers who spend more than three hours a day on social media are more likely to report feelings of anxiety and low self-esteem. Many young users compare their lives to the carefully edited images they see online, which can create unrealistic expectations about appearance and success.

On the other hand, social media also has clear benefits. It allows shy or isolated young people to find communities where they feel understood. Many teenagers use platforms to learn new skills, discover creative hobbies, and keep in touch with family members who live far away.

Experts suggest that the key is balance. Limiting screen time to less than two hours a day, keeping phones out of the bedroom at night, and following accounts that inspire rather than cause negative feelings are all practical steps young people can take. Parents and schools can also play an important role by having open conversations about digital wellbeing.

The debate around social media is unlikely to go away. As platforms become more sophisticated, it will be important for young users to develop critical thinking skills so they can navigate the online world confidently and safely.`,
            qs: [
                { q: 'According to the text, how many hours of daily social media use are linked to anxiety?', opts: ['More than one hour', 'More than two hours', 'More than three hours', 'More than four hours'], ans: 2 },
                { q: 'What do many young users compare their lives to?', opts: ['News articles', 'Carefully edited images online', 'Their parents\' lives', 'Sports highlights'], ans: 1 },
                { q: 'Which of the following is described as a benefit of social media?', opts: ['It removes the need for exercise', 'It helps isolated young people find communities', 'It always improves school grades', 'It replaces face-to-face friendships'], ans: 1 },
                { q: 'What do experts recommend about screen time?', opts: ['Zero hours per day', 'Less than two hours per day', 'Exactly three hours per day', 'Up to five hours per day'], ans: 1 },
                { q: 'What skill do experts say young people need to develop?', opts: ['Coding skills', 'Creative writing', 'Critical thinking', 'Public speaking'], ans: 2 },
            ]
        },
    ],
    b2: [
        {
            id: 'b2a', title: 'The Psychology of Habit Formation', emoji: '🧠',
            badge: 'b2',
            text: `Habits are the invisible architecture of daily life. Neuroscientists estimate that approximately 40 to 45 percent of our daily actions are habitual — performed automatically without conscious deliberation. Understanding how habits form and how they can be changed has significant implications for health, productivity, and personal development.

The neurological basis of habit formation lies in a process called "chunking." When we repeat a behaviour in a consistent context, the brain gradually automates the sequence, storing it in the basal ganglia — a region associated with procedural memory. This frees up cognitive resources for more demanding tasks, which is why experienced drivers can navigate familiar routes while holding a conversation.

Psychologist Charles Duhigg popularised the concept of the "habit loop," which consists of three components: a cue, a routine, and a reward. The cue triggers the behaviour; the routine is the behaviour itself; and the reward reinforces it, telling the brain that the loop is worth remembering. Crucially, it is the anticipation of the reward — not the reward itself — that drives habitual behaviour over time.

Research suggests that forming a new habit takes anywhere from 18 to 254 days, depending on the complexity of the behaviour and individual differences. The commonly cited figure of "21 days" appears to be a myth with no empirical foundation.

Changing an existing habit is notoriously difficult because the neural pathways associated with it never fully disappear. Instead, behaviour change experts recommend a strategy known as "habit stacking" — linking a desired new behaviour to an existing one — as well as modifying the environment to reduce friction for positive habits and increase it for negative ones.`,
            qs: [
                { q: 'Approximately what percentage of our daily actions are habitual?', opts: ['20–25%', '30–35%', '40–45%', '50–55%'], ans: 2 },
                { q: 'Where in the brain are habits stored?', opts: ['The prefrontal cortex', 'The hippocampus', 'The cerebellum', 'The basal ganglia'], ans: 3 },
                { q: 'In the "habit loop," what is the function of the reward?', opts: ['It triggers the behaviour', 'It IS the behaviour', 'It reinforces the loop so the brain remembers it', 'It replaces the cue over time'], ans: 2 },
                { q: 'What does the research say about the popular "21 days" claim?', opts: ['It is accurate for simple habits', 'It is only true for exercise habits', 'It is a myth with no empirical basis', 'It applies only to teenagers'], ans: 2 },
                { q: 'What does "habit stacking" involve?', opts: ['Replacing all bad habits at once', 'Linking a new behaviour to an existing one', 'Removing all environmental cues', 'Rewarding yourself every 21 days'], ans: 1 },
            ]
        },
    ],
    c1: [
        {
            id: 'c1a', title: 'The Paradox of Choice', emoji: '🤔',
            badge: 'c1',
            text: `In 2004, psychologist Barry Schwartz published a work that challenged one of liberal democracy's most cherished assumptions: that more choice is inherently better. Drawing on a wealth of psychological research, Schwartz argued that an abundance of options, far from liberating individuals, frequently paralyses them and diminishes their satisfaction — a phenomenon he termed "the paradox of choice."

The foundational research underpinning this thesis was conducted by Sheena Iyengar and Mark Lepper, who demonstrated through a now-famous jam experiment that consumers presented with 24 varieties were far less likely to make a purchase than those presented with only 6, despite expressing greater initial interest. The implication was counterintuitive: reducing options can increase both engagement and satisfaction.

Schwartz distinguishes between two psychological types: "maximisers," who feel compelled to evaluate every available option before committing to a choice, and "satisficers," who select the first option that meets a predefined threshold of acceptability. Maximisers, he contends, tend to make objectively better decisions but report lower levels of satisfaction — a troubling paradox given that ostensibly superior outcomes fail to translate into wellbeing.

The mechanism responsible is partly attributable to what economists call "opportunity cost" and psychologists term "counterfactual thinking." When options proliferate, unchosen alternatives become increasingly salient, generating regret even when the selected option is objectively excellent. Moreover, with more choice comes greater personal responsibility; if outcomes disappoint, the individual has only themselves to blame.

Critics have pointed out that subsequent attempts to replicate the jam study have produced mixed results, and that choice overload may be context-dependent rather than universal. Nevertheless, the broader argument — that Western consumer culture's relentless pursuit of optionality may be undermining the very autonomy it purports to serve — retains considerable intellectual force.`,
            qs: [
                { q: 'What is the central argument of Schwartz\'s work?', opts: ['More choice always leads to better decisions', 'An abundance of choice can paralyse people and reduce satisfaction', 'People should always be maximisers', 'Liberal democracies need fewer consumer goods'], ans: 1 },
                { q: 'What did the jam experiment demonstrate?', opts: ['People prefer buying jam to other products', 'A larger variety always increases sales', 'Fewer choices can lead to higher purchase rates', 'Consumers are irrational in all contexts'], ans: 2 },
                { q: 'According to Schwartz, what is paradoxical about maximisers?', opts: ['They make worse decisions but feel happier', 'They make better decisions but report lower satisfaction', 'They always regret their choices regardless of outcome', 'They are less intelligent than satisficers'], ans: 1 },
                { q: 'What psychological process contributes to regret when many options exist?', opts: ['Cognitive dissonance', 'Confirmation bias', 'Counterfactual thinking', 'Anchoring effect'], ans: 2 },
                { q: 'How do critics qualify the jam study\'s findings?', opts: ['They say the study was fraudulent', 'They argue choice overload may be context-dependent', 'They claim maximisers are always happier', 'They suggest the results only apply to food'], ans: 1 },
            ]
        },
    ],
};
let readingLevel = 'a1';
let readingPassageIdx = 0;
let readingAnswers = {};
let readingSubmitted = false;
function initReading() {
    // Build level tabs
    const tabs = document.getElementById('reading-level-tabs');
    const levels = [
        { k: 'starter', label: '🌱 Starter' }, { k: 'a1', label: '☀️ A1' }, { k: 'a2', label: '🌤️ A2' },
        { k: 'b1', label: '⛅ B1' }, { k: 'b2', label: '🌬️ B2' }, { k: 'c1', label: '🌪️ C1' }
    ];
    tabs.innerHTML = levels.map(lv => `
    <button class="tab-btn${lv.k === readingLevel ? ' active' : ''}" onclick="setReadingLevel('${lv.k}',this)">${lv.label}</button>
  `).join('');
    renderReadingPassage();
}
function setReadingLevel(lv, btn) {
    readingLevel = lv;
    readingPassageIdx = 0;
    readingAnswers = {};
    readingSubmitted = false;
    document.querySelectorAll('#reading-level-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderReadingPassage();
}
function renderReadingPassage() {
    const passages = readingData[readingLevel] || [];
    if (!passages.length) {
        document.getElementById('reading-passage-wrap').innerHTML = `<div style="color:var(--text2);font-size:14px;padding:1rem">No passages available for this level yet.</div>`;
        document.getElementById('reading-questions-wrap').innerHTML = '';
        document.getElementById('reading-result').style.display = 'none';
        document.getElementById('reading-nav-btns').innerHTML = '';
        return;
    }
    const p = passages[readingPassageIdx];
    readingAnswers = {};
    readingSubmitted = false;
    // Badge colour map
    const badgeMap = { starter: 'starter', a1: 'a1', a2: 'a2', b1: 'b1', b2: 'b2', c1: 'c1', c2: 'c2' };
    // Passage card
    const paragraphs = p.text.trim().split('\n\n').map(para => `<p style="margin-bottom:.85rem;line-height:1.85;font-size:14px;color:var(--text)">${para.replace(/\n/g, ' ')}</p>`).join('');
    document.getElementById('reading-passage-wrap').innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden">
      <div style="padding:1.1rem 1.4rem;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,var(--bg2),rgba(232,68,106,.05))">
        <div style="font-size:28px">${p.emoji}</div>
        <div>
          <span class="badge ${badgeMap[p.badge]}" style="margin-bottom:4px">${p.badge.toUpperCase()}</span>
          <div style="font-size:15px;font-weight:700;letter-spacing:-.01em">${p.title}</div>
        </div>
        <div style="margin-left:auto;font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--text3)">Passage ${readingPassageIdx + 1} / ${passages.length}</div>
      </div>
      <div style="padding:1.25rem 1.4rem">${paragraphs}</div>
    </div>`;
    // Questions
    const qHtml = p.qs.map((q, qi) => `
    <div class="reading-q-block" id="rq-${qi}" style="background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:1rem 1.2rem;margin-bottom:10px">
      <div style="font-size:13px;font-weight:600;margin-bottom:.75rem;display:flex;gap:8px">
        <span style="background:var(--rose-light);color:var(--rose-dark);border-radius:50%;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;flex-shrink:0;font-family:'JetBrains Mono',monospace">${qi + 1}</span>
        ${q.q}
      </div>
      <div style="display:grid;gap:7px">
        ${q.opts.map((opt, oi) => `
          <button class="reading-opt" id="ropt-${qi}-${oi}" onclick="selectReadingAnswer(${qi},${oi})"
            style="background:var(--bg3);border:1.5px solid var(--border);border-radius:var(--radius-sm);
            padding:.6rem 1rem;font-size:13px;cursor:pointer;text-align:left;color:var(--text);
            transition:all .18s;display:flex;align-items:center;gap:10px">
            <span style="font-family:'JetBrains Mono',monospace;font-size:10px;color:var(--text3);flex-shrink:0">${['A', 'B', 'C', 'D'][oi]}</span>
            ${opt}
          </button>`).join('')}
      </div>
    </div>`).join('');
    document.getElementById('reading-questions-wrap').innerHTML = qHtml;
    document.getElementById('reading-result').style.display = 'none';
    renderReadingNavBtns(passages.length);
}
function selectReadingAnswer(qi, oi) {
    if (readingSubmitted)
        return;
    readingAnswers[qi] = oi;
    // Highlight selected
    const p = (readingData[readingLevel] || [])[readingPassageIdx];
    if (!p)
        return;
    p.qs.forEach((_, q) => {
        p.qs[q].opts.forEach((_, o) => {
            const btn = document.getElementById(`ropt-${q}-${o}`);
            if (!btn)
                return;
            const selected = readingAnswers[q] === o;
            btn.style.background = selected ? 'var(--rose-light)' : 'var(--bg3)';
            btn.style.borderColor = selected ? 'var(--rose-mid)' : 'var(--border)';
            btn.style.color = selected ? 'var(--rose-dark)' : 'var(--text)';
        });
    });
    // Show submit if all answered
    if (Object.keys(readingAnswers).length === p.qs.length) {
        renderReadingNavBtns((readingData[readingLevel] || []).length, true);
    }
}
function submitReadingAnswers() {
    readingSubmitted = true;
    const p = (readingData[readingLevel] || [])[readingPassageIdx];
    if (!p)
        return;
    let correct = 0;
    p.qs.forEach((q, qi) => {
        const chosen = readingAnswers[qi];
        p.qs[qi].opts.forEach((_, oi) => {
            const btn = document.getElementById(`ropt-${qi}-${oi}`);
            if (!btn)
                return;
            if (oi === q.ans) {
                btn.style.background = 'var(--green-light)';
                btn.style.borderColor = 'var(--green)';
                btn.style.color = 'var(--green)';
            }
            else if (chosen === oi) {
                btn.style.background = 'var(--red-light)';
                btn.style.borderColor = 'var(--red)';
                btn.style.color = 'var(--red)';
            }
            btn.style.cursor = 'default';
        });
        if (chosen === q.ans)
            correct++;
    });
    const total = p.qs.length;
    const pct = Math.round(correct / total * 100);
    const xp = correct * 10;
    userXP += xp;
    quizzesToday++;
    if (document.getElementById('sb-xp'))
        document.getElementById('sb-xp').textContent = '⭐ ' + userXP + ' XP';
    if (document.getElementById('tb-xp'))
        document.getElementById('tb-xp').textContent = '⭐ ' + userXP;
    const emoji = pct === 100 ? '🏆' : pct >= 80 ? '🌟' : pct >= 60 ? '👍' : '📖';
    const msg = pct === 100 ? 'Perfect score! Outstanding!' : pct >= 80 ? 'Excellent work!' : pct >= 60 ? 'Good effort — keep reading!' : 'Keep practising — you\'ll improve!';
    const resultEl = document.getElementById('reading-result');
    resultEl.style.display = 'block';
    resultEl.innerHTML = `
    <div style="background:linear-gradient(135deg,var(--bg2),rgba(232,68,106,.07));border:1px solid var(--border);border-radius:var(--radius-lg);padding:1.25rem 1.5rem;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="font-size:40px">${emoji}</div>
      <div style="flex:1">
        <div style="font-size:16px;font-weight:700;margin-bottom:3px">${msg}</div>
        <div style="font-size:13px;color:var(--text2)">You got <strong style="color:var(--rose-dark)">${correct} out of ${total}</strong> correct (${pct}%)</div>
      </div>
      <div style="text-align:center">
        <div style="font-family:'JetBrains Mono',monospace;font-size:28px;font-weight:700;color:var(--violet)">+${xp}</div>
        <div style="font-size:11px;color:var(--text2)">XP earned</div>
      </div>
    </div>`;
    renderReadingNavBtns((readingData[readingLevel] || []).length, false, true);
}
function renderReadingNavBtns(total, showSubmit = false, showNext = false) {
    const navEl = document.getElementById('reading-nav-btns');
    const p = (readingData[readingLevel] || [])[readingPassageIdx];
    const allAnswered = p && Object.keys(readingAnswers).length === p.qs.length;
    let html = '';
    if (readingPassageIdx > 0)
        html += `<button class="btn-outline" onclick="changeReadingPassage(-1)">← Previous</button>`;
    if (showNext || (readingSubmitted && readingPassageIdx < total - 1))
        html += `<button class="btn-primary" onclick="changeReadingPassage(1)">Next Passage →</button>`;
    if (!readingSubmitted && allAnswered && !showNext)
        html += `<button class="btn-primary" onclick="submitReadingAnswers()">✓ Check Answers</button>`;
    if (!readingSubmitted && !allAnswered)
        html += `<span style="font-size:12px;color:var(--text2);align-self:center">Answer all questions to continue</span>`;
    navEl.innerHTML = html;
}
function changeReadingPassage(dir) {
    const passages = readingData[readingLevel] || [];
    readingPassageIdx = Math.max(0, Math.min(passages.length - 1, readingPassageIdx + dir));
    readingAnswers = {};
    readingSubmitted = false;
    renderReadingPassage();
    document.getElementById('page-reading').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// ── Build syllabus index (level cards) ──
function buildSylIndex() {
    const grid = document.getElementById('syl-level-cards');
    if (!grid)
        return;
    grid.innerHTML = sylData.map(lv => {
        const totalTopics = lv.sections.reduce((a, s) => a + s.topics.length, 0);
        const linkedCount = lv.sections.reduce((a, s) => a + s.topics.filter(t => t.link).length, 0);
        const pillNames = lv.sections.map(s => s.title).slice(0, 4);
        return `
    <div class="syl-level-card" onclick="sylGoDetail('${lv.key}')">
      <div class="syl-lc-header">
        <div class="syl-lc-icon" style="background:${lv.bg};color:${lv.color}">${lv.emoji}</div>
        <div>
          <div class="syl-lc-title">
            <span class="badge ${lv.key}" style="margin-bottom:0;margin-right:6px;vertical-align:middle">${lv.key.toUpperCase()}</span>${lv.label}
          </div>
          <div class="syl-lc-desc">${lv.desc}</div>
        </div>
      </div>
      <div class="syl-lc-footer">
        <div class="syl-lc-pills">
          ${pillNames.map(n => `<span class="syl-lc-pill">${n}</span>`).join('')}
          ${lv.sections.length > 4 ? `<span class="syl-lc-pill">+${lv.sections.length - 4} more</span>` : ''}
        </div>
        <span class="syl-lc-arrow">→</span>
      </div>
    </div>`;
    }).join('');
}
// ── Search across all syllabus data ──
let sylSearchFilter = 'all';
function sylSearch(q) {
    q = q.trim().toLowerCase();
    const resEl = document.getElementById('syl-search-results');
    const listEl = document.getElementById('syl-results-list');
    if (!q) {
        resEl.style.display = 'none';
        sylSearchActive = false;
        return;
    }
    sylSearchActive = true;
    resEl.style.display = 'block';
    let results = [];
    sylData.forEach(lv => {
        lv.sections.forEach(sec => {
            if (sylSearchFilter !== 'all') {
                const map = { grammar: 'grammar', vocab: 'vocab', skills: 'plain' };
                if (sec.type !== sylSearchFilter && !(sylSearchFilter === 'skills' && sec.type === 'plain'))
                    return;
            }
            sec.topics.forEach(t => {
                if (t.name.toLowerCase().includes(q)) {
                    results.push({ lv, sec, topic: t });
                }
            });
        });
    });
    if (!results.length) {
        listEl.innerHTML = `<div style="padding:1rem;color:var(--text2);font-size:13px">No topics found for "<strong>${q}</strong>"</div>`;
        return;
    }
    listEl.innerHTML = results.map(r => {
        const hasLink = r.topic.link === 'grammar' || r.topic.link === 'vocab';
        const linkHtml = r.topic.link === 'grammar'
            ? `<button class="syl-view-all-btn" style="padding:6px 14px;font-size:11px;margin:0" onclick="event.stopPropagation();sylGoGrammar('${r.lv.key}')">→ Grammar</button>`
            : r.topic.link === 'vocab'
                ? `<button class="syl-view-all-btn" style="padding:6px 14px;font-size:11px;margin:0" onclick="event.stopPropagation();sylGoVocab('${r.lv.key}',null)">→ Vocabulary</button>`
                : '';
        return `
    <div class="syl-chip${hasLink ? ' linkable' : ''}" style="--chip-accent:${r.lv.dotColor};margin-bottom:7px;${hasLink ? 'cursor:pointer' : ''}" ${hasLink ? `onclick="sylGoDetail('${r.lv.key}')"` : ''}">
      <div class="syl-chip-icon" style="background:${r.lv.bg};color:${r.lv.color}">${r.lv.emoji}</div>
      <div class="syl-chip-text">
        <div class="syl-chip-name">${r.topic.name}</div>
        <div class="syl-chip-meta"><span class="badge ${r.lv.key}" style="margin:0;font-size:9px">${r.lv.key.toUpperCase()}</span> · ${r.sec.title}</div>
      </div>
      ${linkHtml}
    </div>`;
    }).join('');
}
function sylFilterSection(type, btn) {
    sylSearchFilter = type === 'grammar' ? 'grammar' : type === 'vocab' ? 'vocab' : type === 'skills' ? 'skills' : 'all';
    document.querySelectorAll('.syl-ctrl-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const q = document.getElementById('syl-search-input').value;
    if (q)
        sylSearch(q);
}
// ── Init ──
buildSylIndex();
// ═══════════════════════════════
//  SMART NOTES
// ═══════════════════════════════
let notesData = [];
function renderNotes() {
    const el = document.getElementById('notes-list');
    if (!el)
        return;
    if (!notesData.length) {
        el.innerHTML = `<div style="color:var(--text2);font-size:13px;padding:.5rem 0">No notes yet — add your first one below!</div>`;
        return;
    }
    el.innerHTML = notesData.map((n, i) => `
    <div style="background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:1rem 1.1rem;margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div style="font-weight:700;font-size:13px;margin-bottom:5px">${n.title}</div>
        <button onclick="deleteNote(${i})" style="background:none;border:none;cursor:pointer;color:var(--text3);font-size:16px;line-height:1;padding:0">✕</button>
      </div>
      <div style="font-size:12.5px;color:var(--text2);white-space:pre-wrap;line-height:1.7">${n.body}</div>
      <div style="font-size:10px;color:var(--text3);margin-top:6px">${n.date}</div>
    </div>`).join('');
}
function addNote() {
    const t = document.getElementById('note-title-inp').value.trim();
    const b = document.getElementById('note-body-inp').value.trim();
    if (!t && !b)
        return;
    notesData.unshift({ title: t || 'Untitled', body: b, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) });
    document.getElementById('note-title-inp').value = '';
    document.getElementById('note-body-inp').value = '';
    renderNotes();
}
function deleteNote(i) { notesData.splice(i, 1); renderNotes(); }
// ═══════════════════════════════
//  SRS REVIEW
// ═══════════════════════════════
let srsQueue = [], srsIdx = 0, srsFlipped = false;
function initSRS() {
    if (srsQueue.length === 0) {
        // seed with a sample of vocab
        srsQueue = vocabData.filter((_, i) => i % 7 === 0).slice(0, 20).sort(() => Math.random() - .5);
        srsIdx = 0;
    }
    renderSRSCard();
}
function renderSRSCard() {
    const el = document.getElementById('srs-card-wrap');
    if (!el)
        return;
    if (!srsQueue.length) {
        el.innerHTML = `<div style="text-align:center;padding:3rem;color:var(--text2);font-size:14px">🎉 All cards reviewed for today! Come back tomorrow.</div>`;
        return;
    }
    if (srsIdx >= srsQueue.length) {
        el.innerHTML = `<div style="text-align:center;padding:3rem"><div style="font-size:40px;margin-bottom:.75rem">🏆</div><div style="font-weight:700;font-size:17px;margin-bottom:.5rem">Session complete!</div><div style="color:var(--text2);font-size:13px;margin-bottom:1.25rem">You reviewed ${srsQueue.length} cards.</div><button class="btn-primary" onclick="srsQueue=[];initSRS()">Review Again</button></div>`;
        return;
    }
    const c = srsQueue[srsIdx];
    el.innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden;margin-bottom:12px">
      <div style="padding:.75rem 1.25rem;background:var(--bg3);border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
        <span class="badge ${c.lvl}">${c.lvl.toUpperCase()}</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--text3)">${srsIdx + 1} / ${srsQueue.length}</span>
      </div>
      <div style="padding:2rem 1.5rem;text-align:center;min-height:180px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
        <div style="font-size:28px;font-weight:800;letter-spacing:-.02em">${c.w}</div>
        <div style="font-size:13px;color:var(--text3);font-family:'JetBrains Mono',monospace">${c.ipa}</div>
        ${srsFlipped ? `
          <div style="color:var(--text2);font-size:13px;max-width:340px;line-height:1.7;margin-top:.5rem">${c.def}</div>
          <div style="font-size:12px;color:var(--text3);font-style:italic;margin-top:.25rem">"${c.ex}"</div>
        ` : `<button class="btn-outline" style="margin-top:.5rem;font-size:12px" onclick="srsFlipped=true;renderSRSCard()">Show Definition</button>`}
      </div>
    </div>
    ${srsFlipped ? `
    <div style="display:flex;gap:10px;justify-content:center">
      <button class="btn-outline" style="flex:1;max-width:150px;border-color:var(--red);color:var(--red)" onclick="srsAnswer('hard')">😰 Hard</button>
      <button class="btn-outline" style="flex:1;max-width:150px" onclick="srsAnswer('ok')">🤔 OK</button>
      <button class="btn-primary" style="flex:1;max-width:150px" onclick="srsAnswer('easy')">😊 Easy</button>
    </div>` : ''}`;
}
function srsAnswer(diff) {
    srsIdx++;
    srsFlipped = false;
    if (diff === 'hard')
        srsQueue.push(srsQueue[srsIdx - 1]); // push to end
    renderSRSCard();
}
// ═══════════════════════════════
//  MY GOALS
// ═══════════════════════════════
let goalsData = [
    { text: 'Complete 5 lessons this week', done: false },
    { text: 'Learn 30 new vocabulary words', done: false },
    { text: 'Finish 3 reading passages', done: false },
];
function renderGoals() {
    const el = document.getElementById('goals-grid');
    if (!el)
        return;
    el.innerHTML = goalsData.map((g, i) => `
    <div style="background:var(--bg2);border:1.5px solid ${g.done ? 'var(--green)' : 'var(--border)'};border-radius:var(--radius-lg);padding:1.1rem 1.25rem;display:flex;align-items:flex-start;gap:12px;transition:border-color .2s">
      <button onclick="toggleGoal(${i})" style="width:22px;height:22px;border-radius:50%;border:2px solid ${g.done ? 'var(--green)' : 'var(--border2)'};background:${g.done ? 'var(--green)' : 'transparent'};cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:12px;transition:all .18s">${g.done ? '✓' : ''}</button>
      <div style="flex:1">
        <div style="font-size:13px;font-weight:500;${g.done ? 'text-decoration:line-through;color:var(--text3)' : ''}">${g.text}</div>
      </div>
      <button onclick="deleteGoal(${i})" style="background:none;border:none;cursor:pointer;color:var(--text3);font-size:14px">✕</button>
    </div>`).join('');
}
function toggleGoal(i) { goalsData[i].done = !goalsData[i].done; renderGoals(); }
function deleteGoal(i) { goalsData.splice(i, 1); renderGoals(); }
function addGoal() {
    const v = document.getElementById('goal-inp').value.trim();
    if (!v)
        return;
    goalsData.push({ text: v, done: false });
    document.getElementById('goal-inp').value = '';
    renderGoals();
}
// ═══════════════════════════════
//  COMMUNITY CHAT
// ═══════════════════════════════
const chatSeed = [
    { user: 'Priya', avatar: 'P', color: '#5EA8FF', msg: 'Hello everyone! 👋 Just joined English Edge — it\'s amazing!', time: '09:14' },
    { user: 'Ahmed', avatar: 'A', color: '#4ADE80', msg: 'Welcome Priya! I\'ve been using it for 2 weeks. My vocabulary improved a lot 😊', time: '09:15' },
    { user: 'Sara', avatar: 'S', color: '#F0B429', msg: 'Can anyone explain the difference between "since" and "for"?', time: '09:18' },
    { user: 'Ahmed', avatar: 'A', color: '#4ADE80', msg: '"For" is used with a duration — e.g. "I have studied for 2 hours". "Since" is used with a point in time — "since 9am".', time: '09:20' },
    { user: 'Priya', avatar: 'P', color: '#5EA8FF', msg: 'That\'s so helpful! Thank you Ahmed 🙏', time: '09:21' },
];
let chatMessages = [...chatSeed];
let chatInited = false;
function initChat() {
    if (!chatInited) {
        chatInited = true;
    }
    renderChat();
}
function renderChat() {
    const el = document.getElementById('chat-messages');
    if (!el)
        return;
    el.innerHTML = chatMessages.map(m => `
    <div style="display:flex;gap:10px;align-items:flex-start">
      <div style="width:32px;height:32px;border-radius:50%;background:${m.color};flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff">${m.avatar}</div>
      <div style="flex:1">
        <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:3px">
          <span style="font-size:12px;font-weight:700">${m.user}</span>
          <span style="font-size:10px;color:var(--text3);font-family:'JetBrains Mono',monospace">${m.time}</span>
        </div>
        <div style="background:var(--bg3);border-radius:var(--radius-sm);padding:8px 12px;font-size:13px;line-height:1.6;color:var(--text)">${m.msg}</div>
      </div>
    </div>`).join('');
    el.scrollTop = el.scrollHeight;
}
function sendChat() {
    const inp = document.getElementById('chat-inp');
    const v = inp.value.trim();
    if (!v)
        return;
    const name = currentUser ? currentUser.name : 'You';
    const letter = name.charAt(0).toUpperCase();
    const now = new Date();
    const time = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    chatMessages.push({ user: name, avatar: letter, color: 'var(--rose)', msg: v, time });
    inp.value = '';
    renderChat();
}
// ═══════════════════════════════
//  PROFILE
// ═══════════════════════════════
function renderProfile() {
    const nameEl = document.getElementById('profile-name');
    const emailEl = document.getElementById('profile-email');
    const avatarEl = document.getElementById('profile-avatar');
    const stk = document.getElementById('profile-streak');
    const xpEl = document.getElementById('profile-xp');
    const wEl = document.getElementById('profile-words');
    const qEl = document.getElementById('profile-quizzes');
    if (currentUser) {
        nameEl.textContent = currentUser.name;
        emailEl.textContent = currentUser.email || 'Signed in';
        avatarEl.textContent = currentUser.name.charAt(0).toUpperCase();
    }
    if (stk)
        stk.textContent = userStreak;
    if (xpEl)
        xpEl.textContent = userXP;
    if (wEl)
        wEl.textContent = wordsToday;
    if (qEl)
        qEl.textContent = quizzesToday;
    // Achievements
    const ach = document.getElementById('achievements-list');
    if (ach) {
        const badges = [
            { emoji: '🔥', label: 'First Streak', desc: 'Logged in two days in a row', earned: userStreak >= 2 },
            { emoji: '⭐', label: 'XP Earner', desc: 'Earned 100+ XP', earned: userXP >= 100 },
            { emoji: '📖', label: 'Bookworm', desc: 'Completed a reading passage', earned: quizzesToday > 0 },
            { emoji: '🎯', label: 'Quiz Master', desc: 'Got 5 questions correct', earned: userXP >= 50 },
            { emoji: '🌟', label: 'Word Nerd', desc: 'Reviewed 10+ vocabulary cards', earned: wordsToday >= 10 },
        ];
        ach.innerHTML = badges.map(b => `
      <div style="display:flex;align-items:center;gap:10px;opacity:${b.earned ? 1 : .35}">
        <div style="width:36px;height:36px;border-radius:50%;background:${b.earned ? 'var(--rose-light)' : 'var(--bg3)'};border:1px solid ${b.earned ? 'var(--rose-mid)' : 'var(--border)'};display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0">${b.emoji}</div>
        <div>
          <div style="font-size:12.5px;font-weight:700">${b.label}</div>
          <div style="font-size:11px;color:var(--text2)">${b.desc}</div>
        </div>
        ${b.earned ? '<span style="margin-left:auto;font-size:10px;color:var(--green);font-weight:600">✓ Earned</span>' : ''}
      </div>`).join('');
    }
}
// ── Sidebar escape key ──
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeSidebar();
        document.getElementById('login-overlay').classList.remove('show');
        document.getElementById('settings-overlay').classList.remove('show');
        closeAssessment();
    }
});
// Animate stats on home load
window.addEventListener('load', () => {
    document.querySelectorAll('.stat .num').forEach(el => {
        const target = parseInt(el.textContent) || 0;
        if (isNaN(target) || el.textContent.includes('+'))
            return;
        let cur = 0;
        const step = Math.ceil(target / 30);
        const iv = setInterval(() => {
            cur = Math.min(cur + step, target);
            el.textContent = cur;
            if (cur >= target)
                clearInterval(iv);
        }, 30);
    });
});
// ── THEME TOGGLE (Light / Dark) ──
function applyTheme(theme) {
    if (theme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    }
    else {
        document.documentElement.removeAttribute('data-theme');
    }
    document.querySelectorAll('.tt-knob').forEach(k => { k.textContent = theme === 'light' ? '☀️' : '🌙'; });
    try {
        localStorage.setItem('english-edge-theme', theme);
    }
    catch (e) { }
}
function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    applyTheme(current === 'light' ? 'dark' : 'light');
}
(function initTheme() {
    let saved = 'dark';
    try {
        saved = localStorage.getItem('english-edge-theme') || 'dark';
    }
    catch (e) { }
    if (saved === 'light')
        document.documentElement.setAttribute('data-theme', 'light');
    document.querySelectorAll('.tt-knob').forEach(k => { k.textContent = saved === 'light' ? '☀️' : '🌙'; });
})();
