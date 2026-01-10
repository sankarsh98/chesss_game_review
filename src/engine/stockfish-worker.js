/**
 * Stockfish Web Worker
 * Runs Stockfish WASM engine in a separate thread
 */

// Load Stockfish from CDN
const STOCKFISH_PATH = 'https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish-nnue-16-single.js';

let stockfish = null;
let isReady = false;
let currentResolve = null;
let analysisLines = [];
let bestMove = null;
let currentDepth = 0;

// Message handler for worker communication
self.onmessage = async function (e) {
    const { type, data } = e.data;

    switch (type) {
        case 'init':
            await initEngine();
            break;
        case 'analyze':
            await analyzePosition(data.fen, data.depth, data.multiPv);
            break;
        case 'stop':
            stopAnalysis();
            break;
        case 'quit':
            quitEngine();
            break;
    }
};

/**
 * Initialize the Stockfish engine
 */
async function initEngine() {
    try {
        importScripts(STOCKFISH_PATH);

        stockfish = await Stockfish();

        stockfish.addMessageListener((message) => {
            handleEngineMessage(message);
        });

        // Send UCI initialization commands
        stockfish.postMessage('uci');

        // Wait for uciok
        await waitForReady();

        // Configure engine options
        stockfish.postMessage('setoption name Threads value 1');
        stockfish.postMessage('setoption name Hash value 64');
        stockfish.postMessage('setoption name MultiPV value 3');

        stockfish.postMessage('isready');
        await waitForReady();

        self.postMessage({ type: 'ready' });
    } catch (error) {
        self.postMessage({ type: 'error', error: error.message });
    }
}

/**
 * Wait for engine to be ready
 */
function waitForReady() {
    return new Promise((resolve) => {
        currentResolve = resolve;
    });
}

/**
 * Handle messages from Stockfish engine
 */
function handleEngineMessage(message) {
    // Handle readyok
    if (message === 'readyok' || message === 'uciok') {
        isReady = true;
        if (currentResolve) {
            currentResolve();
            currentResolve = null;
        }
        return;
    }

    // Parse info string (analysis output)
    if (message.startsWith('info depth')) {
        parseInfoMessage(message);
    }

    // Handle best move
    if (message.startsWith('bestmove')) {
        const parts = message.split(' ');
        bestMove = parts[1];

        self.postMessage({
            type: 'analysis',
            data: {
                bestMove: bestMove,
                lines: analysisLines.slice(0, 3),
                depth: currentDepth,
                complete: true,
            },
        });
    }
}

/**
 * Parse UCI info message
 */
function parseInfoMessage(message) {
    const parts = message.split(' ');
    const info = {};

    for (let i = 0; i < parts.length; i++) {
        switch (parts[i]) {
            case 'depth':
                info.depth = parseInt(parts[++i]);
                break;
            case 'seldepth':
                info.seldepth = parseInt(parts[++i]);
                break;
            case 'multipv':
                info.multipv = parseInt(parts[++i]);
                break;
            case 'score':
                const scoreType = parts[++i];
                const scoreValue = parseInt(parts[++i]);
                if (scoreType === 'cp') {
                    info.score = scoreValue / 100; // Convert centipawns to pawns
                    info.mate = null;
                } else if (scoreType === 'mate') {
                    info.mate = scoreValue;
                    info.score = scoreValue > 0 ? 100 : -100; // Use large value for mate
                }
                break;
            case 'nodes':
                info.nodes = parseInt(parts[++i]);
                break;
            case 'nps':
                info.nps = parseInt(parts[++i]);
                break;
            case 'pv':
                info.pv = parts.slice(i + 1).join(' ');
                i = parts.length; // Exit loop
                break;
        }
    }

    if (info.depth !== undefined && info.multipv !== undefined) {
        currentDepth = Math.max(currentDepth, info.depth);

        // Store line by multipv index
        analysisLines[info.multipv - 1] = {
            depth: info.depth,
            score: info.score,
            mate: info.mate,
            pv: info.pv,
            nodes: info.nodes,
            nps: info.nps,
        };

        // Send progress update
        self.postMessage({
            type: 'analysis',
            data: {
                lines: analysisLines.slice(0, 3),
                depth: currentDepth,
                complete: false,
            },
        });
    }
}

/**
 * Analyze a chess position
 */
async function analyzePosition(fen, depth = 20, multiPv = 3) {
    if (!stockfish) {
        self.postMessage({ type: 'error', error: 'Engine not initialized' });
        return;
    }

    // Reset state
    analysisLines = [];
    bestMove = null;
    currentDepth = 0;

    // Configure MultiPV
    stockfish.postMessage(`setoption name MultiPV value ${multiPv}`);

    // Set position
    stockfish.postMessage(`position fen ${fen}`);

    // Start analysis
    stockfish.postMessage(`go depth ${depth}`);
}

/**
 * Stop current analysis
 */
function stopAnalysis() {
    if (stockfish) {
        stockfish.postMessage('stop');
    }
}

/**
 * Quit the engine
 */
function quitEngine() {
    if (stockfish) {
        stockfish.postMessage('quit');
        stockfish = null;
        isReady = false;
    }
}
