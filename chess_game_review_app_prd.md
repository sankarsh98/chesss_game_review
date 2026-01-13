# Product Requirements Document (PRD)

## Product Name
Chess Game Review App

## Version
v1.0

## Author
Sankarsh Pallela

## Last Updated
January 2026

---

## 1. Overview

The Chess Game Review App helps players analyze completed chess games using engine-driven evaluation. It provides move-by-move feedback (Brilliant, Best, Excellent, Good, etc.), overall accuracy percentages, visual insights, and learning-oriented explanations.

The product is inspired by platforms like Chess.com and Lichess, but is designed to be:
- Engine-agnostic
- Educational-first
- Scalable for future AI coaching features

---

## 2. Goals & Objectives

### Primary Goals
- Help users understand **why** moves are good or bad
- Provide an objective **accuracy score** per player
- Make chess improvement measurable and engaging

### Success Metrics
- % of users reviewing at least one game per session
- Avg. time spent on game review
- User return rate after first review
- Accuracy explanations viewed per game

---

## 3. Target Users

### Personas
1. **Beginner (400–1000 Elo)**
   - Wants simple feedback
   - Learns from mistakes

2. **Intermediate (1000–1800 Elo)**
   - Interested in accuracy scores
   - Wants to compare best vs played moves

3. **Advanced (1800+ Elo)**
   - Looks for engine depth
   - Interested in critical moments and alternatives

---

## 4. Core Features (MVP)

### 4.1 Game Input
- Upload PGN file
- Paste PGN text
- Manual move entry (optional post-MVP)

### 4.2 Engine Analysis
- Integrate chess engine (default: Stockfish)
- Multi-depth analysis:
  - Shallow (quick classification)
  - Deep (brilliant validation, final accuracy)
- Per-move evaluation storage

### 4.3 Move Classification

Each move classified as:
- Brilliant
- Best
- Excellent
- Good
- Inaccuracy
- Mistake
- Blunder

Based on:
- Evaluation loss vs engine best move
- Material change
- Depth comparison

### 4.4 Accuracy Calculation

- Per-move accuracy score (0–100)
- Phase-weighted accuracy (opening/middlegame/endgame)
- Final game accuracy per player

### 4.5 Game Review UI

- Chessboard with move navigation
- Color-coded move labels
- Evaluation bar
- Best-move suggestion toggle

### 4.6 Summary Screen

- Final accuracy % (White / Black)
- Move breakdown counts
- Key mistakes & blunders
- Best/brilliant move highlights

---

## 5. Advanced Features (Post-MVP)

### 5.1 Brilliant Move Detection
- Sacrifice detection
- Shallow vs deep engine disagreement
- Forced continuation validation

### 5.2 Critical Moments
- Automatically detect turning points
- Highlight moves where eval swings > X cp

### 5.3 Explanations (AI-assisted)
- "Why this was a mistake"
- "Idea behind best move"
- Human-readable summaries

### 5.4 Player Insights
- Opening accuracy
- Endgame accuracy
- Common mistake patterns

---

## 6. Accuracy & Move Scoring Logic (Summary)

### Move Accuracy Formula
```
move_accuracy = max(0, 100 * (1 - eval_loss / 100))
```

### Final Accuracy
```
final_accuracy = sum(weighted_move_accuracy) / sum(weights)
```

### Phase Weights
- Opening: 0.7
- Middlegame: 1.0
- Endgame: 1.2

---

## 7. Non-Functional Requirements

### Performance
- Game analysis < 10 seconds (standard depth)
- Progressive results display

### Scalability
- Async engine jobs
- Batch analysis support
- Horizontal scaling for engine workers

### Reliability
- Deterministic results per engine version
- Graceful failure for engine timeouts

---

## 8. Tech Stack (Suggested)

### Frontend
- React / Next.js
- Chessboard.js or equivalent
- Tailwind CSS

### Backend
- Python (FastAPI)
- Stockfish engine
- Async task queue (Celery / Temporal / SQS)

### Storage
- PostgreSQL (game + move data)
- Redis (analysis cache)

---

## 9. Data Model (High Level)

### Game
- id
- pgn
- white_player
- black_player
- result
- analysis_status

### Move
- game_id
- move_number
- fen_before
- fen_after
- eval_best
- eval_played
- eval_loss
- classification
- accuracy

---

## 10. UX & Design Principles

- Educational over judgmental
- Hide raw centipawn loss by default
- Focus on improvement, not punishment
- Mobile-friendly board interaction

---

## 11. Risks & Mitigations

| Risk | Mitigation |
|----|----|
| Engine cost | Depth limits + caching |
| Misleading brilliants | Multi-depth validation |
| Slow analysis | Progressive rendering |

---

## 12. Future Roadmap

- Multiplayer comparison
- Coach mode
- Opening repertoire analysis
- Cloud-synced user profiles
- Elo prediction based on accuracy

---

## 13. Out of Scope (v1)

- Live game analysis
- Cheating detection
- Opening database explorer

---

## 14. Open Questions

- Default engine depth?
- Max PGN size?
- Accuracy formula tuning per Elo?

---

## 15. Appendix

- Engine normalization rules
- Mate score handling
- Evaluation clamping strategy

---

**End of PRD**

