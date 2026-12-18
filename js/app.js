import { CATEGORIES, MODES, QUESTIONS } from '../data/questions.js';
import { soundFX } from './audio.js';
import { QuizStore } from './storage.js';

// ── Utilities ───────────────────────────────────────────────────
function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function prepareQuestion(raw) {
  const indexed = raw.options.map((text, idx) => ({
    text,
    isCorrect: idx === raw.answerIndex,
  }));
  const shuffled = shuffleArray(indexed);
  return {
    ...raw,
    options: shuffled.map((item) => item.text),
    answerIndex: shuffled.findIndex((item) => item.isCorrect),
  };
}

function formatClock(seconds) {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getMultiplier(streak) {
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

function getCategoryLabel(categoryId) {
  return CATEGORIES.find((c) => c.id === categoryId)?.label ?? categoryId;
}

// ── DOM References ──────────────────────────────────────────────
const views = {
  setup: document.getElementById('setupView'),
  quiz: document.getElementById('quizView'),
  results: document.getElementById('resultsView'),
};

const els = {
  brandHomeBtn: document.getElementById('brandHomeBtn'),
  soundToggleBtn: document.getElementById('soundToggleBtn'),
  soundLabel: document.getElementById('soundLabel'),
  statsOpenBtn: document.getElementById('statsOpenBtn'),
  statsCloseBtn: document.getElementById('statsCloseBtn'),
  statsModal: document.getElementById('statsModal'),
  resetStatsBtn: document.getElementById('resetStatsBtn'),

  categoryGrid: document.getElementById('categoryGrid'),
  modeGrid: document.getElementById('modeGrid'),
  comboHighScore: document.getElementById('comboHighScore'),
  startQuizBtn: document.getElementById('startQuizBtn'),

  questionCounter: document.getElementById('questionCounter'),
  liveScore: document.getElementById('liveScore'),
  liveStreak: document.getElementById('liveStreak'),
  timerBlock: document.querySelector('.timer-block'),
  timerModeLabel: document.getElementById('timerModeLabel'),
  timerDisplay: document.getElementById('timerDisplay'),
  timerFill: document.getElementById('timerFill'),

  questionCard: document.getElementById('questionCard'),
  questionCategoryTag: document.getElementById('questionCategoryTag'),
  questionDifficultyTag: document.getElementById('questionDifficultyTag'),
  questionText: document.getElementById('questionText'),
  optionsList: document.getElementById('optionsList'),
  feedbackStrip: document.getElementById('feedbackStrip'),
  feedbackVerdict: document.getElementById('feedbackVerdict'),
  feedbackExplanation: document.getElementById('feedbackExplanation'),
  nextQuestionBtn: document.getElementById('nextQuestionBtn'),

  lifelineFiftyBtn: document.getElementById('lifelineFiftyBtn'),
  lifelineTimeBtn: document.getElementById('lifelineTimeBtn'),
  fiftyCount: document.getElementById('fiftyCount'),
  timeCount: document.getElementById('timeCount'),
  quitRoundBtn: document.getElementById('quitRoundBtn'),

  resultsEyebrow: document.getElementById('resultsEyebrow'),
  newRecordBadge: document.getElementById('newRecordBadge'),
  finalScore: document.getElementById('finalScore'),
  finalBestNote: document.getElementById('finalBestNote'),
  finalAccuracy: document.getElementById('finalAccuracy'),
  finalCorrectCount: document.getElementById('finalCorrectCount'),
  finalStreak: document.getElementById('finalStreak'),
  finalAvgTime: document.getElementById('finalAvgTime'),
  playAgainBtn: document.getElementById('playAgainBtn'),
  changeSetupBtn: document.getElementById('changeSetupBtn'),
  reviewSummary: document.getElementById('reviewSummary'),
  reviewList: document.getElementById('reviewList'),

  lifetimeRounds: document.getElementById('lifetimeRounds'),
  lifetimeAccuracy: document.getElementById('lifetimeAccuracy'),
  lifetimeStreak: document.getElementById('lifetimeStreak'),
  historyList: document.getElementById('historyList'),
};

// ── Application State ───────────────────────────────────────────
const state = {
  activeView: 'setup',
  selectedCategory: 'all',
  selectedMode: 'classic',

  deck: [],
  currentIndex: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  answered: false,
  lifelines: { fifty: 1, extraTime: 1 },
  eliminatedIndices: new Set(),

  timerId: null,
  remainingTime: 0,
  maxTimerReference: 15,
  questionStartedAt: 0,
  historyLog: [], // per-question review records
};

// ── View & Sound Helpers ────────────────────────────────────────
function showView(name) {
  state.activeView = name;
  Object.entries(views).forEach(([key, section]) => {
    section.classList.toggle('is-active', key === name);
  });
}

function syncSoundButton() {
  const muted = soundFX.isMuted();
  els.soundToggleBtn.setAttribute('aria-pressed', String(muted));
  els.soundLabel.textContent = muted ? 'Muted' : 'Sound On';
}

// ── Setup Rendering ─────────────────────────────────────────────
function renderSetupChoices() {
  els.categoryGrid.replaceChildren();
  CATEGORIES.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-card${state.selectedCategory === cat.id ? ' is-selected' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.selectedCategory === cat.id));

    const title = document.createElement('span');
    title.className = 'choice-title';
    title.textContent = cat.label;

    const desc = document.createElement('span');
    desc.className = 'choice-desc';
    desc.textContent = cat.description;

    btn.append(title, desc);
    btn.addEventListener('click', () => {
      state.selectedCategory = cat.id;
      renderSetupChoices();
    });
    els.categoryGrid.appendChild(btn);
  });

  els.modeGrid.replaceChildren();
  MODES.forEach((mode) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-card${state.selectedMode === mode.id ? ' is-selected' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.selectedMode === mode.id));

    const title = document.createElement('span');
    title.className = 'choice-title';
    title.textContent = mode.label;

    const desc = document.createElement('span');
    desc.className = 'choice-desc';
    desc.textContent = mode.description;

    btn.append(title, desc);
    btn.addEventListener('click', () => {
      state.selectedMode = mode.id;
      renderSetupChoices();
    });
    els.modeGrid.appendChild(btn);
  });

  const best = QuizStore.getHighScore(state.selectedCategory, state.selectedMode);
  els.comboHighScore.textContent = `${best} pts`;
}

// ── Quiz Engine ─────────────────────────────────────────────────
function getActiveMode() {
  return MODES.find((m) => m.id === state.selectedMode) || MODES[0];
}

function stopTimer() {
  if (state.timerId !== null) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function updateTimerUI() {
  els.timerDisplay.textContent = formatClock(state.remainingTime);
  const pct = Math.max(0, Math.min(100, (state.remainingTime / state.maxTimerReference) * 100));
  els.timerFill.style.width = `${pct}%`;
  els.timerBlock.classList.toggle('is-urgent', state.remainingTime <= 5);
}

function startTimer(seconds) {
  stopTimer();
  state.remainingTime = seconds;
  state.maxTimerReference = seconds;
  updateTimerUI();

  state.timerId = setInterval(() => {
    state.remainingTime -= 1;
    updateTimerUI();

    if (state.remainingTime > 0 && state.remainingTime <= 5) {
      soundFX.tick();
    }

    if (state.remainingTime <= 0) {
      stopTimer();
      handleTimeout();
    }
  }, 1000);
}

function startQuiz() {
  const mode = getActiveMode();
  const pool =
    state.selectedCategory === 'all'
      ? QUESTIONS
      : QUESTIONS.filter((q) => q.category === state.selectedCategory);

  const shuffled = shuffleArray(pool).map(prepareQuestion);
  state.deck = mode.questionLimit ? shuffled.slice(0, mode.questionLimit) : shuffled;

  state.currentIndex = 0;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.answered = false;
  state.lifelines = { fifty: 1, extraTime: 1 };
  state.eliminatedIndices = new Set();
  state.historyLog = [];

  els.timerModeLabel.textContent = mode.totalTime ? 'Blitz Clock' : 'Question Clock';
  showView('quiz');
  renderCurrentQuestion();

  if (mode.totalTime) {
    startTimer(mode.totalTime);
  }
}

function updateTelemetry() {
  const mode = getActiveMode();
  const currentNum = String(state.currentIndex + 1).padStart(2, '0');
  els.questionCounter.textContent = mode.questionLimit
    ? `${currentNum} / ${String(state.deck.length).padStart(2, '0')}`
    : `Q${currentNum}`;

  els.liveScore.textContent = String(state.score);
  const mult = getMultiplier(state.streak);
  els.liveStreak.textContent = `${state.streak} (${mult}×)`;

  els.fiftyCount.textContent = `${state.lifelines.fifty} left`;
  els.timeCount.textContent = `${state.lifelines.extraTime} left`;

  els.lifelineFiftyBtn.disabled = state.answered || state.lifelines.fifty <= 0;
  els.lifelineTimeBtn.disabled = state.answered || state.lifelines.extraTime <= 0;
}

function renderCurrentQuestion() {
  const mode = getActiveMode();
  const q = state.deck[state.currentIndex];
  if (!q) {
    finishQuiz('Deck Complete');
    return;
  }

  state.answered = false;
  state.eliminatedIndices = new Set();
  state.questionStartedAt = performance.now();

  els.questionCard.classList.remove('is-shake');
  els.feedbackStrip.hidden = true;
  els.questionCategoryTag.textContent = getCategoryLabel(q.category);
  els.questionDifficultyTag.textContent = q.difficulty;
  els.questionText.textContent = q.question;

  els.optionsList.replaceChildren();
  q.options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.dataset.index = String(idx);

    const keyBadge = document.createElement('span');
    keyBadge.className = 'option-key';
    keyBadge.textContent = String(idx + 1);

    const label = document.createElement('span');
    label.textContent = optText;

    btn.append(keyBadge, label);
    btn.addEventListener('click', () => handleAnswer(idx));
    els.optionsList.appendChild(btn);
  });

  updateTelemetry();

  if (mode.timePerQuestion) {
    startTimer(mode.timePerQuestion);
  }
}

function handleAnswer(selectedIndex) {
  if (state.answered) return;
  const mode = getActiveMode();
  const q = state.deck[state.currentIndex];
  state.answered = true;

  if (mode.timePerQuestion) {
    stopTimer();
  }

  const elapsedSec = Math.max(0.1, (performance.now() - state.questionStartedAt) / 1000);
  const isCorrect = selectedIndex === q.answerIndex;

  // Score calculation: base 100 + speed bonus (up to 50) * streak multiplier
  let pointsEarned = 0;
  if (isCorrect) {
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    const mult = getMultiplier(state.streak);
    const speedBonus = mode.timePerQuestion
      ? Math.round((state.remainingTime / mode.timePerQuestion) * 50)
      : Math.max(10, Math.round(50 - elapsedSec * 4));
    pointsEarned = (100 + Math.max(0, speedBonus)) * mult;
    state.score += pointsEarned;
    soundFX.correct();
  } else {
    state.streak = 0;
    els.questionCard.classList.add('is-shake');
    soundFX.wrong();
  }

  // Highlight buttons
  const optionButtons = els.optionsList.querySelectorAll('.option-btn');
  optionButtons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.answerIndex) {
      btn.classList.add('is-correct');
    } else if (idx === selectedIndex) {
      btn.classList.add('is-wrong');
    }
  });

  state.historyLog.push({
    question: q.question,
    options: q.options,
    correctIndex: q.answerIndex,
    pickedIndex: selectedIndex,
    isCorrect,
    timedOut: false,
    elapsedSec,
    explanation: q.explanation,
  });

  showFeedback(
    isCorrect ? `Correct · +${pointsEarned} pts` : 'Incorrect',
    q.explanation,
    isCorrect
  );
  updateTelemetry();

  if (!isCorrect && mode.suddenDeath) {
    els.nextQuestionBtn.querySelector('span').textContent = 'View Scorecard';
  } else {
    const isLast = state.currentIndex >= state.deck.length - 1;
    els.nextQuestionBtn.querySelector('span').textContent = isLast ? 'Finish' : 'Next';
  }
}

function handleTimeout() {
  if (state.answered) return;
  const mode = getActiveMode();

  if (mode.totalTime) {
    // 60s Blitz clock expired
    finishQuiz('Time Up — Blitz Complete');
    return;
  }

  const q = state.deck[state.currentIndex];
  state.answered = true;
  state.streak = 0;
  els.questionCard.classList.add('is-shake');
  soundFX.wrong();

  const optionButtons = els.optionsList.querySelectorAll('.option-btn');
  optionButtons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.answerIndex) {
      btn.classList.add('is-correct');
    }
  });

  state.historyLog.push({
    question: q.question,
    options: q.options,
    correctIndex: q.answerIndex,
    pickedIndex: null,
    isCorrect: false,
    timedOut: true,
    elapsedSec: mode.timePerQuestion || 0,
    explanation: q.explanation,
  });

  showFeedback('Time Expired', q.explanation, false);
  updateTelemetry();

  if (mode.suddenDeath) {
    els.nextQuestionBtn.querySelector('span').textContent = 'View Scorecard';
  } else {
    const isLast = state.currentIndex >= state.deck.length - 1;
    els.nextQuestionBtn.querySelector('span').textContent = isLast ? 'Finish' : 'Next';
  }
}

function showFeedback(verdictText, explanation, isCorrect) {
  els.feedbackVerdict.textContent = verdictText;
  els.feedbackVerdict.className = `feedback-verdict ${isCorrect ? 'is-correct' : 'is-wrong'}`;
  els.feedbackExplanation.textContent = explanation;
  els.feedbackStrip.hidden = false;
}

function advanceQuestion() {
  const mode = getActiveMode();
  const lastRecord = state.historyLog[state.historyLog.length - 1];

  if (mode.suddenDeath && lastRecord && !lastRecord.isCorrect) {
    finishQuiz('Sudden Death Ended');
    return;
  }

  if (state.currentIndex >= state.deck.length - 1) {
    finishQuiz('Round Complete');
    return;
  }

  state.currentIndex += 1;
  renderCurrentQuestion();
}

function useFiftyFifty() {
  if (state.answered || state.lifelines.fifty <= 0) return;
  const q = state.deck[state.currentIndex];
  const wrongIndices = q.options
    .map((_, idx) => idx)
    .filter((idx) => idx !== q.answerIndex && !state.eliminatedIndices.has(idx));

  const toEliminate = shuffleArray(wrongIndices).slice(0, 2);
  toEliminate.forEach((idx) => {
    state.eliminatedIndices.add(idx);
    const btn = els.optionsList.querySelector(`[data-index="${idx}"]`);
    if (btn) {
      btn.classList.add('is-eliminated');
      btn.disabled = true;
    }
  });

  state.lifelines.fifty -= 1;
  updateTelemetry();
}

function useExtraTime() {
  if (state.answered || state.lifelines.extraTime <= 0) return;
  state.lifelines.extraTime -= 1;
  state.remainingTime += 10;
  if (state.remainingTime > state.maxTimerReference) {
    state.maxTimerReference = state.remainingTime;
  }
  updateTimerUI();
  updateTelemetry();
}

function finishQuiz(reasonLabel) {
  stopTimer();
  soundFX.finish();

  const mode = getActiveMode();
  const total = state.historyLog.length;
  const correct = state.historyLog.filter((item) => item.isCorrect).length;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const avgPace =
    total > 0
      ? (state.historyLog.reduce((sum, r) => sum + r.elapsedSec, 0) / total).toFixed(1)
      : '0.0';

  const { isNewHigh, highScore } = QuizStore.recordRound({
    categoryId: state.selectedCategory,
    categoryLabel: getCategoryLabel(state.selectedCategory),
    modeId: state.selectedMode,
    modeLabel: mode.label,
    score: state.score,
    correct,
    total,
    bestStreak: state.bestStreak,
  });

  els.resultsEyebrow.textContent = `${reasonLabel} · ${getCategoryLabel(state.selectedCategory)} · ${mode.label}`;
  els.newRecordBadge.hidden = !isNewHigh;
  els.finalScore.textContent = String(state.score);
  els.finalBestNote.textContent = `Best: ${highScore}`;
  els.finalAccuracy.textContent = `${accuracy}%`;
  els.finalCorrectCount.textContent = `${correct} / ${total} correct`;
  els.finalStreak.textContent = String(state.bestStreak);
  els.finalAvgTime.textContent = `${avgPace}s`;

  renderReviewList();
  showView('results');
}

function renderReviewList() {
  els.reviewList.replaceChildren();
  const count = state.historyLog.length;
  els.reviewSummary.textContent = `${count} ${count === 1 ? 'question' : 'questions'}`;

  if (state.historyLog.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted-text';
    empty.textContent = 'No questions were answered in this round.';
    els.reviewList.appendChild(empty);
    return;
  }

  state.historyLog.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'review-item';

    const top = document.createElement('div');
    top.className = 'review-item-top';

    const status = document.createElement('span');
    status.className = `review-status ${item.isCorrect ? 'is-correct' : 'is-wrong'}`;
    status.textContent = item.isCorrect
      ? `#${idx + 1} · Correct`
      : item.timedOut
        ? `#${idx + 1} · Timed Out`
        : `#${idx + 1} · Incorrect`;

    const pace = document.createElement('span');
    pace.className = 'mono muted-text';
    pace.textContent = `${item.elapsedSec.toFixed(1)}s`;

    top.append(status, pace);

    const qTitle = document.createElement('p');
    qTitle.className = 'review-q';
    qTitle.textContent = item.question;

    const answers = document.createElement('div');
    answers.className = 'review-answers';

    const yourPick = document.createElement('span');
    yourPick.textContent =
      item.pickedIndex !== null
        ? `Your pick: ${item.options[item.pickedIndex]}`
        : 'Your pick: —';

    const rightPick = document.createElement('span');
    rightPick.textContent = `Answer: ${item.options[item.correctIndex]}`;

    answers.append(yourPick, rightPick);

    const expl = document.createElement('p');
    expl.className = 'review-expl';
    expl.textContent = item.explanation;

    card.append(top, qTitle, answers, expl);
    els.reviewList.appendChild(card);
  });
}

// ── Records Modal ───────────────────────────────────────────────
function openStatsModal() {
  const summary = QuizStore.getSummary();
  els.lifetimeRounds.textContent = String(summary.roundsPlayed);
  els.lifetimeAccuracy.textContent = `${summary.accuracy}%`;
  els.lifetimeStreak.textContent = String(summary.bestStreak);

  els.historyList.replaceChildren();
  if (summary.history.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted-text';
    p.textContent = 'No completed rounds yet.';
    els.historyList.appendChild(p);
  } else {
    summary.history.forEach((run) => {
      const row = document.createElement('div');
      row.className = 'history-row';

      const left = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = `${run.categoryLabel} · ${run.modeLabel}`;
      const meta = document.createElement('div');
      meta.className = 'history-meta';
      const dateStr = new Date(run.timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      meta.textContent = `${dateStr} · ${run.correct}/${run.total} correct`;
      left.append(title, meta);

      const right = document.createElement('strong');
      right.className = 'mono';
      right.textContent = `${run.score} pts`;

      row.append(left, right);
      els.historyList.appendChild(row);
    });
  }

  els.statsModal.hidden = false;
}

function closeStatsModal() {
  els.statsModal.hidden = true;
}

// ── Event Listeners ─────────────────────────────────────────────
els.brandHomeBtn.addEventListener('click', () => {
  stopTimer();
  renderSetupChoices();
  showView('setup');
});

els.soundToggleBtn.addEventListener('click', () => {
  soundFX.toggleMute();
  syncSoundButton();
});

els.statsOpenBtn.addEventListener('click', openStatsModal);
els.statsCloseBtn.addEventListener('click', closeStatsModal);
els.statsModal.addEventListener('click', (e) => {
  if (e.target === els.statsModal) closeStatsModal();
});

els.resetStatsBtn.addEventListener('click', () => {
  QuizStore.clear();
  openStatsModal();
  renderSetupChoices();
});

els.startQuizBtn.addEventListener('click', startQuiz);
els.nextQuestionBtn.addEventListener('click', advanceQuestion);
els.lifelineFiftyBtn.addEventListener('click', useFiftyFifty);
els.lifelineTimeBtn.addEventListener('click', useExtraTime);

els.quitRoundBtn.addEventListener('click', () => {
  stopTimer();
  if (state.historyLog.length > 0) {
    finishQuiz('Ended Early');
  } else {
    renderSetupChoices();
    showView('setup');
  }
});

els.playAgainBtn.addEventListener('click', startQuiz);
els.changeSetupBtn.addEventListener('click', () => {
  renderSetupChoices();
  showView('setup');
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (!els.statsModal.hidden) {
    if (e.key === 'Escape') closeStatsModal();
    return;
  }

  const key = e.key.toLowerCase();

  if (key === 'm') {
    soundFX.toggleMute();
    syncSoundButton();
    return;
  }

  if (state.activeView === 'setup') {
    if (e.key === 'Enter') {
      e.preventDefault();
      startQuiz();
    }
    return;
  }

  if (state.activeView === 'quiz') {
    if (!state.answered && ['1', '2', '3', '4'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (!state.eliminatedIndices.has(idx)) {
        handleAnswer(idx);
      }
      return;
    }
    if (!state.answered && key === 'f') {
      useFiftyFifty();
      return;
    }
    if (!state.answered && key === 't') {
      useExtraTime();
      return;
    }
    if (state.answered && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      advanceQuestion();
    }
    return;
  }

  if (state.activeView === 'results') {
    if (key === 'r') {
      e.preventDefault();
      startQuiz();
    }
  }
});

// ── Init ────────────────────────────────────────────────────────
syncSoundButton();
renderSetupChoices();
showView('setup');
