/**
 * Chess Analysis App - Main Entry Point
 * Integrates all components and manages application state
 */

import { ChessBoard } from './components/ChessBoard.js';
import { EvalGraph } from './components/EvalGraph.js';
import { MoveList } from './components/MoveList.js';
import { AnalysisEngine, calculateAccuracy, countClassifications } from './engine/AnalysisEngine.js';
import { fetchRecentGames as fetchChessComGames } from './api/chesscom.js';
import { fetchUserGames as fetchLichessGames } from './api/lichess.js';

// Application State
const state = {
    chess: null, // chess.js instance
    board: null,
    evalGraph: null,
    moveList: null,
    engine: null,

    currentGame: null,
    games: [],
    analyses: [],
    currentMoveIndex: -1,
    moveHistory: [],

    platform: 'chesscom',
    isAnalyzing: false,
    engineReady: false,
};

/**
 * Initialize the application
 */
async function init() {
    console.log('Initializing Chess Analysis App...');

    // Initialize chess.js
    state.chess = new Chess();

    // Initialize components
    state.board = new ChessBoard('chessBoard');
    state.evalGraph = new EvalGraph('evalGraphSvg');
    state.moveList = new MoveList('moveList');

    // Set up event handlers
    setupEventHandlers();

    // Set initial position
    state.board.setPosition(state.chess.fen());

    // Initialize engine in background
    initEngine();

    // Load theme preference
    loadTheme();

    console.log('App initialized successfully');
}

/**
 * Initialize Stockfish engine
 */
async function initEngine() {
    try {
        showLoading('Loading Stockfish Engine...');

        state.engine = new AnalysisEngine();
        await state.engine.init();

        state.engineReady = true;
        hideLoading();
        console.log('Stockfish engine ready');
    } catch (error) {
        console.error('Failed to initialize engine:', error);
        hideLoading();
        showError('Failed to load chess engine. Analysis will be unavailable.');
    }
}

/**
 * Set up all event handlers
 */
function setupEventHandlers() {
    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Platform tabs
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.addEventListener('click', () => selectPlatform(tab.dataset.platform));
    });

    // Fetch games button
    document.getElementById('fetchGamesBtn').addEventListener('click', fetchGames);

    // Username input - Enter key
    document.getElementById('usernameInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') fetchGames();
    });

    // Filters
    document.getElementById('timeControlFilter').addEventListener('change', filterGames);
    document.getElementById('resultFilter').addEventListener('change', filterGames);

    // Move navigation
    document.getElementById('btnFirst').addEventListener('click', () => goToMove(-1));
    document.getElementById('btnPrev').addEventListener('click', prevMove);
    document.getElementById('btnNext').addEventListener('click', nextMove);
    document.getElementById('btnLast').addEventListener('click', () => goToMove(state.moveHistory.length - 1));
    document.getElementById('btnFlip').addEventListener('click', () => state.board.flip());

    // Autoplay button
    let autoplayInterval = null;
    document.getElementById('btnAutoplay').addEventListener('click', () => {
        const btn = document.getElementById('btnAutoplay');
        if (autoplayInterval) {
            clearInterval(autoplayInterval);
            autoplayInterval = null;
            btn.textContent = '▶';
        } else {
            btn.textContent = '⏸';
            autoplayInterval = setInterval(() => {
                if (state.currentMoveIndex >= state.moveHistory.length - 1) {
                    clearInterval(autoplayInterval);
                    autoplayInterval = null;
                    btn.textContent = '▶';
                } else {
                    nextMove();
                }
            }, 1000);
        }
    });

    // Keyboard navigation
    document.addEventListener('keydown', handleKeyboard);

    // Depth slider
    const depthSlider = document.getElementById('depthSlider');
    const depthValue = document.getElementById('depthValue');
    depthSlider.addEventListener('input', () => {
        depthValue.textContent = depthSlider.value;
    });

    // Analyze button
    document.getElementById('analyzeBtn').addEventListener('click', analyzeGame);

    // Move list click
    state.moveList.onMoveClick = (index) => goToMove(index);

    // Eval graph click
    state.evalGraph.onClick = (index) => goToMove(index - 1); // -1 because evaluations include starting position
}

/**
 * Handle keyboard navigation
 */
function handleKeyboard(e) {
    if (e.target.tagName === 'INPUT') return;

    switch (e.key) {
        case 'ArrowLeft':
            prevMove();
            break;
        case 'ArrowRight':
            nextMove();
            break;
        case 'ArrowUp':
            goToMove(-1);
            break;
        case 'ArrowDown':
            goToMove(state.moveHistory.length - 1);
            break;
    }
}

/**
 * Select platform (Chess.com or Lichess)
 */
function selectPlatform(platform) {
    state.platform = platform;
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.platform === platform);
    });
}

/**
 * Fetch games from selected platform
 */
async function fetchGames() {
    const username = document.getElementById('usernameInput').value.trim();
    if (!username) {
        showError('Please enter a username');
        return;
    }

    const fetchBtn = document.getElementById('fetchGamesBtn');
    const fetchText = fetchBtn.querySelector('.fetch-text');
    const fetchLoader = fetchBtn.querySelector('.fetch-loader');

    fetchBtn.disabled = true;
    fetchText.textContent = 'Fetching...';
    fetchLoader.classList.remove('hidden');

    try {
        let games;

        if (state.platform === 'chesscom') {
            games = await fetchChessComGames(username, 50, (msg) => {
                fetchText.textContent = msg;
            });
        } else {
            games = await fetchLichessGames(username, {
                max: 50,
                onProgress: (msg) => {
                    fetchText.textContent = msg;
                },
            });
        }

        state.games = games;
        displayGames(games);

        // Show games list
        document.getElementById('gamesListContainer').classList.remove('hidden');

    } catch (error) {
        console.error('Failed to fetch games:', error);
        showError(error.message || 'Failed to fetch games');
    } finally {
        fetchBtn.disabled = false;
        fetchText.textContent = 'Fetch Games';
        fetchLoader.classList.add('hidden');
    }
}

/**
 * Display games in the list
 */
function displayGames(games) {
    const container = document.getElementById('gamesList');
    container.innerHTML = '';

    if (games.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No games found</p>';
        return;
    }

    games.forEach((game, index) => {
        const opponent = game.playerColor === 'white' ? game.black : game.white;

        const item = document.createElement('div');
        item.className = 'game-item';
        item.dataset.index = index;

        item.innerHTML = `
            <div class="game-result ${game.result}">${game.result === 'win' ? 'W' : game.result === 'loss' ? 'L' : 'D'}</div>
            <div class="game-info">
                <span class="game-opponent">${opponent.username} (${opponent.rating || '?'})</span>
                <span class="game-meta">${game.opening || 'Unknown Opening'} • ${formatDate(game.date)}</span>
            </div>
            <span class="game-time-control">${game.timeControl?.time || game.timeControl?.display || '?'}</span>
        `;

        item.addEventListener('click', () => selectGame(index));
        container.appendChild(item);
    });
}

/**
 * Filter displayed games
 */
function filterGames() {
    const timeControl = document.getElementById('timeControlFilter').value;
    const result = document.getElementById('resultFilter').value;

    const filtered = state.games.filter(game => {
        if (timeControl !== 'all' && game.timeControl?.category !== timeControl) return false;
        if (result !== 'all' && game.result !== result) return false;
        return true;
    });

    displayGames(filtered);
}

/**
 * Select a game to analyze
 */
function selectGame(index) {
    const game = state.games[index];
    if (!game) return;

    state.currentGame = game;

    // Highlight selected game
    document.querySelectorAll('.game-item').forEach((item, i) => {
        item.classList.toggle('selected', parseInt(item.dataset.index) === index);
    });

    // Load game into chess.js
    state.chess.reset();

    // Parse PGN
    const loaded = state.chess.load_pgn(game.pgn);
    if (!loaded) {
        console.error('Failed to load PGN');
        showError('Failed to load game');
        return;
    }

    // Get move history
    state.moveHistory = state.chess.history({ verbose: true });

    // Reset to start position
    state.chess.reset();
    state.currentMoveIndex = -1;

    // Update UI
    state.board.setOrientation(game.playerColor);
    state.board.setPosition(state.chess.fen());
    state.board.setLastMove(null, null);

    // Update game header
    document.getElementById('whiteName').textContent = game.white.username;
    document.getElementById('whiteRating').textContent = game.white.rating ? `(${game.white.rating})` : '';
    document.getElementById('blackName').textContent = game.black.username;
    document.getElementById('blackRating').textContent = game.black.rating ? `(${game.black.rating})` : '';

    // Set up move list
    state.moveList.setMoves(state.moveHistory);
    state.moveList.setCurrentMove(-1);

    // Clear previous analysis
    state.analyses = [];
    state.evalGraph.clear();
    document.getElementById('gameStats').classList.add('hidden');

    // Show analysis section
    document.getElementById('gameBrowser').classList.add('hidden');
    document.getElementById('analysisSection').classList.remove('hidden');

    // Reset eval display
    updateEvalBar(0);
}

/**
 * Analyze the current game
 */
async function analyzeGame() {
    if (!state.currentGame || !state.engineReady) {
        showError('Please select a game and wait for engine to load');
        return;
    }

    if (state.isAnalyzing) {
        state.engine.stop();
        state.isAnalyzing = false;
        document.getElementById('analyzeBtn').innerHTML = '<span class="analyze-icon">⚡</span> Analyze Game';
        return;
    }

    state.isAnalyzing = true;
    document.getElementById('analyzeBtn').innerHTML = '<span class="analyze-icon">⏹</span> Stop Analysis';
    document.getElementById('analysisProgress').classList.remove('hidden');

    const depth = parseInt(document.getElementById('depthSlider').value);
    const totalMoves = state.moveHistory.length + 1; // +1 for starting position

    // Reset analysis
    state.analyses = [];
    state.evalGraph.clear();

    // Reset chess instance
    state.chess.reset();
    state.chess.load_pgn(state.currentGame.pgn);
    const history = state.chess.history({ verbose: true });
    state.chess.reset();

    try {
        // Analyze starting position
        const startAnalysis = await state.engine.analyzePosition(state.chess.fen(), depth);
        state.analyses.push({
            fen: state.chess.fen(),
            moveIndex: -1,
            ...startAnalysis,
        });

        updateProgress(0, totalMoves);
        updateEvalGraph();
        updateEngineLines(startAnalysis);

        // Analyze each position after a move
        for (let i = 0; i < history.length; i++) {
            if (!state.isAnalyzing) break;

            const move = history[i];
            state.chess.move(move);

            const fen = state.chess.fen();
            const analysis = await state.engine.analyzePosition(fen, depth);

            // Calculate move classification
            const prevEval = state.analyses[state.analyses.length - 1].lines[0]?.score || 0;
            const currEval = analysis.lines[0]?.score || 0;

            const isWhiteMove = i % 2 === 0;
            const evalChange = isWhiteMove ?
                (currEval - (-prevEval)) :
                ((-currEval) - prevEval);

            const classification = classifyMove(evalChange, prevEval, currEval, isWhiteMove, analysis);

            const moveAnalysis = {
                fen,
                moveIndex: i,
                move: move,
                classification,
                evalChange,
                ...analysis,
            };

            state.analyses.push(moveAnalysis);
            state.moveList.updateMoveAnalysis(i, moveAnalysis);

            updateProgress(i + 1, totalMoves);
            updateEvalGraph();
        }

        // Analysis complete
        if (state.isAnalyzing) {
            showGameStats();
        }

    } catch (error) {
        console.error('Analysis error:', error);
        showError('Analysis failed: ' + error.message);
    } finally {
        state.isAnalyzing = false;
        document.getElementById('analyzeBtn').innerHTML = '<span class="analyze-icon">⚡</span> Analyze Game';
        document.getElementById('analysisProgress').classList.add('hidden');
    }
}

/**
 * Classify a move based on evaluation change
 */
function classifyMove(evalChange, prevEval, currEval, isWhiteMove, analysis) {
    const absChange = Math.abs(evalChange);

    // Check for mate
    if (analysis.lines[0]?.mate !== null && analysis.lines[0]?.mate !== undefined) {
        const mateIn = analysis.lines[0].mate;
        if ((isWhiteMove && mateIn > 0) || (!isWhiteMove && mateIn < 0)) {
            return { type: 'brilliant', symbol: '!!', label: 'Brilliant' };
        }
    }

    // Classify based on centipawn loss
    if (evalChange >= 0) {
        return { type: 'best', symbol: '✓', label: 'Best' };
    } else if (absChange < 25) {
        return { type: 'good', symbol: '', label: 'Good' };
    } else if (absChange < 50) {
        return { type: 'good', symbol: '', label: 'Good' };
    } else if (absChange < 100) {
        return { type: 'inaccuracy', symbol: '?!', label: 'Inaccuracy' };
    } else if (absChange < 200) {
        return { type: 'mistake', symbol: '?', label: 'Mistake' };
    } else {
        return { type: 'blunder', symbol: '??', label: 'Blunder' };
    }
}

/**
 * Update analysis progress bar
 */
function updateProgress(current, total) {
    const percent = Math.round((current / total) * 100);
    document.getElementById('progressFill').style.width = percent + '%';
    document.getElementById('progressText').textContent = `Analyzing move ${current} of ${total}...`;
}

/**
 * Update eval graph with current analyses
 */
function updateEvalGraph() {
    const evals = state.analyses.map(a => ({
        score: a.lines?.[0]?.score || 0,
        mate: a.lines?.[0]?.mate,
    }));

    state.evalGraph.setEvaluations(evals);
    state.evalGraph.setCurrentMove(state.currentMoveIndex + 1); // +1 for starting position
}

/**
 * Update engine lines display
 */
function updateEngineLines(analysis) {
    for (let i = 0; i < 3; i++) {
        const lineEl = document.getElementById(`engineLine${i + 1}`);
        const line = analysis.lines?.[i];

        if (line) {
            const evalSpan = lineEl.querySelector('.line-eval');
            const movesSpan = lineEl.querySelector('.line-moves');

            if (line.mate !== null && line.mate !== undefined) {
                evalSpan.textContent = `M${Math.abs(line.mate)}`;
                evalSpan.style.color = line.mate > 0 ? 'var(--accent-success)' : 'var(--accent-danger)';
            } else {
                const score = line.score || 0;
                evalSpan.textContent = (score >= 0 ? '+' : '') + score.toFixed(1);
                evalSpan.style.color = score > 0.5 ? 'var(--text-primary)' : score < -0.5 ? 'var(--text-primary)' : 'var(--text-secondary)';
            }

            // Convert UCI moves to SAN for display
            movesSpan.textContent = line.pv || '';
        } else {
            lineEl.querySelector('.line-eval').textContent = '';
            lineEl.querySelector('.line-moves').textContent = '';
        }
    }
}

/**
 * Show game statistics after analysis
 */
function showGameStats() {
    const statsEl = document.getElementById('gameStats');

    // Calculate accuracy
    const whiteAccuracy = calculateAccuracy(state.analyses, 'white');
    const blackAccuracy = calculateAccuracy(state.analyses, 'black');

    // Update accuracy circles
    document.getElementById('whiteAccuracyValue').textContent = whiteAccuracy + '%';
    document.getElementById('blackAccuracyValue').textContent = blackAccuracy + '%';
    document.getElementById('whiteAccuracyPath').setAttribute('stroke-dasharray', `${whiteAccuracy}, 100`);
    document.getElementById('blackAccuracyPath').setAttribute('stroke-dasharray', `${blackAccuracy}, 100`);

    // Count classifications
    const whiteCounts = countClassifications(state.analyses, 'white');
    const blackCounts = countClassifications(state.analyses, 'black');

    // Build breakdown
    const breakdownEl = document.getElementById('moveBreakdown');
    breakdownEl.innerHTML = '';

    const classifications = [
        { type: 'brilliant', label: 'Brilliant', symbol: '!!' },
        { type: 'great', label: 'Great', symbol: '!' },
        { type: 'best', label: 'Best', symbol: '✓' },
        { type: 'good', label: 'Good', symbol: '' },
        { type: 'inaccuracy', label: 'Inaccuracy', symbol: '?!' },
        { type: 'mistake', label: 'Mistake', symbol: '?' },
        { type: 'blunder', label: 'Blunder', symbol: '??' },
    ];

    for (const cls of classifications) {
        const whiteCount = whiteCounts[cls.type] || 0;
        const blackCount = blackCounts[cls.type] || 0;

        if (whiteCount > 0 || blackCount > 0) {
            const item = document.createElement('div');
            item.className = 'breakdown-item';
            item.innerHTML = `
                <span class="breakdown-icon ${cls.type}">${cls.symbol}</span>
                <span>${cls.label}</span>
                <span style="margin-left: auto; color: var(--text-secondary)">
                    ${whiteCount} / ${blackCount}
                </span>
            `;
            breakdownEl.appendChild(item);
        }
    }

    statsEl.classList.remove('hidden');
}

/**
 * Calculate accuracy for a color
 */
function calculateAccuracy(analyses, color) {
    const colorMoves = analyses.filter((a, i) => {
        if (a.moveIndex === undefined || a.moveIndex < 0) return false;
        return color === 'white' ? a.moveIndex % 2 === 0 : a.moveIndex % 2 === 1;
    });

    if (colorMoves.length === 0) return 0;

    const weights = {
        brilliant: 100,
        great: 95,
        best: 100,
        good: 85,
        book: 90,
        inaccuracy: 60,
        mistake: 30,
        blunder: 0,
    };

    const total = colorMoves.reduce((sum, move) => {
        const type = move.classification?.type || 'good';
        return sum + (weights[type] ?? 70);
    }, 0);

    return Math.round(total / colorMoves.length);
}

/**
 * Count move classifications for a color
 */
function countClassifications(analyses, color) {
    const counts = {};

    analyses.forEach(a => {
        if (a.moveIndex === undefined || a.moveIndex < 0) return;
        const isCorrectColor = color === 'white' ? a.moveIndex % 2 === 0 : a.moveIndex % 2 === 1;
        if (!isCorrectColor) return;

        const type = a.classification?.type || 'good';
        counts[type] = (counts[type] || 0) + 1;
    });

    return counts;
}

/**
 * Navigation functions
 */
function goToMove(index) {
    if (index < -1) index = -1;
    if (index >= state.moveHistory.length) index = state.moveHistory.length - 1;

    // Reset to start
    state.chess.reset();
    state.chess.load_pgn(state.currentGame.pgn);
    const fullHistory = state.chess.history({ verbose: true });
    state.chess.reset();

    // Replay moves up to index
    for (let i = 0; i <= index; i++) {
        state.chess.move(fullHistory[i]);
    }

    state.currentMoveIndex = index;

    // Update board
    state.board.setPosition(state.chess.fen());

    // Update last move highlight
    if (index >= 0) {
        const move = fullHistory[index];
        state.board.setLastMove(move.from, move.to);

        // Show best move arrow if analysis exists
        const analysis = state.analyses[index + 1];
        if (analysis && analysis.bestMove) {
            const from = analysis.bestMove.substring(0, 2);
            const to = analysis.bestMove.substring(2, 4);
            state.board.setArrows([{ from, to, color: 'rgba(0, 150, 0, 0.7)' }]);
        } else {
            state.board.setArrows([]);
        }
    } else {
        state.board.setLastMove(null, null);
        state.board.setArrows([]);
    }

    // Update move list
    state.moveList.setCurrentMove(index);

    // Update eval graph
    state.evalGraph.setCurrentMove(index + 1);

    // Update eval bar
    const analysis = state.analyses[index + 1];
    if (analysis && analysis.lines?.[0]) {
        const score = analysis.lines[0].score || 0;
        const mate = analysis.lines[0].mate;
        updateEvalBar(mate !== null && mate !== undefined ? (mate > 0 ? 10 : -10) : score);
        updateEngineLines(analysis);
    }
}

function prevMove() {
    if (state.currentMoveIndex > -1) {
        goToMove(state.currentMoveIndex - 1);
    }
}

function nextMove() {
    if (state.currentMoveIndex < state.moveHistory.length - 1) {
        goToMove(state.currentMoveIndex + 1);
    }
}

/**
 * Update evaluation bar
 */
function updateEvalBar(score) {
    // Clamp score to [-10, 10] for display
    const clampedScore = Math.max(-10, Math.min(10, score));

    // Convert to percentage (score of 0 = 50%, score of 10 = 100%, score of -10 = 0%)
    const whitePercent = ((clampedScore + 10) / 20) * 100;

    document.getElementById('evalBarWhite').style.width = whitePercent + '%';

    // Update eval value text
    const evalValueEl = document.getElementById('evalValue');
    if (Math.abs(score) > 9) {
        evalValueEl.textContent = score > 0 ? 'M' : '-M';
    } else {
        evalValueEl.textContent = (score >= 0 ? '+' : '') + score.toFixed(1);
    }
}

/**
 * Theme functions
 */
function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
    document.getElementById('themeToggle').querySelector('.theme-icon').textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'light' : 'dark');
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.getElementById('themeToggle').querySelector('.theme-icon').textContent = savedTheme === 'light' ? '☀️' : '🌙';
}

/**
 * Utility functions
 */
function showLoading(text) {
    document.getElementById('loadingText').textContent = text;
    document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.add('hidden');
}

function showError(message) {
    alert(message); // Simple error display - could be improved with toast notifications
}

function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
