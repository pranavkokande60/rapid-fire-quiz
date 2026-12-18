# Rapid Fire — Timed Trivia Desk

A fast, keyboard-friendly timed trivia game built with vanilla HTML, CSS, and modular JavaScript.

## Features

- **5 Curated Decks + All Mix**: Coding Trivia, Cricket, Anime, General Knowledge, and Bollywood (50 questions total, each with an explanation).
- **3 Clock Modes**:
  - **Classic 10**: 10 questions with 15 seconds per question.
  - **60s Blitz**: One 60-second clock — answer as many questions as you can.
  - **Sudden Death**: 12 seconds per question — one wrong answer or timeout ends the run.
- **Fisher-Yates Shuffling**: Shuffles both question order and answer option order on every run.
- **Speed Bonus & Streak Multiplier**: Faster answers earn extra points, and consecutive hits scale your multiplier (`1×`, `2×` at 3+ streak, `3×` at 6+ streak).
- **Tactical Lifelines**: One `50 / 50` (eliminates two wrong options) and one `+10s Clock` per round.
- **Synthesized Audio & Persistent Records**: Web Audio API sound effects with mute toggle, plus `localStorage` tracking for per-deck/mode high scores, lifetime accuracy, best streak, and recent round history.
- **Post-Round Breakdown**: Question-by-question review showing your pick, the correct answer, response pace, and explanation.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `1` – `4` | Select answer option |
| `Enter` / `Space` | Start round / advance to next question |
| `F` | Use `50 / 50` lifeline |
| `T` | Use `+10s Clock` lifeline |
| `R` | Play again (on results screen) |
| `M` | Mute / unmute sound effects |
| `Esc` | Close records modal |

## Running Locally

Because the app uses ES modules (`type="module"`), serve it over a local HTTP server rather than opening `index.html` directly via `file://`:

```bash
python -m http.server 8765
```

Then open `http://localhost:8765` in your browser.

## Project Structure

```text
rapid-fire-quiz/
├── index.html          # Semantic layout & views (Setup, Quiz, Results, Records modal)
├── styles.css          # Editorial print-and-ink styling
├── data/
│   └── questions.js    # Categories, modes, and 50-question bank
└── js/
    ├── app.js          # Game engine, timers, scoring, keyboard shortcuts
    ├── audio.js        # Web Audio API sound synthesizer
    └── storage.js      # localStorage persistence for records & history
```
