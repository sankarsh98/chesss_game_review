/**
 * Chess Analysis App - Bundled Version
 * All-in-one JavaScript file for file:// compatibility
 */

// ============================================
// PIECE IMAGES AND CONSTANTS
// ============================================

const PIECE_IMAGES = {
    'K': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wk.png',
    'Q': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wq.png',
    'R': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wr.png',
    'B': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wb.png',
    'N': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wn.png',
    'P': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wp.png',
    'k': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bk.png',
    'q': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bq.png',
    'r': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/br.png',
    'b': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bb.png',
    'n': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bn.png',
    'p': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bp.png',
};

// ============================================
// CHESS BOARD COMPONENT
// ============================================

class ChessBoard {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.flipped = false;
        this.position = null;
        this.lastMove = null;
        this.init();
    }

    init() {
        this.render();
    }

    render() {
        this.container.innerHTML = '';
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
        const displayFiles = this.flipped ? [...files].reverse() : files;
        const displayRanks = this.flipped ? [...ranks].reverse() : ranks;

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const file = displayFiles[col];
                const rank = displayRanks[row];
                const square = file + rank;
                const isLight = (row + col) % 2 === 0;

                const squareEl = document.createElement('div');
                squareEl.className = `square ${isLight ? 'light' : 'dark'}`;
                squareEl.dataset.square = square;

                if (col === 7) {
                    const rankLabel = document.createElement('span');
                    rankLabel.className = 'square-label rank';
                    rankLabel.textContent = rank;
                    squareEl.appendChild(rankLabel);
                }

                if (row === 7) {
                    const fileLabel = document.createElement('span');
                    fileLabel.className = 'square-label file';
                    fileLabel.textContent = file;
                    squareEl.appendChild(fileLabel);
                }

                if (this.lastMove && (square === this.lastMove.from || square === this.lastMove.to)) {
                    squareEl.classList.add('last-move');
                }

                this.container.appendChild(squareEl);
            }
        }

        if (this.position) this.renderPieces();
    }

    renderPieces() {
        if (!this.position) return;
        const board = this.parseFen(this.position);

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (!piece) continue;

                const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
                const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
                const square = files[col] + ranks[row];

                const squareEl = this.container.querySelector(`[data-square="${square}"]`);
                if (!squareEl) continue;

                const pieceEl = document.createElement('div');
                pieceEl.className = 'piece';

                if (PIECE_IMAGES[piece]) {
                    const img = document.createElement('img');
                    img.src = PIECE_IMAGES[piece];
                    img.alt = piece;
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'contain';
                    img.draggable = false;
                    pieceEl.appendChild(img);
                }

                squareEl.appendChild(pieceEl);
            }
        }
    }

    parseFen(fen) {
        const position = fen.split(' ')[0];
        const rows = position.split('/');
        const board = [];

        for (const row of rows) {
            const boardRow = [];
            for (const char of row) {
                if (/\d/.test(char)) {
                    for (let i = 0; i < parseInt(char); i++) boardRow.push(null);
                } else {
                    boardRow.push(char);
                }
            }
            board.push(boardRow);
        }
        return board;
    }

    setPosition(fen) {
        this.position = fen;
        this.render();
    }

    setLastMove(from, to) {
        this.lastMove = from && to ? { from, to } : null;
        this.render();
    }

    flip() {
        this.flipped = !this.flipped;
        this.render();
    }

    setOrientation(color) {
        this.flipped = color === 'black';
        this.render();
    }
}

// ============================================
// EVAL GRAPH COMPONENT
// ============================================

class EvalGraph {
    constructor(svgId) {
        this.svg = document.getElementById(svgId);
        this.evaluations = [];
        this.currentMove = 0;
        this.onClick = null;
        this.width = 400;
        this.height = 100;

        if (this.svg) {
            this.svg.addEventListener('click', (e) => this.handleClick(e));
        }
    }

    setEvaluations(evals) {
        this.evaluations = evals.map(e => {
            if (e.mate !== null && e.mate !== undefined) return e.mate > 0 ? 10 : -10;
            return Math.max(-10, Math.min(10, e.score || 0));
        });
        this.render();
    }

    setCurrentMove(index) {
        this.currentMove = index;
        this.render();
    }

    clear() {
        this.evaluations = [];
        this.currentMove = 0;
        this.render();
    }

    render() {
        if (!this.svg) return;
        this.svg.innerHTML = '';

        const midY = 50;

        // Center line
        const centerLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        centerLine.setAttribute('x1', '0');
        centerLine.setAttribute('y1', midY);
        centerLine.setAttribute('x2', this.width);
        centerLine.setAttribute('y2', midY);
        centerLine.setAttribute('stroke', 'rgba(128, 128, 128, 0.5)');
        centerLine.setAttribute('stroke-width', '1');
        centerLine.setAttribute('stroke-dasharray', '4,4');
        this.svg.appendChild(centerLine);

        if (this.evaluations.length < 2) return;

        const stepX = this.width / Math.max(this.evaluations.length - 1, 1);
        const points = this.evaluations.map((score, i) => ({
            x: i * stepX,
            y: midY - (score / 10) * 45
        }));

        // Line path
        const linePath = `M${points[0].x},${points[0].y} ` + points.slice(1).map(p => `L${p.x},${p.y}`).join(' ');
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.setAttribute('d', linePath);
        line.setAttribute('fill', 'none');
        line.setAttribute('stroke', '#58a6ff');
        line.setAttribute('stroke-width', '2');
        this.svg.appendChild(line);

        // Current position marker
        if (this.currentMove >= 0 && this.currentMove < points.length) {
            const current = points[this.currentMove];
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', current.x);
            circle.setAttribute('cy', current.y);
            circle.setAttribute('r', '5');
            circle.setAttribute('fill', '#58a6ff');
            circle.setAttribute('stroke', 'white');
            circle.setAttribute('stroke-width', '2');
            this.svg.appendChild(circle);
        }
    }

    handleClick(e) {
        if (!this.onClick || this.evaluations.length === 0) return;
        const rect = this.svg.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const scaleX = this.width / rect.width;
        const stepX = this.width / Math.max(this.evaluations.length - 1, 1);
        const moveIndex = Math.round((x * scaleX) / stepX);
        this.onClick(Math.max(0, Math.min(this.evaluations.length - 1, moveIndex)));
    }
}

// ============================================
// MOVE LIST COMPONENT
// ============================================

class MoveList {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.moves = [];
        this.analyses = [];
        this.currentMove = -1;
        this.onMoveClick = null;
    }

    setMoves(history) {
        this.moves = history;
        this.render();
    }

    setAnalyses(analyses) {
        this.analyses = analyses;
        this.render();
    }

    updateMoveAnalysis(moveIndex, analysis) {
        this.analyses[moveIndex] = analysis;
        this.render();
    }

    setCurrentMove(index) {
        this.currentMove = index;
        this.updateCurrentHighlight();
    }

    updateCurrentHighlight() {
        const moveEls = this.container.querySelectorAll('.move');
        moveEls.forEach(el => {
            el.classList.toggle('current', parseInt(el.dataset.moveIndex) === this.currentMove);
        });
    }

    render() {
        if (!this.container) return;
        this.container.innerHTML = '';

        for (let i = 0; i < this.moves.length; i += 2) {
            const moveNum = document.createElement('div');
            moveNum.className = 'move-number';
            moveNum.textContent = Math.floor(i / 2) + 1 + '.';
            this.container.appendChild(moveNum);

            this.container.appendChild(this.createMoveElement(i));

            if (i + 1 < this.moves.length) {
                this.container.appendChild(this.createMoveElement(i + 1));
            } else {
                const placeholder = document.createElement('div');
                placeholder.className = 'move';
                this.container.appendChild(placeholder);
            }
        }
    }

    createMoveElement(index) {
        const move = this.moves[index];
        const analysis = this.analyses[index + 1];

        const moveEl = document.createElement('div');
        moveEl.className = 'move';
        moveEl.dataset.moveIndex = index;

        if (index === this.currentMove) moveEl.classList.add('current');

        if (analysis && analysis.classification) {
            const badge = document.createElement('span');
            badge.className = `move-classification ${analysis.classification.type}`;
            badge.textContent = analysis.classification.symbol || '';
            badge.title = analysis.classification.label;
            moveEl.appendChild(badge);
        }

        const san = document.createElement('span');
        san.className = 'move-san';
        san.textContent = move.san;
        moveEl.appendChild(san);

        moveEl.addEventListener('click', () => {
            if (this.onMoveClick) this.onMoveClick(index);
        });

        return moveEl;
    }

    clear() {
        this.moves = [];
        this.analyses = [];
        this.currentMove = -1;
        if (this.container) this.container.innerHTML = '';
    }
}

// ============================================
// API FUNCTIONS
// ============================================

async function fetchChessComGames(username, limit = 50, onProgress = null) {
    const response = await fetch(`https://api.chess.com/pub/player/${username.toLowerCase()}/games/archives`);
    if (!response.ok) {
        if (response.status === 404) throw new Error(`Player "${username}" not found on Chess.com`);
        throw new Error(`Failed to fetch archives: ${response.status}`);
    }

    const data = await response.json();
    const archives = (data.archives || []).slice().reverse();
    const games = [];

    for (let i = 0; i < archives.length && games.length < limit; i++) {
        if (onProgress) onProgress(`Fetching games... (${games.length}/${limit})`);

        try {
            const monthResponse = await fetch(archives[i]);
            const monthData = await monthResponse.json();
            const monthlyGames = monthData.games || [];

            for (let j = monthlyGames.length - 1; j >= 0 && games.length < limit; j--) {
                games.push(normalizeChessComGame(monthlyGames[j], username));
            }
        } catch (error) {
            console.warn(`Failed to fetch archive:`, error);
        }
    }

    return games;
}

function normalizeChessComGame(game, username) {
    const isWhite = game.white.username.toLowerCase() === username.toLowerCase();
    const player = isWhite ? game.white : game.black;
    const opponent = isWhite ? game.black : game.white;

    let result;
    if (player.result === 'win') result = 'win';
    else if (opponent.result === 'win') result = 'loss';
    else result = 'draw';

    const tc = game.time_control || '';
    let timeControl = { category: 'unknown', display: '?', time: '' };

    if (!tc.includes('/')) {
        const parts = tc.split('+');
        const baseTime = parseInt(parts[0]) || 0;
        const increment = parts[1] ? parseInt(parts[1]) : 0;
        const estimatedTime = baseTime + (40 * increment);

        if (estimatedTime < 180) timeControl = { category: 'bullet', display: 'Bullet' };
        else if (estimatedTime < 600) timeControl = { category: 'blitz', display: 'Blitz' };
        else if (estimatedTime < 1800) timeControl = { category: 'rapid', display: 'Rapid' };
        else timeControl = { category: 'classical', display: 'Classical' };

        const minutes = Math.floor(baseTime / 60);
        timeControl.time = increment > 0 ? `${minutes}+${increment}` : `${minutes} min`;
    } else {
        timeControl = { category: 'daily', display: 'Daily', time: 'Daily' };
    }

    return {
        id: game.uuid || game.url,
        source: 'chesscom',
        pgn: game.pgn,
        white: { username: game.white.username, rating: game.white.rating },
        black: { username: game.black.username, rating: game.black.rating },
        playerColor: isWhite ? 'white' : 'black',
        result: result,
        timeControl: timeControl,
        date: new Date(game.end_time * 1000),
        opening: extractOpeningFromPgn(game.pgn),
    };
}

async function fetchLichessGames(username, options = {}) {
    const { max = 50, onProgress = null } = options;

    const params = new URLSearchParams({
        max: max.toString(),
        pgnInJson: 'true',
        opening: 'true',
    });

    const response = await fetch(`https://lichess.org/api/games/user/${username}?${params}`, {
        headers: { 'Accept': 'application/x-ndjson' },
    });

    if (!response.ok) {
        if (response.status === 404) throw new Error(`Player "${username}" not found on Lichess`);
        throw new Error(`Failed to fetch games: ${response.status}`);
    }

    const games = [];
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
            if (line.trim()) {
                try {
                    const game = JSON.parse(line);
                    games.push(normalizeLichessGame(game, username));
                    if (onProgress) onProgress(`Fetching games... (${games.length}/${max})`);
                } catch (e) { /* skip */ }
            }
        }
    }

    if (buffer.trim()) {
        try {
            games.push(normalizeLichessGame(JSON.parse(buffer), username));
        } catch (e) { /* skip */ }
    }

    return games;
}

function normalizeLichessGame(game, username) {
    const isWhite = (game.players.white.user?.name || '').toLowerCase() === username.toLowerCase();

    let result;
    if (game.winner === undefined) result = 'draw';
    else if ((game.winner === 'white' && isWhite) || (game.winner === 'black' && !isWhite)) result = 'win';
    else result = 'loss';

    const speedMap = {
        bullet: { category: 'bullet', display: 'Bullet' },
        blitz: { category: 'blitz', display: 'Blitz' },
        rapid: { category: 'rapid', display: 'Rapid' },
        classical: { category: 'classical', display: 'Classical' },
        correspondence: { category: 'daily', display: 'Daily' },
    };

    const timeControl = speedMap[game.speed] || { category: 'unknown', display: game.speed || '?' };
    if (game.clock) {
        const minutes = Math.floor(game.clock.initial / 60);
        const increment = game.clock.increment;
        timeControl.time = increment > 0 ? `${minutes}+${increment}` : `${minutes} min`;
    }

    return {
        id: game.id,
        source: 'lichess',
        pgn: game.pgn,
        white: { username: game.players.white.user?.name || 'Anonymous', rating: game.players.white.rating },
        black: { username: game.players.black.user?.name || 'Anonymous', rating: game.players.black.rating },
        playerColor: isWhite ? 'white' : 'black',
        result: result,
        timeControl: timeControl,
        date: new Date(game.createdAt),
        opening: game.opening?.name || '',
    };
}

function extractOpeningFromPgn(pgn) {
    if (!pgn) return '';
    const match = pgn.match(/\[Opening\s+"([^"]+)"\]/);
    return match ? match[1] : '';
}

// ============================================
// LICHESS CLOUD ANALYSIS ENGINE
// Uses Lichess's cloud evaluation API for analysis
// ============================================

class LichessCloudEngine {
    constructor() {
        this.isReady = false;
        this.requestCount = 0;
        this.lastRequestTime = 0;
    }

    async init() {
        // No initialization needed for cloud API
        this.isReady = true;
        return Promise.resolve();
    }

    async analyze(fen, depth = 18) {
        // Rate limiting: max 1 request per 100ms
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;
        if (timeSinceLastRequest < 100) {
            await new Promise(resolve => setTimeout(resolve, 100 - timeSinceLastRequest));
        }
        this.lastRequestTime = Date.now();
        this.requestCount++;

        try {
            // Use Lichess cloud eval API
            const encodedFen = encodeURIComponent(fen);
            const response = await fetch(`https://lichess.org/api/cloud-eval?fen=${encodedFen}&multiPv=3`);

            if (response.status === 404) {
                // Position not in cloud database - return estimated analysis
                return this.estimateAnalysis(fen);
            }

            if (!response.ok) {
                throw new Error(`Lichess API error: ${response.status}`);
            }

            const data = await response.json();
            return this.parseCloudEval(data);

        } catch (error) {
            console.warn('Cloud analysis failed:', error.message);
            return this.estimateAnalysis(fen);
        }
    }

    parseCloudEval(data) {
        // Parse Lichess cloud eval response
        const lines = [];

        if (data.pvs && data.pvs.length > 0) {
            data.pvs.forEach((pv, index) => {
                const line = {
                    depth: data.depth || 20,
                    multipv: index + 1,
                    pv: pv.moves || '',
                    score: 0,
                    mate: null
                };

                if (pv.mate !== undefined) {
                    line.mate = pv.mate;
                    line.score = pv.mate > 0 ? 100 : -100;
                } else if (pv.cp !== undefined) {
                    line.score = pv.cp / 100;
                }

                lines.push(line);
            });
        }

        return {
            lines: lines,
            depth: data.depth || 20,
            complete: true,
            bestMove: lines[0]?.pv?.split(' ')[0] || '',
            source: 'cloud'
        };
    }

    estimateAnalysis(fen) {
        // When cloud eval isn't available, return a basic analysis
        // This provides visual feedback even when position isn't in database
        return {
            lines: [{
                depth: 0,
                score: 0,
                mate: null,
                pv: '',
                multipv: 1
            }],
            depth: 0,
            complete: true,
            bestMove: '',
            source: 'estimated',
            notInCloud: true
        };
    }

    stop() {
        // No-op for cloud engine
    }
}

// Keep StockfishEngine as a backup option
class StockfishEngine {
    constructor() {
        this.worker = null;
        this.isReady = false;
        this.analysisCallback = null;
        this.currentAnalysis = null;
        this.initPromiseResolve = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            try {
                this.worker = new Worker('src/stockfish-local.js');
                this.initPromiseResolve = resolve;

                this.worker.onmessage = (e) => {
                    const message = typeof e.data === 'string' ? e.data : e.data.toString();
                    this.handleMessage(message);
                };

                this.worker.onerror = (e) => {
                    reject(new Error('Failed to initialize Stockfish'));
                };

                setTimeout(() => this.worker.postMessage('uci'), 2000);
                setTimeout(() => {
                    if (!this.isReady) reject(new Error('Stockfish timeout'));
                }, 20000);

            } catch (error) {
                reject(error);
            }
        });
    }

    handleMessage(message) {
        if (message === 'uciok') {
            this.worker.postMessage('setoption name MultiPV value 3');
            this.worker.postMessage('isready');
        }
        if (message === 'readyok') {
            this.isReady = true;
            if (this.initPromiseResolve) {
                this.initPromiseResolve();
                this.initPromiseResolve = null;
            }
        }
        if (message.startsWith('info depth') && this.currentAnalysis) {
            this.parseInfo(message);
        }
        if (message.startsWith('bestmove') && this.currentAnalysis) {
            this.currentAnalysis.complete = true;
            if (this.analysisCallback) {
                this.analysisCallback(this.currentAnalysis);
                this.analysisCallback = null;
            }
        }
    }

    parseInfo(message) {
        const parts = message.split(' ');
        const info = { depth: 0, score: 0, mate: null, pv: '', multipv: 1 };
        for (let i = 0; i < parts.length; i++) {
            switch (parts[i]) {
                case 'depth': info.depth = parseInt(parts[++i]); break;
                case 'multipv': info.multipv = parseInt(parts[++i]); break;
                case 'score':
                    const type = parts[++i];
                    const val = parseInt(parts[++i]);
                    if (type === 'cp') info.score = val / 100;
                    else if (type === 'mate') { info.mate = val; info.score = val > 0 ? 100 : -100; }
                    break;
                case 'pv':
                    info.pv = parts.slice(i + 1).join(' ');
                    i = parts.length;
                    break;
            }
        }
        if (!this.currentAnalysis.lines) this.currentAnalysis.lines = [];
        this.currentAnalysis.lines[info.multipv - 1] = info;
        this.currentAnalysis.depth = info.depth;
    }

    analyze(fen, depth = 18) {
        return new Promise((resolve) => {
            this.currentAnalysis = { lines: [], depth: 0, complete: false };
            this.analysisCallback = resolve;
            this.worker.postMessage(`position fen ${fen}`);
            this.worker.postMessage(`go depth ${depth}`);
        });
    }

    stop() {
        if (this.worker) this.worker.postMessage('stop');
    }
}

// ============================================
// APPLICATION STATE & MAIN LOGIC
// ============================================

const state = {
    chess: null,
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

async function init() {
    console.log('Initializing Chess Analysis App...');

    try {
        // Check if Chess.js is available
        if (typeof Chess === 'undefined') {
            console.error('Chess.js library not found! Make sure chess.js is loaded.');
            alert('Error: Chess.js library not loaded. Please refresh the page.');
            return;
        }

        state.chess = new Chess();
        console.log('Chess.js loaded successfully');

        state.board = new ChessBoard('chessBoard');
        console.log('Chess board created');

        state.evalGraph = new EvalGraph('evalGraphSvg');
        state.moveList = new MoveList('moveList');

        setupEventHandlers();
        state.board.setPosition(state.chess.fen());
        console.log('Board position set');

        loadTheme();

        // Initialize engine (async, non-blocking)
        initEngine();

        console.log('App initialized successfully!');
    } catch (error) {
        console.error('Error during initialization:', error);
        alert('Error initializing app: ' + error.message);
    }
}

async function initEngine() {
    const analyzeBtn = document.getElementById('analyzeBtn');

    // Try local Stockfish first (better for accurate move classification)
    try {
        console.log('Trying local Stockfish engine...');
        state.engine = new StockfishEngine();
        await state.engine.init();
        state.engineReady = true;
        console.log('Local Stockfish engine ready!');

        if (analyzeBtn) {
            analyzeBtn.innerHTML = '<span class="analyze-icon">⚡</span> Analyze Game';
            analyzeBtn.title = 'Analyze this game with local Stockfish engine';
        }
        return;
    } catch (error) {
        console.warn('Local Stockfish failed:', error.message);
    }

    // Fall back to Lichess Cloud Analysis
    try {
        console.log('Falling back to Lichess Cloud Analysis...');
        state.engine = new LichessCloudEngine();
        await state.engine.init();
        state.engineReady = true;
        console.log('Lichess Cloud Engine ready');

        if (analyzeBtn) {
            analyzeBtn.innerHTML = '<span class="analyze-icon">☁️</span> Analyze Game';
            analyzeBtn.title = 'Analyze using Lichess cloud (cached positions only)';
        }
    } catch (error) {
        console.warn('Cloud engine also failed:', error.message);
        state.engineReady = false;

        if (analyzeBtn) {
            analyzeBtn.innerHTML = '<span class="analyze-icon">⚠️</span> Analysis Unavailable';
            analyzeBtn.title = 'Could not connect to analysis service';
        }
    }
}

function setupEventHandlers() {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.addEventListener('click', () => selectPlatform(tab.dataset.platform));
    });

    document.getElementById('fetchGamesBtn').addEventListener('click', fetchGames);
    document.getElementById('usernameInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') fetchGames();
    });

    // PGN file upload handlers
    const pgnDropZone = document.getElementById('pgnDropZone');
    const pgnFileInput = document.getElementById('pgnFileInput');
    const pgnBrowseBtn = document.getElementById('pgnBrowseBtn');
    const loadPgnBtn = document.getElementById('loadPgnBtn');

    if (pgnBrowseBtn) {
        pgnBrowseBtn.addEventListener('click', () => pgnFileInput.click());
    }

    if (pgnFileInput) {
        pgnFileInput.addEventListener('change', (e) => {
            if (e.target.files[0]) loadPgnFile(e.target.files[0]);
        });
    }

    if (pgnDropZone) {
        pgnDropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            pgnDropZone.classList.add('dragover');
        });
        pgnDropZone.addEventListener('dragleave', () => {
            pgnDropZone.classList.remove('dragover');
        });
        pgnDropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            pgnDropZone.classList.remove('dragover');
            if (e.dataTransfer.files[0]) loadPgnFile(e.dataTransfer.files[0]);
        });
    }

    if (loadPgnBtn) {
        loadPgnBtn.addEventListener('click', loadPgnFromText);
    }

    document.getElementById('timeControlFilter').addEventListener('change', filterGames);
    document.getElementById('resultFilter').addEventListener('change', filterGames);

    document.getElementById('btnFirst').addEventListener('click', () => goToMove(-1));
    document.getElementById('btnPrev').addEventListener('click', prevMove);
    document.getElementById('btnNext').addEventListener('click', nextMove);
    document.getElementById('btnLast').addEventListener('click', () => goToMove(state.moveHistory.length - 1));
    document.getElementById('btnFlip').addEventListener('click', () => state.board.flip());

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

    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT') return;
        if (e.key === 'ArrowLeft') prevMove();
        if (e.key === 'ArrowRight') nextMove();
    });

    const depthSlider = document.getElementById('depthSlider');
    depthSlider.addEventListener('input', () => {
        document.getElementById('depthValue').textContent = depthSlider.value;
    });

    document.getElementById('analyzeBtn').addEventListener('click', analyzeGame);

    state.moveList.onMoveClick = (index) => goToMove(index);
    state.evalGraph.onClick = (index) => goToMove(index - 1);
}

function selectPlatform(platform) {
    state.platform = platform;
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.platform === platform);
    });

    // Toggle between username input and PGN input
    const usernameGroup = document.getElementById('usernameInputGroup');
    const pgnGroup = document.getElementById('pgnInputGroup');
    const gamesListContainer = document.getElementById('gamesListContainer');

    if (platform === 'pgn') {
        usernameGroup.classList.add('hidden');
        pgnGroup.classList.remove('hidden');
        gamesListContainer.classList.add('hidden');
    } else {
        usernameGroup.classList.remove('hidden');
        pgnGroup.classList.add('hidden');
    }
}

async function loadPgnFile(file) {
    try {
        const text = await file.text();
        loadGameFromPgn(text, file.name);
    } catch (error) {
        alert('Failed to read PGN file: ' + error.message);
    }
}

function loadPgnFromText() {
    const text = document.getElementById('pgnTextInput').value.trim();
    if (!text) {
        alert('Please paste a PGN');
        return;
    }
    loadGameFromPgn(text, 'Pasted Game');
}

function loadGameFromPgn(pgnText, source) {
    try {
        // Parse PGN headers
        const headers = {};
        const headerRegex = /\[(\w+)\s+"([^"]*)"\]/g;
        let match;
        while ((match = headerRegex.exec(pgnText)) !== null) {
            headers[match[1]] = match[2];
        }

        // Create game object
        const game = {
            id: 'pgn_' + Date.now(),
            pgn: pgnText,
            white: { username: headers.White || 'White', rating: headers.WhiteElo || '' },
            black: { username: headers.Black || 'Black', rating: headers.BlackElo || '' },
            result: headers.Result || '*',
            timeControl: headers.TimeControl || 'Unknown',
            date: headers.Date || new Date().toISOString().split('T')[0],
            source: 'pgn'
        };

        // Load and display the game
        selectGame(game);

        // Show success
        console.log('PGN loaded successfully:', headers.White, 'vs', headers.Black);
    } catch (error) {
        alert('Invalid PGN format: ' + error.message);
    }
}

async function fetchGames() {
    const username = document.getElementById('usernameInput').value.trim();
    if (!username) { alert('Please enter a username'); return; }

    const fetchBtn = document.getElementById('fetchGamesBtn');
    const fetchText = fetchBtn.querySelector('.fetch-text');
    const fetchLoader = fetchBtn.querySelector('.fetch-loader');

    fetchBtn.disabled = true;
    fetchText.textContent = 'Fetching...';
    fetchLoader.classList.remove('hidden');

    try {
        if (state.platform === 'chesscom') {
            state.games = await fetchChessComGames(username, 50, (msg) => fetchText.textContent = msg);
        } else {
            state.games = await fetchLichessGames(username, { max: 50, onProgress: (msg) => fetchText.textContent = msg });
        }

        displayGames(state.games);
        document.getElementById('gamesListContainer').classList.remove('hidden');
    } catch (error) {
        alert(error.message || 'Failed to fetch games');
    } finally {
        fetchBtn.disabled = false;
        fetchText.textContent = 'Fetch Games';
        fetchLoader.classList.add('hidden');
    }
}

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

function selectGame(index) {
    const game = state.games[index];
    if (!game) return;

    state.currentGame = game;

    document.querySelectorAll('.game-item').forEach((item, i) => {
        item.classList.toggle('selected', parseInt(item.dataset.index) === index);
    });

    state.chess.reset();
    state.chess.load_pgn(game.pgn);
    state.moveHistory = state.chess.history({ verbose: true });
    state.chess.reset();
    state.currentMoveIndex = -1;

    state.board.setOrientation(game.playerColor);
    state.board.setPosition(state.chess.fen());
    state.board.setLastMove(null, null);

    document.getElementById('whiteName').textContent = game.white.username;
    document.getElementById('whiteRating').textContent = game.white.rating ? `(${game.white.rating})` : '';
    document.getElementById('blackName').textContent = game.black.username;
    document.getElementById('blackRating').textContent = game.black.rating ? `(${game.black.rating})` : '';

    state.moveList.setMoves(state.moveHistory);
    state.moveList.setCurrentMove(-1);

    state.analyses = [];
    state.evalGraph.clear();
    document.getElementById('gameStats').classList.add('hidden');

    document.getElementById('gameBrowser').classList.add('hidden');
    document.getElementById('analysisSection').classList.remove('hidden');

    updateEvalBar(0);
}

async function analyzeGame() {
    if (!state.currentGame || !state.engineReady) {
        alert('Please select a game and wait for engine to load');
        return;
    }

    if (state.isAnalyzing) {
        state.engine.stop();
        state.isAnalyzing = false;
        document.getElementById('analyzeBtn').innerHTML = '<span class="analyze-icon">⚡</span> Analyze Game';
        return;
    }

    state.isAnalyzing = true;
    document.getElementById('analyzeBtn').innerHTML = '<span class="analyze-icon">⏹</span> Stop';
    document.getElementById('analysisProgress').classList.remove('hidden');

    const depth = parseInt(document.getElementById('depthSlider').value);
    const totalMoves = state.moveHistory.length + 1;

    state.analyses = [];
    state.evalGraph.clear();

    state.chess.reset();
    state.chess.load_pgn(state.currentGame.pgn);
    const history = state.chess.history({ verbose: true });
    state.chess.reset();

    try {
        // Analyze starting position
        const startAnalysis = await state.engine.analyze(state.chess.fen(), depth);
        state.analyses.push({ fen: state.chess.fen(), moveIndex: -1, ...startAnalysis });
        updateProgress(0, totalMoves);
        updateEvalGraph();
        updateEngineLines(startAnalysis);

        // Analyze each move
        for (let i = 0; i < history.length; i++) {
            if (!state.isAnalyzing) break;

            state.chess.move(history[i]);
            const analysis = await state.engine.analyze(state.chess.fen(), depth);

            // Get evals - they are in pawns, convert to centipawns
            const prevEval = (state.analyses[state.analyses.length - 1].lines?.[0]?.score || 0) * 100;
            const currEval = (analysis.lines?.[0]?.score || 0) * 100;
            const isWhiteMove = i % 2 === 0;

            // Calculate eval change from the moving player's perspective
            // For White: positive curr is good, positive prev was bad (opponent's turn)
            // For Black: negative curr is good, negative prev was bad
            let evalChange;
            if (isWhiteMove) {
                // White moved: compare current eval (good for white = positive)
                // with previous eval (which was from black's perspective, so good for white = negative)
                evalChange = currEval - (-prevEval);
            } else {
                // Black moved: compare current eval (good for black = negative)
                // with previous eval (which was from white's perspective, so good for black = positive)
                evalChange = (-currEval) - prevEval;
            }

            const bestMove = analysis.bestMove || '';
            const classification = classifyMove(evalChange, prevEval, currEval, isWhiteMove, history[i], bestMove);

            const moveAnalysis = { fen: state.chess.fen(), moveIndex: i, move: history[i], classification, evalChange, ...analysis };
            state.analyses.push(moveAnalysis);
            state.moveList.updateMoveAnalysis(i, moveAnalysis);

            updateProgress(i + 1, totalMoves);
            updateEvalGraph();
        }

        if (state.isAnalyzing) showGameStats();

    } catch (error) {
        console.error('Analysis error:', error);
        alert('Analysis failed');
    } finally {
        state.isAnalyzing = false;
        document.getElementById('analyzeBtn').innerHTML = '<span class="analyze-icon">⚡</span> Analyze Game';
        document.getElementById('analysisProgress').classList.add('hidden');
    }
}

function classifyMove(evalLoss, prevEval, currEval, isWhiteMove, playedMove, bestMove) {
    // PRD-compliant move classification
    // evalLoss is in centipawns (negative = player lost advantage)

    // Calculate move accuracy using PRD formula: max(0, 100 * (1 - eval_loss / 100))
    const absLoss = Math.abs(Math.min(0, evalLoss));
    const moveAccuracy = Math.max(0, 100 * (1 - absLoss / 100));

    // Classification thresholds based on eval loss (centipawns)
    // Brilliant: Found a move that gains significant advantage (sacrifice or deep tactic)
    if (evalLoss >= 150) {
        return { type: 'brilliant', symbol: '!!', label: 'Brilliant', color: '#1cada8', accuracy: 100 };
    }

    // Best: The engine's top choice (loss = 0 or gain)
    if (evalLoss >= 0) {
        return { type: 'best', symbol: '✓', label: 'Best', color: '#96bc4b', accuracy: 100 };
    }

    // Excellent: Very close to best move (within 10 cp)
    if (evalLoss >= -10) {
        return { type: 'excellent', symbol: '!', label: 'Excellent', color: '#96bc4b', accuracy: moveAccuracy };
    }

    // Good: Acceptable move (within 25 cp)
    if (evalLoss >= -25) {
        return { type: 'good', symbol: '', label: 'Good', color: '#a3be6c', accuracy: moveAccuracy };
    }

    // Inaccuracy: Slight mistake (25-50 cp loss)
    if (evalLoss >= -50) {
        return { type: 'inaccuracy', symbol: '?!', label: 'Inaccuracy', color: '#f7c631', accuracy: moveAccuracy };
    }

    // Mistake: Moderate error (50-100 cp loss)
    if (evalLoss >= -100) {
        return { type: 'mistake', symbol: '?', label: 'Mistake', color: '#e6912c', accuracy: moveAccuracy };
    }

    // Blunder: Major error (100+ cp loss)
    return { type: 'blunder', symbol: '??', label: 'Blunder', color: '#ca3431', accuracy: moveAccuracy };
}

function updateProgress(current, total) {
    const percent = Math.round((current / total) * 100);
    document.getElementById('progressFill').style.width = percent + '%';
    document.getElementById('progressText').textContent = `Analyzing move ${current} of ${total}...`;
}

function updateEvalGraph() {
    const evals = state.analyses.map(a => ({ score: a.lines?.[0]?.score || 0, mate: a.lines?.[0]?.mate }));
    state.evalGraph.setEvaluations(evals);
    state.evalGraph.setCurrentMove(state.currentMoveIndex + 1);
}

function updateEngineLines(analysis) {
    for (let i = 0; i < 3; i++) {
        const lineEl = document.getElementById(`engineLine${i + 1}`);
        const line = analysis.lines?.[i];

        if (line) {
            const evalSpan = lineEl.querySelector('.line-eval');
            const movesSpan = lineEl.querySelector('.line-moves');

            if (line.mate !== null && line.mate !== undefined) {
                evalSpan.textContent = `M${Math.abs(line.mate)}`;
            } else {
                const score = line.score || 0;
                evalSpan.textContent = (score >= 0 ? '+' : '') + score.toFixed(1);
            }

            movesSpan.textContent = line.pv || '';
        }
    }
}

function showGameStats() {
    const whiteAccuracy = calculateAccuracy('white');
    const blackAccuracy = calculateAccuracy('black');

    document.getElementById('whiteAccuracyValue').textContent = whiteAccuracy + '%';
    document.getElementById('blackAccuracyValue').textContent = blackAccuracy + '%';
    document.getElementById('whiteAccuracyPath').setAttribute('stroke-dasharray', `${whiteAccuracy}, 100`);
    document.getElementById('blackAccuracyPath').setAttribute('stroke-dasharray', `${blackAccuracy}, 100`);

    const whiteCounts = countClassifications('white');
    const blackCounts = countClassifications('black');

    const breakdownEl = document.getElementById('moveBreakdown');
    breakdownEl.innerHTML = '';

    const classifications = [
        { type: 'brilliant', label: 'Brilliant', symbol: '!!', color: '#1cada8' },
        { type: 'best', label: 'Best', symbol: '✓', color: '#96bc4b' },
        { type: 'excellent', label: 'Excellent', symbol: '!', color: '#96bc4b' },
        { type: 'good', label: 'Good', symbol: '', color: '#a3be6c' },
        { type: 'inaccuracy', label: 'Inaccuracy', symbol: '?!', color: '#f7c631' },
        { type: 'mistake', label: 'Mistake', symbol: '?', color: '#e6912c' },
        { type: 'blunder', label: 'Blunder', symbol: '??', color: '#ca3431' },
    ];

    for (const cls of classifications) {
        const wc = whiteCounts[cls.type] || 0;
        const bc = blackCounts[cls.type] || 0;
        if (wc > 0 || bc > 0) {
            const item = document.createElement('div');
            item.className = 'breakdown-item';
            item.innerHTML = `<span class="breakdown-icon ${cls.type}" style="background:${cls.color}">${cls.symbol}</span><span>${cls.label}</span><span style="margin-left:auto;color:var(--text-secondary)">${wc} / ${bc}</span>`;
            breakdownEl.appendChild(item);
        }
    }

    document.getElementById('gameStats').classList.remove('hidden');
}

function calculateAccuracy(color) {
    const colorMoves = state.analyses.filter((a, i) => {
        if (a.moveIndex === undefined || a.moveIndex < 0) return false;
        return color === 'white' ? a.moveIndex % 2 === 0 : a.moveIndex % 2 === 1;
    });

    if (colorMoves.length === 0) return 0;

    // PRD phase weights: Opening: 0.7, Middlegame: 1.0, Endgame: 1.2
    const totalMoves = state.analyses.length - 1; // Exclude starting position

    function getPhaseWeight(moveIndex) {
        const progress = moveIndex / totalMoves;
        if (progress < 0.2) return 0.7;  // Opening (first 20%)
        if (progress < 0.7) return 1.0;  // Middlegame (20-70%)
        return 1.2;                       // Endgame (70%+)
    }

    // PRD formula: final_accuracy = sum(weighted_move_accuracy) / sum(weights)
    let weightedSum = 0;
    let totalWeight = 0;

    colorMoves.forEach(move => {
        const moveAccuracy = move.classification?.accuracy ?? 70;
        const weight = getPhaseWeight(move.moveIndex);
        weightedSum += moveAccuracy * weight;
        totalWeight += weight;
    });

    return totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
}

function countClassifications(color) {
    const counts = {};
    state.analyses.forEach(a => {
        if (a.moveIndex === undefined || a.moveIndex < 0) return;
        const isCorrectColor = color === 'white' ? a.moveIndex % 2 === 0 : a.moveIndex % 2 === 1;
        if (!isCorrectColor) return;
        const type = a.classification?.type || 'good';
        counts[type] = (counts[type] || 0) + 1;
    });
    return counts;
}

function goToMove(index) {
    if (index < -1) index = -1;
    if (index >= state.moveHistory.length) index = state.moveHistory.length - 1;

    state.chess.reset();
    state.chess.load_pgn(state.currentGame.pgn);
    const fullHistory = state.chess.history({ verbose: true });
    state.chess.reset();

    for (let i = 0; i <= index; i++) state.chess.move(fullHistory[i]);

    state.currentMoveIndex = index;
    state.board.setPosition(state.chess.fen());

    if (index >= 0) {
        const move = fullHistory[index];
        state.board.setLastMove(move.from, move.to);
    } else {
        state.board.setLastMove(null, null);
    }

    state.moveList.setCurrentMove(index);
    state.evalGraph.setCurrentMove(index + 1);

    const analysis = state.analyses[index + 1];
    if (analysis && analysis.lines?.[0]) {
        const score = analysis.lines[0].score || 0;
        const mate = analysis.lines[0].mate;
        updateEvalBar(mate !== null && mate !== undefined ? (mate > 0 ? 10 : -10) : score);
        updateEngineLines(analysis);
    }
}

function prevMove() { if (state.currentMoveIndex > -1) goToMove(state.currentMoveIndex - 1); }
function nextMove() { if (state.currentMoveIndex < state.moveHistory.length - 1) goToMove(state.currentMoveIndex + 1); }

function updateEvalBar(score) {
    const clampedScore = Math.max(-10, Math.min(10, score));
    const whitePercent = ((clampedScore + 10) / 20) * 100;
    document.getElementById('evalBarWhite').style.width = whitePercent + '%';

    const evalValueEl = document.getElementById('evalValue');
    if (Math.abs(score) > 9) evalValueEl.textContent = score > 0 ? 'M' : '-M';
    else evalValueEl.textContent = (score >= 0 ? '+' : '') + score.toFixed(1);
}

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

function showLoading(text) {
    document.getElementById('loadingText').textContent = text;
    document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.add('hidden');
}

function formatDate(date) {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
