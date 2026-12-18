const STORAGE_KEY = 'rapid_fire_records_v1';

const DEFAULT_DATA = {
  highScores: {}, // key: `${categoryId}:${modeId}` -> number
  bestStreak: 0,
  roundsPlayed: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  history: [], // recent 12 runs
};

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_DATA),
      ...parsed,
      highScores: { ...(parsed.highScores || {}) },
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function writeStore(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const QuizStore = {
  getHighScore(categoryId, modeId) {
    const data = readStore();
    return data.highScores[`${categoryId}:${modeId}`] || 0;
  },

  recordRound({ categoryId, categoryLabel, modeId, modeLabel, score, correct, total, bestStreak }) {
    const data = readStore();
    const comboKey = `${categoryId}:${modeId}`;
    const prevHigh = data.highScores[comboKey] || 0;
    const isNewHigh = score > 0 && score > prevHigh;

    if (isNewHigh) {
      data.highScores[comboKey] = score;
    }

    data.roundsPlayed += 1;
    data.totalAnswered += total;
    data.totalCorrect += correct;
    if (bestStreak > data.bestStreak) {
      data.bestStreak = bestStreak;
    }

    data.history.unshift({
      timestamp: Date.now(),
      categoryLabel,
      modeLabel,
      score,
      correct,
      total,
    });
    data.history = data.history.slice(0, 12);

    writeStore(data);
    return {
      isNewHigh,
      highScore: data.highScores[comboKey] || 0,
    };
  },

  getSummary() {
    const data = readStore();
    const accuracy =
      data.totalAnswered > 0
        ? Math.round((data.totalCorrect / data.totalAnswered) * 100)
        : 0;
    return {
      roundsPlayed: data.roundsPlayed,
      accuracy,
      bestStreak: data.bestStreak,
      history: data.history,
    };
  },

  clear() {
    writeStore(structuredClone(DEFAULT_DATA));
  },
};
