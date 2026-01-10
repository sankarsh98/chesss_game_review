# ChessLens - Chess Analysis App

A chess.com-inspired game analysis application that fetches games from Chess.com/Lichess and analyzes them using Stockfish running locally in your browser.

## Features

- 🎯 **Auto-fetch games** from Chess.com or Lichess by username
- ♟️ **Interactive chess board** with move navigation
- 🧠 **Local Stockfish analysis** - uses your device's CPU (via WebAssembly)
- 📊 **Move classification** - Best, Good, Inaccuracy, Mistake, Blunder
- 📈 **Evaluation graph** showing advantage over time
- 🎨 **Dark/Light theme** support
- 📱 **Mobile-friendly** responsive design

## Quick Start

### Option 1: Using Python (recommended)
```bash
cd chess_analysis_app
python -m http.server 8080
```
Then open: http://localhost:8080

### Option 2: Using Node.js/npx
```bash
cd chess_analysis_app
npx serve
```

### Option 3: Double-click (Windows)
Simply double-click `start-server.bat`

## How to Use

1. **Open the app** at http://localhost:8080
2. **Enter a username** (Chess.com or Lichess)
3. **Click "Fetch Games"** to load recent games
4. **Select a game** from the list
5. **Click "Analyze Game"** to run Stockfish analysis
6. **Navigate moves** using arrow keys or buttons

## Why a Local Server?

Modern browsers block JavaScript files loaded from `file://` URLs for security reasons. A simple local server (like Python's http.server or npx serve) solves this while keeping everything running locally on your computer.

## Tech Stack

- Vanilla JavaScript (no framework)
- Chess.js for move validation
- Stockfish WASM for analysis
- CSS custom properties for theming

## File Structure

```
chess_analysis_app/
├── index.html          # Main HTML
├── index.css           # Styles
├── src/
│   ├── app.js          # Main application logic
│   ├── main.js         # ES module version
│   ├── api/
│   │   ├── chesscom.js # Chess.com API
│   │   └── lichess.js  # Lichess API
│   ├── components/
│   │   ├── ChessBoard.js
│   │   ├── EvalGraph.js
│   │   └── MoveList.js
│   └── engine/
│       ├── AnalysisEngine.js
│       └── stockfish-worker.js
├── start-server.bat    # Windows launcher
└── README.md
```
